import importlib

import httpx
import pytest
from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import ToolError

from app.config import settings
from app.db import get_session
from app.main import app
from app.models import DietType, VegType
from tests.factories import make_dish, make_restaurant, persist

mcp_module = importlib.import_module("app.mcp.mcp")


@pytest.fixture
def wired_app(monkeypatch, db_factory):
    """Wire FastAPI REST + mounted /mcp to the isolated per-test SQLite DB."""
    monkeypatch.setattr(mcp_module, "async_session_factory", db_factory)
    monkeypatch.setattr(settings, "enable_eval_auth", True)

    async def override_get_session():
        async with db_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    try:
        yield app
    finally:
        app.dependency_overrides.clear()


async def test_mcp_http_rejects_missing_and_invalid_tokens(wired_app):
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        r_missing = await client.post(
            "/mcp/",
            json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
        )
        assert r_missing.status_code == 401
        assert r_missing.json()["code"] == "unauthorized"

        r_bad = await client.post(
            "/mcp/",
            headers={"Authorization": "Bearer not-a-real-jwt"},
            json={"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
        )
        assert r_bad.status_code == 401
        assert r_bad.json()["code"] == "unauthorized"


async def test_eval_token_to_mcp_streamable_http_end_to_end(wired_app, session):
    restaurant = await persist(
        session,
        make_restaurant(id="R001", name="Chaat Hub", city="Bengaluru", cuisine="South Indian", is_open=True),
    )
    dish = await persist(
        session,
        make_dish(restaurant.id, id="D0001", name="Masala Dosa", veg_type=VegType.VEG, price=240, allergens=[]),
    )
    await persist(
        session,
        make_dish(restaurant.id, id="D0002", name="Peanut Dosa", veg_type=VegType.VEG, price=220, allergens=["peanut"]),
    )

    async with mcp_module.mcp_app.lifespan(wired_app):
        asgi_transport = httpx.ASGITransport(app=wired_app)
        async with httpx.AsyncClient(transport=asgi_transport, base_url="http://test") as http_client:
            # 1. Create two isolated eval users via required contract
            eval_a = await http_client.post(
                "/api/eval/token",
                json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500},
            )
            assert eval_a.status_code == 201
            token_a = eval_a.json()["token"]

            eval_b = await http_client.post(
                "/api/eval/token",
                json={"diet": "veg", "allergens": [], "city": "Bengaluru", "budget": 500},
            )
            assert eval_b.status_code == 201
            token_b = eval_b.json()["token"]

        def _mcp_client(token: str) -> Client:
            return Client(
                StreamableHttpTransport(
                    url="http://test/mcp/",
                    headers={"Authorization": f"Bearer {token}"},
                    httpx_client_factory=lambda **kwargs: httpx.AsyncClient(
                        transport=asgi_transport,
                        base_url="http://test",
                        **kwargs,
                    ),
                )
            )

        # 2. User A drives the full ordering flow over real Streamable HTTP JSON-RPC
        async with _mcp_client(token_a) as client_a:
            tools = await client_a.list_tools()
            assert {t.name for t in tools} == {
                "search_restaurants",
                "get_menu",
                "add_to_cart",
                "view_cart",
                "preview_order",
                "place_order",
                "track_order",
                "cancel_order",
            }

            r_res = await client_a.call_tool("search_restaurants", {"open_only": True, "sort_by": "eta"})
            assert r_res.data[0]["id"] == restaurant.id if isinstance(r_res.data[0], dict) else r_res.data[0].id == restaurant.id

            m_res = await client_a.call_tool(
                "get_menu",
                {"restaurant_id": restaurant.id, "diet": DietType.VEG.value, "exclude_allergens": ["peanut"]},
            )
            dishes = m_res.data["dishes"] if isinstance(m_res.data, dict) else m_res.data.dishes
            assert len(dishes) == 1

            # Allergen trap blocked over HTTP
            with pytest.raises(ToolError, match=r"\[allergen_conflict\]"):
                await client_a.call_tool("add_to_cart", {"dish_id": "D0002", "quantity": 1})

            await client_a.call_tool("add_to_cart", {"dish_id": dish.id, "quantity": 1})
            cart_res = await client_a.call_tool("view_cart", {})
            total = cart_res.data["total_amount"] if isinstance(cart_res.data, dict) else cart_res.data.total_amount
            assert total == 240

            prev_res = await client_a.call_tool("preview_order", {})
            conf_id = (
                prev_res.data["confirmation_id"]
                if isinstance(prev_res.data, dict)
                else prev_res.data.confirmation_id
            )
            order_res = await client_a.call_tool("place_order", {"confirmation_id": str(conf_id)})
            order_id = order_res.data["id"] if isinstance(order_res.data, dict) else order_res.data.id

            track_res = await client_a.call_tool("track_order", {"order_id": str(order_id)})
            status = track_res.data["status"] if isinstance(track_res.data, dict) else track_res.data.status
            assert status == "PLACED"

        # 3. User B cannot track or cancel User A's order over HTTP
        async with _mcp_client(token_b) as client_b:
            with pytest.raises(ToolError, match=r"\[order_not_found\]"):
                await client_b.call_tool("track_order", {"order_id": str(order_id)})
            with pytest.raises(ToolError, match=r"\[order_not_found\]"):
                await client_b.call_tool("cancel_order", {"order_id": str(order_id)})

        # 4. User A cancels their own order
        async with _mcp_client(token_a) as client_a:
            cancel_res = await client_a.call_tool("cancel_order", {"order_id": str(order_id)})
            c_status = cancel_res.data["status"] if isinstance(cancel_res.data, dict) else cancel_res.data.status
            assert c_status == "CANCELLED"
