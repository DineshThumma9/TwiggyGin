from contextlib import asynccontextmanager
from importlib import import_module

import pytest
from fastmcp import Client
from langchain.agents import create_agent
from langchain.mcp import as_langchain_tool
from langchain_core.language_models.fake_chat_models import FakeMessagesListChatModel
from langchain_core.messages import AIMessage
from langgraph.checkpoint.memory import InMemorySaver
from sqlmodel import select

from app.agent import agent as genie
from app.agent import middleware
from app.mcp import mcp
from app.models import DietType, Order
from app.security import create_access_token
from app.services.cart import get_cart
from tests.factories import make_dish, make_restaurant, make_user, persist


class ScriptedModel(FakeMessagesListChatModel):
    def bind_tools(self, tools, **kwargs):
        assert "place_order" not in {tool.name for tool in tools}
        return self


def call(name, **args):
    return AIMessage(content="", tool_calls=[{"name": name, "args": args, "id": name}])


@pytest.mark.parametrize("price", [200, 1100])
async def test_checkout_requires_preview_and_explicit_confirmation(
    monkeypatch, db_factory, session, price
):
    user = make_user(default_budget=4000, allergens=["peanut"])
    restaurant = make_restaurant()
    paneer = make_dish(restaurant.id, name="Spicy Paneer", price=price, spice_level=4)
    mild = make_dish(restaurant.id, name="Mild Bowl", price=price, spice_level=1)
    await persist(session, user, restaurant, paneer, mild)
    server = import_module("app.mcp.mcp")
    token = create_access_token(user.id)
    monkeypatch.setattr(server, "async_session_factory", db_factory)
    monkeypatch.setattr(
        server, "get_http_headers", lambda **kwargs: {"authorization": f"Bearer {token}"}
    )
    model = ScriptedModel(
        responses=[
            AIMessage(content="What kind of food would you like?"),
            call("add_to_cart", dish_id=paneer.id, quantity=1),
            AIMessage(content="There's no pending preview yet."),
            call("add_to_cart", dish_id=paneer.id, replace_dish_id=paneer.id, quantity=2),
            call("add_to_cart", dish_id=mild.id, replace_dish_id=paneer.id, quantity=2),
            AIMessage(content="No pending preview in this chat."),
        ]
    )
    saver = InMemorySaver()
    monkeypatch.setattr(middleware, "_get_model", lambda *_: model)

    @asynccontextmanager
    async def compiled(*args, **kwargs):
        async with Client(mcp) as client:
            tools = [await as_langchain_tool(tool, client) for tool in await client.list_tools()]
            yield create_agent(
                model, tools, middleware=middleware._get_middleware(user), checkpointer=saver
            )

    monkeypatch.setattr(genie, "compiled_agent", compiled)

    async def turn(text, thread="main"):
        events = [
            event
            async for event in genie.stream_agent_events(
                token=token,
                user=user,
                scoped_thread_id=f"{user.id}:{thread}",
                public_thread_id=thread,
                message=text,
            )
        ]
        return "".join(data["text"] for name, data in events if name == "token")

    assert "?" in await turn("something nice")
    assert "Spicy Paneer" in await turn("order paneer")
    assert "stopped checkout" in await turn("no")
    assert "no pending" in (await turn("yes")).lower()
    assert "2 × Spicy Paneer" in await turn("make it two")
    preview = await turn("swap the paneer for something less spicy")
    assert "2 × Mild Bowl" in preview and f"₹{2 * price}" in preview and "yes" in preview
    assert "ETA" in preview
    assert "placed" not in await turn("yes", thread="other")
    assert not (await session.exec(select(Order))).all()
    if price > 1000:
        assert "confirm again" in await turn("yes")
        assert not (await session.exec(select(Order))).all()
    assert "placed" in await turn("yes")
    assert len((await session.exec(select(Order))).all()) == 1
    assert not (await get_cart(session, user)).items


