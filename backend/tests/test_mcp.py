import importlib

import pytest
from fastmcp.exceptions import ToolError
from httpx import ASGITransport, AsyncClient

from app.mcp import mcp
from app.models import DietType, OrderStatus, VegType
from app.security import create_access_token
from tests.factories import make_dish, make_restaurant, make_user, persist

mcp_module = importlib.import_module("app.mcp.mcp")


@pytest.fixture
def mcp_auth(monkeypatch, db_factory):
    """Point MCP tools at the isolated test DB and swap bearer headers per test."""
    monkeypatch.setattr(mcp_module, "async_session_factory", db_factory)

    def set_header(value: str | None) -> None:
        headers = {"authorization": value} if value is not None else {}
        monkeypatch.setattr(mcp_module, "get_http_headers", lambda include=None: headers)

    return set_header


@pytest.mark.parametrize("path", ["/mcp", "/mcp/"])
async def test_mcp_http_without_redirects(path):
    from app.main import app, mcp_app

    async with mcp_app.lifespan(app), AsyncClient(
        transport=ASGITransport(app=app), base_url="http://localhost", follow_redirects=False
    ) as client:
        assert (await client.post(path)).status_code == 401
        response = await client.post(
            path,
            headers={
                "Authorization": f"Bearer {create_access_token(make_user().id)}",
                "Accept": "application/json, text/event-stream",
            },
            json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
        )
        assert response.status_code == 200
        assert "view_cart" in response.text


async def test_lists_all_eight_required_tools():
    tools = await mcp.list_tools()
    tool_names = {tool.name for tool in tools}
    assert tool_names == {
        "search_restaurants",
        "get_menu",
        "add_to_cart",
        "view_cart",
        "preview_order",
        "place_order",
        "track_order",
        "cancel_order",
    }


async def test_missing_or_invalid_token_raises_tool_error(mcp_auth):
    mcp_auth(None)
    with pytest.raises(ToolError, match=r"\[unauthorized\]"):
        await mcp_module.view_cart()

    mcp_auth("Basic abc123")
    with pytest.raises(ToolError, match=r"\[unauthorized\]"):
        await mcp_module.view_cart()

    mcp_auth("Bearer not-a-valid-jwt")
    with pytest.raises(ToolError, match=r"\[unauthorized\]"):
        await mcp_module.view_cart()


async def test_search_restaurants_and_get_menu(session, mcp_auth):
    user = await persist(session, make_user(city="Bengaluru", diet=DietType.VEG, allergens=["peanut"]))
    r_open = await persist(
        session,
        make_restaurant(id="R101", name="Dosa Hub", city="Bengaluru", cuisine="South Indian", is_open=True),
    )
    r_closed = await persist(
        session,
        make_restaurant(id="R102", name="Closed Cafe", city="Bengaluru", cuisine="South Indian", is_open=False),
    )
    safe_dish = await persist(
        session,
        make_dish(r_open.id, id="D101", name="Masala Dosa", veg_type=VegType.VEG, allergens=[], price=180),
    )
    await persist(
        session,
        make_dish(r_open.id, id="D102", name="Peanut Chutney Dosa", veg_type=VegType.VEG, allergens=["peanut"], price=160),
    )
    await persist(
        session,
        make_dish(r_closed.id, id="D103", name="Idli", veg_type=VegType.VEG, allergens=[], price=100),
    )

    mcp_auth(f"Bearer {create_access_token(user.id)}")

    found = await mcp_module.search_restaurants(cuisine="South Indian", open_only=True, sort_by="eta")
    assert [r.id for r in found] == [r_open.id]
    assert found[0].eta_mins is not None

    menu = await mcp_module.get_menu(
        restaurant_id=r_open.id,
        diet=DietType.VEG,
        exclude_allergens=["peanut"],
    )
    assert menu.restaurant.id == r_open.id
    assert [d.id for d in menu.dishes] == [safe_dish.id]


