from datetime import timedelta

import pytest
from sqlmodel import select

from app.config import settings
from app.exceptions import BadRequestError, ConflictError, GuardrailError, NotFoundError
from app.models import CartItem, Order, OrderConfirmation, OrderStatus, utc_now
from app.schemas import CartItemAdd, PlaceOrderRequest
from app.services.cart import add_to_cart
from app.services.orders import (
    cancel_order,
    compute_cart_hash,
    compute_order_status,
    get_order,
    list_orders,
    place_order,
    preview_order,
)
from tests.factories import make_dish, make_restaurant, make_user, persist


async def setup_order_context(session, *, price: int = 200, name: str = "Paneer Bowl"):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant(name="Order Kitchen"))
    dish = await persist(
        session,
        make_dish(restaurant.id, name=name, price=price, allergens=["dairy"]),
    )
    await add_to_cart(session, user, CartItemAdd(dish_id=dish.id, quantity=2))
    return user, restaurant, dish


async def test_preview_requires_non_empty_cart(session):
    user = await persist(session, make_user())
    with pytest.raises(BadRequestError) as exc:
        await preview_order(session, user)
    assert exc.value.code == "empty_cart"


async def test_preview_creates_confirmation_with_hash_and_threshold(session):
    user, restaurant, dish = await setup_order_context(session, price=200)

    preview = await preview_order(session, user)
    assert preview.restaurant_id == restaurant.id
    assert preview.restaurant_name == restaurant.name
    assert preview.total_amount == 400
    assert preview.requires_high_value_confirm is False
    assert preview.high_value_threshold == settings.high_value_threshold

    confirmation = await session.get(OrderConfirmation, preview.confirmation_id)
    assert confirmation is not None
    assert confirmation.user_id == user.id
    assert confirmation.total_amount == 400
    assert confirmation.used_at is None
    assert len(confirmation.cart_hash) == 64
    assert confirmation.cart_hash != compute_cart_hash(
        restaurant.id,
        [(CartItem(restaurant_id=restaurant.id, dish_id=dish.id, quantity=3, user_id=user.id), dish, restaurant)],
    )


async def test_place_order_creates_order_clears_cart_and_marks_confirmation_used(session):
    user, restaurant, dish = await setup_order_context(session, price=150)
    preview = await preview_order(session, user)

    order = await place_order(
        session,
        user,
        PlaceOrderRequest(
            confirmation_id=preview.confirmation_id,
            delivery_instructions=" Leave at reception ",
        ),
    )
    assert order.restaurant_id == restaurant.id
    assert order.restaurant_cuisine == restaurant.cuisine
    assert order.total_amount == 300
    assert order.status == OrderStatus.PLACED
    assert len(order.items) == 1
    assert order.items[0].dish_id == dish.id
    assert order.items[0].dish_name == dish.name
    assert order.items[0].line_total == 300
    assert order.items[0].veg_type == dish.veg_type
    assert order.items[0].jain_friendly == dish.jain_friendly
    assert order.items[0].spice_level == dish.spice_level
    assert order.items[0].allergens == dish.allergens

    assert list((await session.exec(select(CartItem))).all()) == []
    confirmation = await session.get(OrderConfirmation, preview.confirmation_id)
    assert confirmation.used_at is not None

    listed = await list_orders(session, user)
    assert [item.id for item in listed] == [order.id]
    fetched = await get_order(session, user, order.id)
    assert fetched.id == order.id
    assert order.delivery_instructions == "Leave at reception"
    assert listed[0].delivery_instructions == order.delivery_instructions
    assert fetched.delivery_instructions == order.delivery_instructions


async def test_place_order_rejects_cart_changed_after_preview(session):
    user, _, _ = await setup_order_context(session, price=100)
    preview = await preview_order(session, user)

    cart_item = (await session.exec(select(CartItem))).first()
    cart_item.quantity = 3
    session.add(cart_item)
    await session.commit()

    with pytest.raises(ConflictError) as exc:
        await place_order(session, user, PlaceOrderRequest(confirmation_id=preview.confirmation_id))
    assert exc.value.code == "cart_changed"