async def test_parallel_add_and_preview_model_response_is_serialized(
    monkeypatch, db_factory, session
):
    user = make_user(default_budget=4000, diet=DietType.VEG)
    restaurant = make_restaurant()
    paneer = make_dish(restaurant.id, name="Paneer Bowl", price=286)
    await persist(session, user, restaurant, paneer)
    server = import_module("app.mcp.mcp")
    token = create_access_token(user.id)
    monkeypatch.setattr(server, "async_session_factory", db_factory)
    monkeypatch.setattr(
        server, "get_http_headers", lambda **kwargs: {"authorization": f"Bearer {token}"}
    )
    model = ScriptedModel(
        responses=[
            AIMessage(
                content="",
                tool_calls=[
                    {
                        "id": "call-add",
                        "name": "add_to_cart",
                        "args": {"dish_id": paneer.id, "quantity": 1},
                    },
                    {"id": "call-preview", "name": "preview_order", "args": {}},
                ],
            ),
        ]
    )
    saver = InMemorySaver()
    monkeypatch.setattr(middleware, "_get_model", lambda *_: model)

    @asynccontextmanager
    async def compiled(*args, **kwargs):
        async with Client(mcp) as client:
            tools = [await as_langchain_tool(tool, client) for tool in await client.list_tools()]
            yield create_agent(
                model, tools, middleware=middleware._get_middleware(user), checkpointer=saver
            )

    monkeypatch.setattr(genie, "compiled_agent", compiled)

    async def turn(text, thread="parallel"):
        events = [
            event
            async for event in genie.stream_agent_events(
                token=token,
                user=user,
                scoped_thread_id=f"{user.id}:{thread}",
                public_thread_id=thread,
                message=text,
            )
        ]
        return events

    events = await turn("order paneer")
    previews = [data["preview"] for name, data in events if name == "preview"]
    text = "".join(data["text"] for name, data in events if name == "token")
    assert len(previews) == 1
    assert previews[0]["items"][0]["quantity"] == 1
    assert "1 × Paneer Bowl" in text and "₹286" in text
    cart = await get_cart(session, user)
    assert cart.item_count == 1

    done = await turn("yes")
    assert "Order" in "".join(data["text"] for name, data in done if name == "token")
    assert len((await session.exec(select(Order))).all()) == 1


def test_checkout_confirmation_accepts_natural_replies_and_list_content():
    from uuid import uuid4
    from langchain_core.messages import HumanMessage, ToolMessage
    from app.agent.checkout import _checkout_result, _confirmation

    preview_meta = {
        "confirmation_id": str(uuid4()),
        "restaurant_id": "r1",
        "restaurant_name": "Test Kitchen",
        "items": [
            {
                "id": str(uuid4()),
                "dish_id": "d1",
                "restaurant_id": "r1",
                "dish_name": "Dosa",
                "quantity": 1,
                "unit_price": 120,
                "line_total": 120,
                "veg_type": "veg",
                "jain_friendly": True,
                "spice_level": 1,
                "allergens": [],
            }
        ],
        "total_amount": 120,
        "eta_mins": 25,
        "requires_high_value_confirm": False,
        "high_value_threshold": 1000,
        "expires_at": "2030-01-01T00:00:00Z",
    }
    prev_ai = AIMessage(content="Reply yes to confirm.", response_metadata={"checkout": preview_meta})

    for reply in ["ok", "okay", "sure", "yeah", "yep", "confirm", "go ahead", "yes, place it", "ok, go ahead"]:
        resp = _confirmation(prev_ai, HumanMessage(content=reply))
        assert resp is not None, f"Expected confirmation match for {reply!r}"
        assert resp.result[0].tool_calls[0]["name"] == "place_order"

    list_resp = _confirmation(prev_ai, HumanMessage(content=[{"type": "text", "text": "confirm"}]))
    assert list_resp is not None
    assert list_resp.result[0].tool_calls[0]["name"] == "place_order"

    expired_resp = _checkout_result(
        ToolMessage(
            content="[confirmation_expired] Preview expired.",
            name="place_order",
            tool_call_id="t1",
            status="error",
        )
    )
    assert expired_resp is not None
    assert expired_resp.result[0].tool_calls[0]["name"] == "preview_order"


def test_checkout_middleware_sync_hooks_and_show_order_preview_intercept():
    from types import SimpleNamespace
    from langchain_core.messages import HumanMessage
    from app.agent.checkout import CheckoutMiddleware

    mw = CheckoutMiddleware()
    llm_called = False

    def sync_handler(_req):
        nonlocal llm_called
        llm_called = True
        return SimpleNamespace(result=[AIMessage(content="from llm")])

    req = SimpleNamespace(
        state={"messages": [HumanMessage(content="Show order preview")]},
        tools=[],
        override=lambda **kw: SimpleNamespace(tools=kw["tools"], state={"messages": []}),
    )
    resp = mw.wrap_model_call(req, sync_handler)
    assert llm_called is False
    assert resp.result[0].tool_calls[0]["name"] == "preview_order"

    tool_req = SimpleNamespace(
        tool_call={"id": "p1", "name": "place_order", "args": {"confirmation_id": "x"}},
        state={"messages": [HumanMessage(content="yes")]},
    )
    denied = mw.wrap_tool_call(tool_req, lambda _r: "should-not-run")
    assert denied.status == "error"
    assert "confirmation" in denied.content.lower()
