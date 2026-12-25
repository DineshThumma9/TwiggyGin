import hashlib
import json
import logging
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlmodel import delete, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import settings
from app.exceptions import BadRequestError, ConflictError, GuardrailError, NotFoundError
from app.models import (
    CartItem,
    Dish,
    Order,
    OrderConfirmation,
    OrderItem,
    OrderStatus,
    Restaurant,
    User,
    VegType,
    utc_now,
)
from app.models.commerce import OrderDeliveryNote
from app.schemas import OrderItemRead, OrderPreviewRead, OrderRead, PlaceOrderRequest
from app.services.cart import _load_cart_rows, _serialize_cart_lines
from app.services.guardrails import ensure_restaurant_open, estimate_eta_mins, validate_dish_for_user

logger = logging.getLogger("app.orders")

STAGE_THRESHOLDS_SECONDS: tuple[tuple[int, OrderStatus], ...] = (
    (180, OrderStatus.DELIVERED),
    (120, OrderStatus.OUT_FOR_DELIVERY),
    (60, OrderStatus.PREPARING),
    (30, OrderStatus.ACCEPTED),
    (0, OrderStatus.PLACED),
)

CANCELLABLE_STATUSES: set[OrderStatus] = {OrderStatus.PLACED, OrderStatus.ACCEPTED}


def _ensure_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def compute_order_status(order: Order, now: datetime | None = None) -> OrderStatus:
    if order.cancelled_at is not None or order.status == OrderStatus.CANCELLED:
        return OrderStatus.CANCELLED
    current = _ensure_utc(now or utc_now())
    elapsed_seconds = max(0.0, (current - _ensure_utc(order.created_at)).total_seconds())
    for threshold, status in STAGE_THRESHOLDS_SECONDS:
        if elapsed_seconds >= threshold:
            return status
    return OrderStatus.PLACED