async def test_place_order_rejects_expired_confirmation(session):
    user, _, _ = await setup_order_context(session, price=100)
    preview = await preview_order(session, user)
    confirmation = await session.get(OrderConfirmation, preview.confirmation_id)
    confirmation.expires_at = utc_now() - timedelta(seconds=1)
    session.add(confirmation)
    await session.commit()

    with pytest.raises(ConflictError) as exc:
        await place_order(session, user, PlaceOrderRequest(confirmation_id=preview.confirmation_id))
    assert exc.value.code == "confirmation_expired"


async def test_place_order_rejects_reused_confirmation(session):
    user, _, _ = await setup_order_context(session, price=100)
    preview = await preview_order(session, user)
    payload = PlaceOrderRequest(confirmation_id=preview.confirmation_id)

    await place_order(session, user, payload)
    with pytest.raises(ConflictError) as exc:
        await place_order(session, user, payload)
    assert exc.value.code == "confirmation_used"


async def test_high_value_order_requires_explicit_confirmation(session, monkeypatch):
    monkeypatch.setattr(settings, "high_value_threshold", 100)
    user, restaurant, dish = await setup_order_context(session, price=250)
    preview = await preview_order(session, user)

    assert preview.total_amount == 500
    assert preview.requires_high_value_confirm is True
    assert preview.high_value_threshold == 100

    with pytest.raises(GuardrailError) as exc:
        await place_order(session, user, PlaceOrderRequest(confirmation_id=preview.confirmation_id))
    assert exc.value.code == "high_value_confirmation_required"

    confirmation = await session.get(OrderConfirmation, preview.confirmation_id)
    assert confirmation.used_at is None
    assert len((await session.exec(select(CartItem))).all()) == 1

    order = await place_order(
        session,
        user,
        PlaceOrderRequest(confirmation_id=preview.confirmation_id, confirm_high_value=True),
    )
    assert order.total_amount == 500
    assert order.status == OrderStatus.PLACED


async def test_cancel_order_within_window_then_rejects_second_cancel(session):
    user, _, _ = await setup_order_context(session, price=100)
    preview = await preview_order(session, user)
    order = await place_order(session, user, PlaceOrderRequest(confirmation_id=preview.confirmation_id))

    cancelled = await cancel_order(session, user, order.id)
    assert cancelled.status == OrderStatus.CANCELLED
    assert cancelled.cancelled_at is not None

    with pytest.raises(ConflictError) as exc:
        await cancel_order(session, user, order.id)
    assert exc.value.code == "already_cancelled"


async def test_cancel_order_rejects_after_prep_cutoff(session):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant())
    order = await persist(
        session,
        Order(
            user_id=user.id,
            restaurant_id=restaurant.id,
            status=OrderStatus.PLACED,
            total_amount=100,
            eta_mins=20,
            created_at=utc_now() - timedelta(seconds=61),
        ),
    )
    assert compute_order_status(order) == OrderStatus.PREPARING

    with pytest.raises(ConflictError) as exc:
        await cancel_order(session, user, order.id)
    assert exc.value.code == "cannot_cancel"


async def test_cancel_order_allows_accepted_order_within_window(session):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant())
    order = await persist(
        session,
        Order(
            user_id=user.id,
            restaurant_id=restaurant.id,
            status=OrderStatus.PLACED,
            total_amount=100,
            eta_mins=20,
            created_at=utc_now() - timedelta(seconds=45),
        ),
    )
    cancelled = await cancel_order(session, user, order.id)
    assert cancelled.status == OrderStatus.CANCELLED


async def test_cancel_order_rejects_other_users_order(session):
    user, _, _ = await setup_order_context(session, price=100)
    other_user = await persist(session, make_user(email="other@example.com"))
    preview = await preview_order(session, user)
    order = await place_order(session, user, PlaceOrderRequest(confirmation_id=preview.confirmation_id))

    with pytest.raises(NotFoundError) as exc:
        await cancel_order(session, other_user, order.id)
    assert exc.value.code == "order_not_found"
