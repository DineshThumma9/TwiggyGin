"""Unit and integration tests for Genie agent flows and prompt helpers."""

from __future__ import annotations

from contextlib import asynccontextmanager
from types import SimpleNamespace

import pytest
from langchain_core.messages import AIMessage, AIMessageChunk, ToolMessage

import app.agent.agent as agent_module
import app.config as config_module


# ---------------------------------------------------------------------------
# LangSmith env export unit test
# ---------------------------------------------------------------------------


def test_format_cart_summary_caps_large_carts():
    from app.agent.prompts import _format_cart_summary

    assert _format_cart_summary(None) == "Current cart: empty."
    empty = SimpleNamespace(restaurant_id=None, restaurant_name=None, items=[], item_count=0, total_amount=0)
    assert _format_cart_summary(empty) == "Current cart: empty."

    small = SimpleNamespace(
        restaurant_id="R019",
        restaurant_name="Royal Co 19",
        items=[SimpleNamespace(dish_id="D019", dish_name="Veg Hakka Noodles", quantity=2)],
        item_count=2,
        total_amount=456,
    )
    assert _format_cart_summary(small) == "Current cart: Royal Co 19 (R019) — 2× Veg Hakka Noodles (D019) (subtotal ₹456)."

    huge_items = [SimpleNamespace(dish_name=f"Dish {i}", quantity=10) for i in range(10)]
    huge = SimpleNamespace(
        restaurant_id="R019",
        restaurant_name="Royal Co 19",
        items=huge_items,
        item_count=100,
        total_amount=18450,
    )
    summary = _format_cart_summary(huge)
    assert "100 items across 10 dishes" in summary
    assert "+7 more" in summary
    assert "Dish 0" in summary and "Dish 2" in summary
    assert "Dish 9" not in summary


def test_prompt_injection_guard_caches_clean_messages():
    from langchain_core.messages import HumanMessage

    from app.agent.middleware import PromptInjectionGuardMiddleware

    calls: list[str] = []

    class FakeDetector:
        def inspect(self, text: str, threshold: float = 0.5):
            calls.append(text)
            return SimpleNamespace(
                is_attack=False,
                score=0.01,
                canonicalized=SimpleNamespace(cleaned=text),
            )

    mw = PromptInjectionGuardMiddleware(detector=FakeDetector())
    msgs = [
        HumanMessage(content="Order spicy veg under 300"),
        ToolMessage(content='[{"name":"Spice Hub"}]', name="search_restaurants", tool_call_id="t1"),
    ]
    _, blocked1 = mw._screen_messages(msgs)
    assert blocked1 is False
    assert len(calls) == 2

    # Second pass with the same clean messages skips ONNX completely.
    _, blocked2 = mw._screen_messages(msgs)
    assert blocked2 is False
    assert len(calls) == 2

    # A new tool message is still scanned.
    msgs2 = [*msgs, ToolMessage(content='[{"name":"Curry Leaf"}]', name="get_menu", tool_call_id="t2")]
    _, blocked3 = mw._screen_messages(msgs2)
    assert blocked3 is False
    assert len(calls) == 3


def test_export_langsmith_env_respects_existing_shell_env(monkeypatch):
    monkeypatch.setenv("LANGCHAIN_PROJECT", "shell-override-project")
    monkeypatch.delenv("LANGSMITH_PROJECT", raising=False)
    monkeypatch.setattr(config_module.settings, "langchain_project", "dotenv-project")
    monkeypatch.setattr(config_module.settings, "langsmith_project", None)

    config_module._export_langsmith_env()

    assert config_module.os.environ["LANGCHAIN_PROJECT"] == "shell-override-project"
    assert config_module.os.environ["LANGSMITH_PROJECT"] == "dotenv-project"


# ---------------------------------------------------------------------------
# Multi-turn agent integration tests (preview -> interrupt -> reject / approve)
# ---------------------------------------------------------------------------


async def test_agent_multi_turn_reject_edit_skips_order_placement(monkeypatch):
    placed_orders: list[str] = []

    class FakeAgent:
        async def astream(self, agent_input, config, stream_mode, context=None):
            if hasattr(agent_input, "resume"):
                decision = agent_input.resume["decisions"][0]
                if decision["type"] == "approve":
                    placed_orders.append("order-1")
                    yield (
                        "updates",
                        {
                            "tools": {
                                "messages": [
                                    ToolMessage(
                                        content='{"order_id":"order-1","status":"PLACED"}',
                                        name="place_order",
                                        tool_call_id="tc-place",
                                    )
                                ]
                            }
                        },
                    )
                else:
                    yield (
                        "messages",
                        (AIMessageChunk(content="Sure, what would you like to change in your order?"), {}),
                    )
                return

            yield (
                "updates",
                {
                    "model": {
                        "messages": [
                            AIMessage(
                                content="",
                                tool_calls=[{"id": "tc-place", "name": "place_order", "args": {"confirmation_id": "cid-1"}}],
                            )
                        ]
                    }
                },
            )
            yield (
                "updates",
                {
                    "__interrupt__": (
                        SimpleNamespace(
                            value={
                                "action_requests": [{"name": "place_order", "args": {"confirmation_id": "cid-1"}}],
                                "review_configs": [{"action_name": "place_order", "allowed_decisions": ["approve", "reject"]}],
                            }
                        ),
                    )
                },
            )

    @asynccontextmanager
    async def fake_compiled_agent(token, checkpointer=None, store=None, user=None, aux_records=None):
        yield FakeAgent()

    monkeypatch.setattr(agent_module, "compiled_agent", fake_compiled_agent)
    monkeypatch.setattr(agent_module, "decode_access_token", lambda _tok: "u-42")

    # Turn 1: hits confirmation interrupt before placing order
    turn1 = [
        ev
        async for ev in agent_module.stream_agent_events(
            token="tok",
            scoped_thread_id="u-42:t-9",
            public_thread_id="t-9",
            message="yes",
        )
    ]
    assert any(name == "interrupt" for name, _ in turn1)
    assert placed_orders == []

    # Turn 2: user clicks "Edit order" (reject with message) -> no order placed
    turn2 = [
        ev
        async for ev in agent_module.stream_agent_events(
            token="tok",
            scoped_thread_id="u-42:t-9",
            public_thread_id="t-9",
            decisions=[{"type": "reject", "message": "I want to edit this order before placing it."}],
        )
    ]
    assert placed_orders == []
    tokens = "".join(payload["text"] for name, payload in turn2 if name == "token")
    assert "change" in tokens.lower()
