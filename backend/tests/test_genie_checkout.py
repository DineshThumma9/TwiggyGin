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
            call("preview_order"),
            AIMessage(content="There's no pending preview yet."),
            call("add_to_cart", dish_id=paneer.id, replace_dish_id=paneer.id, quantity=2),
            call("preview_order"),
            call("add_to_cart", dish_id=mild.id, replace_dish_id=paneer.id, quantity=2),
            call("preview_order"),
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
            call("preview_order"),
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
