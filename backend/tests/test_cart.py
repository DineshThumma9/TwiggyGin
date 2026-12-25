import pytest
from sqlmodel import select

from app.exceptions import ConflictError, GuardrailError
from app.models import CartItem, DietType, VegType
from app.schemas import CartItemAdd
from app.services.cart import add_to_cart, clear_cart, get_cart, remove_cart_item, update_cart_item
from tests.factories import make_dish, make_restaurant, make_user, persist


async def test_empty_cart_and_add_item_serializes_fields(session):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant())
    dish = await persist(
        session,
        make_dish(
            restaurant.id,
            name="Paneer Tikka",
            price=240,
            allergens=["dairy"],
            prep_minutes=12,
        ),
    )

    empty = await get_cart(session, user)
    assert empty.item_count == 0
    assert empty.items == []
    assert empty.restaurant_id is None

    cart = await add_to_cart(session, user, CartItemAdd(dish_id=dish.id, quantity=2))
    assert cart.restaurant_id == restaurant.id
    assert cart.restaurant_name == restaurant.name
    assert cart.item_count == 2
    assert cart.total_amount == 480
    assert cart.eta_mins is not None
    assert len(cart.items) == 1
    line = cart.items[0]
    assert line.dish_id == dish.id
    assert line.veg_type == VegType.VEG
    assert line.allergens == ["dairy"]
    assert line.unit_price == 240
    assert line.line_total == 480

    # Adding the same dish again increments the existing line.
    cart = await add_to_cart(session, user, CartItemAdd(dish_id=dish.id, quantity=1))
    assert cart.item_count == 3
    assert len(cart.items) == 1
    assert cart.items[0].quantity == 3


async def test_add_rejects_allergen_conflict_without_writing_cart(session):
    user = await persist(session, make_user(allergens=["peanut"]))
    restaurant = await persist(session, make_restaurant())
    dish = await persist(session, make_dish(restaurant.id, allergens=["peanut"]))

    with pytest.raises(GuardrailError) as exc:
        await add_to_cart(session, user, CartItemAdd(dish_id=dish.id))
    assert exc.value.code == "allergen_conflict"
    assert list((await session.exec(select(CartItem))).all()) == []


async def test_add_rejects_diet_violation(session):
    user = await persist(session, make_user(diet=DietType.VEG))
    restaurant = await persist(session, make_restaurant())
    dish = await persist(
        session,
        make_dish(restaurant.id, name="Chicken Curry", veg_type=VegType.NONVEG),
    )

    with pytest.raises(GuardrailError) as exc:
        await add_to_cart(session, user, CartItemAdd(dish_id=dish.id))
    assert exc.value.code == "diet_violation"


async def test_add_rejects_closed_restaurant(session):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant(is_open=False))
    dish = await persist(session, make_dish(restaurant.id))

    with pytest.raises(GuardrailError) as exc:
        await add_to_cart(session, user, CartItemAdd(dish_id=dish.id))
    assert exc.value.code == "restaurant_closed"


async def test_add_rejects_items_from_different_restaurant(session):
    user = await persist(session, make_user())
    first_restaurant = await persist(session, make_restaurant(name="First"))
    second_restaurant = await persist(session, make_restaurant(name="Second"))
    first_dish = await persist(session, make_dish(first_restaurant.id, name="First Dish"))
    second_dish = await persist(session, make_dish(second_restaurant.id, name="Second Dish"))

    await add_to_cart(session, user, CartItemAdd(dish_id=first_dish.id))
    with pytest.raises(ConflictError) as exc:
        await add_to_cart(session, user, CartItemAdd(dish_id=second_dish.id))
    assert exc.value.code == "different_restaurant"
    assert "replace_cart=true" in exc.value.message
    assert "First" in exc.value.message

    cart = await get_cart(session, user)
    assert [item.dish_id for item in cart.items] == [first_dish.id]


async def test_add_replace_cart_swaps_restaurant_atomically(session):
    user = await persist(session, make_user())
    first_restaurant = await persist(session, make_restaurant(name="First"))
    second_restaurant = await persist(session, make_restaurant(name="Second"))
    first_dish = await persist(session, make_dish(first_restaurant.id, name="First Dish"))
    second_dish = await persist(session, make_dish(second_restaurant.id, name="Second Dish"))

    await add_to_cart(session, user, CartItemAdd(dish_id=first_dish.id))
    cart = await add_to_cart(
        session, user, CartItemAdd(dish_id=second_dish.id, quantity=2, replace_cart=True)
    )
    assert cart.restaurant_id == second_restaurant.id
    assert [(item.dish_id, item.quantity) for item in cart.items] == [(second_dish.id, 2)]


async def test_update_remove_and_clear_cart(session):
    user = await persist(session, make_user())
    restaurant = await persist(session, make_restaurant())
    dish = await persist(session, make_dish(restaurant.id))
    cart = await add_to_cart(session, user, CartItemAdd(dish_id=dish.id, quantity=2))
    item_id = cart.items[0].id

    from app.schemas import CartItemUpdate

    updated = await update_cart_item(session, user, item_id, CartItemUpdate(quantity=4))
    assert updated.item_count == 4

    removed = await remove_cart_item(session, user, item_id)
    assert removed.items == []

    await add_to_cart(session, user, CartItemAdd(dish_id=dish.id))
    cleared = await clear_cart(session, user)
    assert cleared.items == []
    assert cleared.item_count == 0


async def test_update_cart_item_enforces_guardrails(session):
    user = await persist(session, make_user(diet=DietType.VEG, allergens=[]))
    restaurant = await persist(session, make_restaurant(is_open=True))
    dish = await persist(session, make_dish(restaurant.id, allergens=["peanut"]))
    cart = await add_to_cart(session, user, CartItemAdd(dish_id=dish.id, quantity=1))
    item_id = cart.items[0].id

    from app.schemas import CartItemUpdate

    # Rejects quantity increase after the user adds a conflicting allergen.
    user.allergens = ["peanut"]
    session.add(user)
    await session.commit()
    with pytest.raises(GuardrailError) as exc:
        await update_cart_item(session, user, item_id, CartItemUpdate(quantity=3))
    assert exc.value.code == "allergen_conflict"

    # Rejects quantity increase after the restaurant closes.
    user.allergens = []
    restaurant.is_open = False
    session.add(user)
    session.add(restaurant)
    await session.commit()
    with pytest.raises(GuardrailError) as exc:
        await update_cart_item(session, user, item_id, CartItemUpdate(quantity=3))
    assert exc.value.code == "restaurant_closed"
