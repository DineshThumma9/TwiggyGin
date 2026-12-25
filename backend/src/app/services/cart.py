from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlmodel import delete, select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.exceptions import ConflictError, NotFoundError
from app.models import CartItem, Dish, Restaurant, User
from app.schemas import CartItemAdd, CartItemRead, CartItemUpdate, CartRead
from app.services.guardrails import ensure_restaurant_open, estimate_eta_mins, validate_dish_for_user

MAX_ITEM_QUANTITY = 50


async def _load_cart_rows(
    session: AsyncSession,
    user_id: UUID,
) -> list[tuple[CartItem, Dish, Restaurant]]:
    stmt = (
        select(CartItem, Dish, Restaurant)
        .join(Dish, CartItem.dish_id == Dish.id)
        .join(Restaurant, CartItem.restaurant_id == Restaurant.id)
        .where(CartItem.user_id == user_id)
        .order_by(CartItem.created_at, CartItem.id)
    )
    rows = await session.exec(stmt)
    return list(rows.all())


def _serialize_cart_lines(
    rows: list[tuple[CartItem, Dish, Restaurant]],
) -> tuple[list[CartItemRead], int, int]:
    items: list[CartItemRead] = []
    total_amount = 0
    max_prep = 0
    for cart_item, dish, _ in rows:
        line_total = dish.price * cart_item.quantity
        total_amount += line_total
        max_prep = max(max_prep, dish.prep_minutes)
        items.append(
            CartItemRead(
                id=cart_item.id,
                restaurant_id=cart_item.restaurant_id,
                dish_id=dish.id,
                dish_name=dish.name,
                veg_type=dish.veg_type,
                jain_friendly=dish.jain_friendly,
                spice_level=dish.spice_level,
                allergens=dish.allergens,
                unit_price=dish.price,
                quantity=cart_item.quantity,
                line_total=line_total,
            )
        )
    return items, total_amount, max_prep


async def get_cart(session: AsyncSession, user: User) -> CartRead:
    rows = await _load_cart_rows(session, user.id)
    if not rows:
        return CartRead(
            restaurant_id=None,
            restaurant_name=None,
            items=[],
            item_count=0,
            total_amount=0,
            eta_mins=None,
        )

    restaurant = rows[0][2]
    items, total_amount, max_prep = _serialize_cart_lines(rows)
    item_count = sum(cart_item.quantity for cart_item, _, _ in rows)

    return CartRead(
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        items=items,
        item_count=item_count,
        total_amount=total_amount,
        eta_mins=estimate_eta_mins(user, restaurant, max_prep),
    )


async def add_to_cart(session: AsyncSession, user: User, payload: CartItemAdd) -> CartRead:
    # Serialize cart writes per user so concurrent requests cannot race past the
    # one-restaurant and quantity checks.
    await session.exec(select(User).where(User.id == user.id).with_for_update())

    dish = await session.get(Dish, payload.dish_id)
    if dish is None:
        raise NotFoundError(f"Dish {payload.dish_id} not found.", code="dish_not_found")

    restaurant = await session.get(Restaurant, dish.restaurant_id)
    if restaurant is None:
        raise NotFoundError(f"Restaurant {dish.restaurant_id} not found.", code="restaurant_not_found")

    ensure_restaurant_open(restaurant)
    validate_dish_for_user(user, dish)

    existing_rows = list(
        (await session.exec(select(CartItem).where(CartItem.user_id == user.id))).all()
    )
    if existing_rows and existing_rows[0].restaurant_id != dish.restaurant_id:
        if payload.replace_cart:
            await session.exec(delete(CartItem).where(CartItem.user_id == user.id))
            existing_rows = []
        else:
            current = await get_cart(session, user)
            label = (
                f"{current.restaurant_name} ({current.restaurant_id})"
                if current.restaurant_name
                else existing_rows[0].restaurant_id
            )
            raise ConflictError(
                f"Your cart already has {current.item_count} item(s) from {label} "
                f"(₹{current.total_amount}). Ask the user before passing replace_cart=true "
                "to replace it.",
                code="different_restaurant",
            )

    existing_item = next((row for row in existing_rows if row.dish_id == dish.id), None)
    if existing_item is not None:
        new_qty = existing_item.quantity + payload.quantity
        if new_qty > MAX_ITEM_QUANTITY:
            raise ConflictError(
                f"Maximum quantity per item is {MAX_ITEM_QUANTITY}.",
                code="quantity_limit",
            )
        existing_item.quantity = new_qty
        session.add(existing_item)
    else:
        session.add(
            CartItem(
                user_id=user.id,
                restaurant_id=dish.restaurant_id,
                dish_id=dish.id,
                quantity=payload.quantity,
            )
        )

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ConflictError(
            "Could not add this item to your cart. Please try again.",
            code="cart_conflict",
        ) from None
    return await get_cart(session, user)