def compute_cart_hash(restaurant_id: str, rows: list[tuple[CartItem, Dish, Restaurant]]) -> str:
    canonical_items = sorted(
        (
            {
                "dish_id": dish.id,
                "quantity": cart_item.quantity,
                "unit_price": dish.price,
            }
            for cart_item, dish, _ in rows
        ),
        key=lambda item: item["dish_id"],
    )
    payload = json.dumps(
        {"restaurant_id": restaurant_id, "items": canonical_items},
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _build_order_read_from(
    order: Order,
    *,
    restaurant_name: str,
    restaurant_cuisine: str,
    items: list[OrderItem],
    dishes_by_id: dict[str, Dish],
) -> OrderRead:
    return OrderRead(
        id=order.id,
        restaurant_id=order.restaurant_id,
        restaurant_name=restaurant_name,
        restaurant_cuisine=restaurant_cuisine,
        delivery_instructions=order.delivery_note.instructions if order.delivery_note else "",
        status=compute_order_status(order),
        total_amount=order.total_amount,
        eta_mins=order.eta_mins,
        cancelled_at=order.cancelled_at,
        created_at=order.created_at,
        items=[
            OrderItemRead(
                id=item.id,
                dish_id=item.dish_id,
                dish_name=item.dish_name,
                veg_type=dish.veg_type if dish is not None else VegType.VEG,
                jain_friendly=dish.jain_friendly if dish is not None else False,
                spice_level=dish.spice_level if dish is not None else 2,
                allergens=list(dish.allergens) if dish is not None else [],
                unit_price=item.unit_price,
                quantity=item.quantity,
                line_total=item.unit_price * item.quantity,
            )
            for item in items
            for dish in (dishes_by_id.get(item.dish_id),)
        ],
    )


async def _load_order_items_with_dishes(
    session: AsyncSession,
    order_ids: list[UUID],
) -> tuple[dict[UUID, list[OrderItem]], dict[str, Dish]]:
    if not order_ids:
        return {}, {}
    stmt = (
        select(OrderItem, Dish)
        .outerjoin(Dish, OrderItem.dish_id == Dish.id)
        .where(OrderItem.order_id.in_(order_ids))
        .order_by(OrderItem.id)
    )
    rows = (await session.exec(stmt)).all()
    items_by_order: dict[UUID, list[OrderItem]] = {}
    dishes_by_id: dict[str, Dish] = {}
    for item, dish in rows:
        items_by_order.setdefault(item.order_id, []).append(item)
        if dish is not None:
            dishes_by_id[dish.id] = dish
    return items_by_order, dishes_by_id


async def _build_order_read(
    session: AsyncSession,
    order: Order,
    restaurant_name: str | None = None,
    restaurant_cuisine: str | None = None,
    items: list[OrderItem] | None = None,
    dishes_by_id: dict[str, Dish] | None = None,
) -> OrderRead:
    if restaurant_name is None or restaurant_cuisine is None:
        restaurant = await session.get(Restaurant, order.restaurant_id)
        if restaurant_name is None:
            restaurant_name = restaurant.name if restaurant is not None else order.restaurant_id
        if restaurant_cuisine is None:
            restaurant_cuisine = restaurant.cuisine if restaurant is not None else ""
    if items is None:
        items = list(
            (await session.exec(select(OrderItem).where(OrderItem.order_id == order.id))).all()
        )
    if dishes_by_id is None:
        dish_ids = {item.dish_id for item in items}
        if dish_ids:
            dish_rows = (await session.exec(select(Dish).where(Dish.id.in_(dish_ids)))).all()
            dishes_by_id = {dish.id: dish for dish in dish_rows}
        else:
            dishes_by_id = {}
    return _build_order_read_from(
        order,
        restaurant_name=restaurant_name,
        restaurant_cuisine=restaurant_cuisine,
        items=items,
        dishes_by_id=dishes_by_id,
    )


async def preview_order(session: AsyncSession, user: User) -> OrderPreviewRead:
    rows = await _load_cart_rows(session, user.id)
    if not rows:
        raise BadRequestError("Your cart is empty.", code="empty_cart")

    restaurant = rows[0][2]
    ensure_restaurant_open(restaurant)
    for _, dish, _ in rows:
        validate_dish_for_user(user, dish)

    items, total_amount, max_prep = _serialize_cart_lines(rows)
    eta_mins = estimate_eta_mins(user, restaurant, max_prep)
    cart_hash = compute_cart_hash(restaurant.id, rows)
    requires_high_value = total_amount > settings.high_value_threshold
    expires_at = utc_now() + timedelta(minutes=settings.confirmation_ttl_minutes)

    confirmation = OrderConfirmation(
        user_id=user.id,
        restaurant_id=restaurant.id,
        cart_hash=cart_hash,
        total_amount=total_amount,
        requires_high_value_confirm=requires_high_value,
        expires_at=expires_at,
    )
    session.add(confirmation)
    await session.commit()
    await session.refresh(confirmation)
    logger.info(
        "Order preview created: confirmation=%s user=%s restaurant=%s total=%d high_value=%s",
        confirmation.id,
        user.id,
        restaurant.id,
        total_amount,
        requires_high_value,
    )

    return OrderPreviewRead(
        confirmation_id=confirmation.id,
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        items=items,
        total_amount=total_amount,
        eta_mins=eta_mins,
        requires_high_value_confirm=requires_high_value,
        high_value_threshold=settings.high_value_threshold,
        expires_at=confirmation.expires_at,
    )


async def place_order(
    session: AsyncSession,
    user: User,
    payload: PlaceOrderRequest,
) -> OrderRead:
    # Serialize checkout per user so concurrent requests cannot race on cart reads/deletes.
    await session.exec(select(User).where(User.id == user.id).with_for_update())

    now = utc_now()
    result = await session.exec(
        select(OrderConfirmation).where(
            OrderConfirmation.id == payload.confirmation_id,
            OrderConfirmation.user_id == user.id,
        )
    )
    confirmation = result.first()
    if confirmation is None:
        raise NotFoundError("Invalid confirmation id.", code="invalid_confirmation")
    if confirmation.used_at is not None:
        raise ConflictError("Confirmation id has already been used.", code="confirmation_used")
    if _ensure_utc(confirmation.expires_at) <= now:
        raise ConflictError("Confirmation id has expired. Please preview your order again.", code="confirmation_expired")

    rows = await _load_cart_rows(session, user.id)
    if not rows:
        raise BadRequestError("Your cart is empty.", code="empty_cart")

    restaurant = rows[0][2]
    ensure_restaurant_open(restaurant)
    for _, dish, _ in rows:
        validate_dish_for_user(user, dish)

    current_hash = compute_cart_hash(restaurant.id, rows)
    if current_hash != confirmation.cart_hash or restaurant.id != confirmation.restaurant_id:
        raise ConflictError(
            "Your cart changed after preview. Please preview your order again.",
            code="cart_changed",
        )

    _, total_amount, max_prep = _serialize_cart_lines(rows)
    if (confirmation.requires_high_value_confirm or total_amount > settings.high_value_threshold) and not payload.confirm_high_value:
        raise GuardrailError(
            f"Order total ₹{total_amount} exceeds ₹{settings.high_value_threshold}. "
            "Explicit re-confirmation (confirm_high_value=true) is required.",
            code="high_value_confirmation_required",
        )

    # Atomically consume the confirmation id to prevent concurrent double-spend.
    claim_stmt = (
        update(OrderConfirmation)
        .where(
            OrderConfirmation.id == confirmation.id,
            OrderConfirmation.user_id == user.id,
            OrderConfirmation.used_at.is_(None),
            OrderConfirmation.expires_at > now,
        )
        .values(used_at=now)
        .execution_options(synchronize_session=False)
    )
    claim_result = await session.exec(claim_stmt)
    if claim_result.rowcount != 1:
        await session.rollback()
        raise ConflictError(
            "Confirmation id is no longer valid.",
            code="confirmation_unavailable",
        )

    order = Order(
        user_id=user.id,
        restaurant_id=restaurant.id,
        status=OrderStatus.PLACED,
        total_amount=total_amount,
        eta_mins=estimate_eta_mins(user, restaurant, max_prep),
        created_at=now,
    )
    if instructions := payload.delivery_instructions.strip():
        order.delivery_note = OrderDeliveryNote(instructions=instructions)
    session.add(order)
    await session.flush()

    order_items: list[OrderItem] = []
    for cart_item, dish, _ in rows:
        order_item = OrderItem(
            order_id=order.id,
            dish_id=dish.id,
            dish_name=dish.name,
            unit_price=dish.price,
            quantity=cart_item.quantity,
        )
        order_items.append(order_item)
        session.add(order_item)

    await session.exec(delete(CartItem).where(CartItem.user_id == user.id))
    await session.commit()
    await session.refresh(order)
    logger.info(
        "Order placed: order=%s user=%s restaurant=%s total=%d eta=%d",
        order.id,
        user.id,
        restaurant.id,
        total_amount,
        order.eta_mins,
    )

    return await _build_order_read(
        session,
        order,
        restaurant_name=restaurant.name,
        restaurant_cuisine=restaurant.cuisine,
        items=order_items,
        dishes_by_id={dish.id: dish for _, dish, _ in rows},
    )


async def list_orders(session: AsyncSession, user: User) -> list[OrderRead]:
    stmt = (
        select(Order)
        .where(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
    )
    orders = list((await session.exec(stmt)).all())
    if not orders:
        return []

    restaurant_ids = {order.restaurant_id for order in orders}
    restaurants = {
        restaurant.id: restaurant
        for restaurant in (
            await session.exec(select(Restaurant).where(Restaurant.id.in_(restaurant_ids)))
        ).all()
    }
    items_by_order, dishes_by_id = await _load_order_items_with_dishes(
        session,
        [order.id for order in orders],
    )
    result: list[OrderRead] = []
    for order in orders:
        restaurant = restaurants.get(order.restaurant_id)
        result.append(
            _build_order_read_from(
                order,
                restaurant_name=restaurant.name if restaurant is not None else order.restaurant_id,
                restaurant_cuisine=restaurant.cuisine if restaurant is not None else "",
                items=items_by_order.get(order.id, []),
                dishes_by_id=dishes_by_id,
            )
        )
    return result


async def get_order(session: AsyncSession, user: User, order_id: UUID) -> OrderRead:
    result = await session.exec(
        select(Order).where(Order.id == order_id, Order.user_id == user.id)
    )
    order = result.first()
    if order is None:
        raise NotFoundError("Order not found.", code="order_not_found")
    return await _build_order_read(session, order)


async def cancel_order(session: AsyncSession, user: User, order_id: UUID) -> OrderRead:
    result = await session.exec(
        select(Order).where(Order.id == order_id, Order.user_id == user.id)
    )
    order = result.first()
    if order is None:
        raise NotFoundError("Order not found.", code="order_not_found")

    now = utc_now()
    current_status = compute_order_status(order, now)
    if current_status == OrderStatus.CANCELLED:
        raise ConflictError("Order is already cancelled.", code="already_cancelled")
    if current_status not in CANCELLABLE_STATUSES:
        raise ConflictError(
            f"Cannot cancel order in {current_status.value} stage.",
            code="cannot_cancel",
        )

    # Atomically transition the order only if it is still cancellable; a
    # concurrent cancel or the 60-second prep cut-off will leave rowcount at 0.
    cutoff = now - timedelta(seconds=60)
    cancel_stmt = (
        update(Order)
        .where(
            Order.id == order.id,
            Order.user_id == user.id,
            Order.cancelled_at.is_(None),
            Order.status != OrderStatus.CANCELLED,
            Order.created_at > cutoff,
        )
        .values(status=OrderStatus.CANCELLED, cancelled_at=now)
        .execution_options(synchronize_session=False)
    )
    cancel_result = await session.exec(cancel_stmt)
    if cancel_result.rowcount != 1:
        await session.rollback()
        raise ConflictError(
            "Order can no longer be cancelled.",
            code="cannot_cancel",
        )

    await session.commit()
    await session.refresh(order)
    logger.info("Order cancelled: order=%s user=%s", order.id, user.id)
    return await _build_order_read(session, order)