async def test_full_order_lifecycle_via_mcp_tools(session, mcp_auth):
    user = await persist(session, make_user(city="Bengaluru", diet=DietType.VEG))
    restaurant = await persist(session, make_restaurant(id="R201", name="Spice Route", is_open=True))
    dish = await persist(session, make_dish(restaurant.id, id="D201", name="Paneer Tikka", price=250))

    mcp_auth(f"Bearer {create_access_token(user.id)}")

    cart = await mcp_module.add_to_cart(dish_id=dish.id, quantity=2)
    assert cart.item_count == 2
    assert cart.total_amount == 500

    viewed = await mcp_module.view_cart()
    assert viewed.total_amount == 500

    preview = await mcp_module.preview_order()
    assert preview.total_amount == 500
    assert preview.requires_high_value_confirm is False

    order = await mcp_module.place_order(confirmation_id=preview.confirmation_id)
    assert order.status == OrderStatus.PLACED
    assert order.total_amount == 500

    # Reusing the same confirmation_id must fail
    with pytest.raises(ToolError, match=r"\[confirmation_used\]"):
        await mcp_module.place_order(confirmation_id=preview.confirmation_id)

    tracked = await mcp_module.track_order(order_id=order.id)
    assert tracked.id == order.id
    assert tracked.status == OrderStatus.PLACED

    cancelled = await mcp_module.cancel_order(order_id=order.id)
    assert cancelled.status == OrderStatus.CANCELLED


async def test_add_to_cart_guardrails(session, mcp_auth):
    user = await persist(session, make_user(diet=DietType.VEG, allergens=["peanut"]))
    r_open = await persist(session, make_restaurant(id="R301", name="Open Place", is_open=True))
    r_other = await persist(session, make_restaurant(id="R302", name="Other Place", is_open=True))
    r_closed = await persist(session, make_restaurant(id="R303", name="Closed Place", is_open=False))

    safe_dish = await persist(session, make_dish(r_open.id, id="D301", name="Upma", price=150))
    peanut_dish = await persist(session, make_dish(r_open.id, id="D302", name="Peanut Poha", allergens=["peanut"]))
    nonveg_dish = await persist(session, make_dish(r_open.id, id="D303", name="Chicken Curry", veg_type=VegType.NONVEG))
    other_dish = await persist(session, make_dish(r_other.id, id="D304", name="Biryani", price=220))
    closed_dish = await persist(session, make_dish(r_closed.id, id="D305", name="Idli", price=100))

    mcp_auth(f"Bearer {create_access_token(user.id)}")

    with pytest.raises(ToolError, match=r"\[allergen_conflict\]"):
        await mcp_module.add_to_cart(dish_id=peanut_dish.id)

    with pytest.raises(ToolError, match=r"\[diet_violation\]"):
        await mcp_module.add_to_cart(dish_id=nonveg_dish.id)

    with pytest.raises(ToolError, match=r"\[restaurant_closed\]"):
        await mcp_module.add_to_cart(dish_id=closed_dish.id)

    await mcp_module.add_to_cart(dish_id=safe_dish.id)
    with pytest.raises(ToolError, match=r"\[different_restaurant\]"):
        await mcp_module.add_to_cart(dish_id=other_dish.id)


async def test_high_value_order_requires_explicit_confirm(session, mcp_auth):
    user = await persist(session, make_user(diet=DietType.VEG))
    restaurant = await persist(session, make_restaurant(id="R401", name="Feast House", is_open=True))
    dish = await persist(session, make_dish(restaurant.id, id="D401", name="Royal Thali", price=600))

    mcp_auth(f"Bearer {create_access_token(user.id)}")

    await mcp_module.add_to_cart(dish_id=dish.id, quantity=4)  # ₹2,400
    preview = await mcp_module.preview_order()
    assert preview.requires_high_value_confirm is True

    with pytest.raises(ToolError, match=r"\[high_value_confirmation_required\]"):
        await mcp_module.place_order(confirmation_id=preview.confirmation_id, confirm_high_value=False)

    order = await mcp_module.place_order(confirmation_id=preview.confirmation_id, confirm_high_value=True)
    assert order.status == OrderStatus.PLACED
    assert order.total_amount == 2400


async def test_track_and_cancel_enforce_user_isolation(session, mcp_auth):
    owner = await persist(session, make_user(diet=DietType.VEG))
    other = await persist(session, make_user(diet=DietType.VEG))
    restaurant = await persist(session, make_restaurant(id="R501", name="Owner Kitchen", is_open=True))
    dish = await persist(session, make_dish(restaurant.id, id="D501", name="Dosa", price=150))

    mcp_auth(f"Bearer {create_access_token(owner.id)}")
    await mcp_module.add_to_cart(dish_id=dish.id)
    preview = await mcp_module.preview_order()
    order = await mcp_module.place_order(confirmation_id=preview.confirmation_id)

    mcp_auth(f"Bearer {create_access_token(other.id)}")
    with pytest.raises(ToolError, match=r"\[order_not_found\]"):
        await mcp_module.track_order(order_id=order.id)

    with pytest.raises(ToolError, match=r"\[order_not_found\]"):
        await mcp_module.cancel_order(order_id=order.id)