async def edit_cart_dish(
    session: AsyncSession, user: User, original_id: str, dish_id: str, quantity: int
) -> CartRead:
    """Set a quantity, remove a dish, or swap it in a single cart transaction."""
    await session.exec(select(User).where(User.id == user.id).with_for_update())
    rows = await _load_cart_rows(session, user.id)
    items = {item.dish_id: item for item, _, _ in rows}
    original = items.get(original_id) or next(
        (item for item, _, _ in rows if str(item.id) == original_id),
        None,
    )
    if original is None:
        raise NotFoundError("That dish is no longer in your cart.", code="cart_item_not_found")

    if quantity == 0:
        if original.dish_id != dish_id:
            raise ConflictError("Use the same dish ID to remove an item.", code="invalid_edit")
        await session.delete(original)
    else:
        dish = await session.get(Dish, dish_id)
        if dish is None:
            raise NotFoundError("Dish not found.", code="dish_not_found")
        if dish.restaurant_id != original.restaurant_id:
            raise ConflictError("Choose a dish from the same restaurant.", code="different_restaurant")
        ensure_restaurant_open(rows[0][2])
        validate_dish_for_user(user, dish)
        target = items.get(dish_id)
        if target is not None and target is not original:
            if target.quantity + quantity > MAX_ITEM_QUANTITY:
                raise ConflictError("Maximum quantity per item is 50.", code="quantity_limit")
            target.quantity += quantity
            await session.delete(original)
        else:
            original.dish_id = dish_id
            original.quantity = quantity
    await session.commit()
    return await get_cart(session, user)


async def update_cart_item(
    session: AsyncSession,
    user: User,
    item_id: UUID,
    payload: CartItemUpdate,
) -> CartRead:
    await session.exec(select(User).where(User.id == user.id).with_for_update())

    result = await session.exec(
        select(CartItem).where(CartItem.id == item_id, CartItem.user_id == user.id)
    )
    cart_item = result.first()
    if cart_item is None:
        raise NotFoundError("Cart item not found.", code="cart_item_not_found")

    dish = await session.get(Dish, cart_item.dish_id)
    if dish is None:
        raise NotFoundError("Dish not found.", code="dish_not_found")

    restaurant = await session.get(Restaurant, cart_item.restaurant_id)
    if restaurant is None:
        raise NotFoundError("Restaurant not found.", code="restaurant_not_found")

    ensure_restaurant_open(restaurant)
    validate_dish_for_user(user, dish)

    cart_item.quantity = payload.quantity
    session.add(cart_item)
    await session.commit()
    return await get_cart(session, user)


async def remove_cart_item(session: AsyncSession, user: User, item_id: UUID) -> CartRead:
    result = await session.exec(
        select(CartItem).where(CartItem.id == item_id, CartItem.user_id == user.id)
    )
    cart_item = result.first()
    if cart_item is None:
        raise NotFoundError("Cart item not found.", code="cart_item_not_found")

    await session.delete(cart_item)
    await session.commit()
    return await get_cart(session, user)


async def clear_cart(session: AsyncSession, user: User) -> CartRead:
    await session.exec(delete(CartItem).where(CartItem.user_id == user.id))
    await session.commit()
    return await get_cart(session, user)
