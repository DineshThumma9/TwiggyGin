import json
from contextlib import asynccontextmanager
from types import SimpleNamespace
from uuid import uuid4

from typer.testing import CliRunner

from app import cli as cli_module

runner = CliRunner()


def test_cli_list_intents_filters_by_kind():
    result = runner.invoke(cli_module.app, ["list-intents", "--kind", "high_value"])
    assert result.exit_code == 0
    rows = json.loads(result.stdout)
    assert len(rows) > 0
    assert all(row["kind"] == "high_value" for row in rows)


def test_cli_turn_outputs_compact_json(monkeypatch):
    fake_user = SimpleNamespace(id=uuid4(), email="alex@example.com")

    async def fake_resolve_user(_email):
        return fake_user

    @asynccontextmanager
    async def fake_lifespan():
        yield ("cp", "store")

    captured: dict[str, str] = {}

    async def fake_stream_agent_events(**kwargs):
        captured["scoped_thread_id"] = kwargs["scoped_thread_id"]
        yield ("tool_start", {"name": "search_restaurants", "args": {"city": "Pune"}})
        yield ("token", {"text": "Found 2 restaurants."})
        yield ("done", {"thread_id": "t1", "usage": {"total_tokens": 42, "cost_usd": 0.001}})

    monkeypatch.setattr(cli_module, "_resolve_user", fake_resolve_user)
    monkeypatch.setattr(cli_module, "agent_lifespan", fake_lifespan)
    monkeypatch.setattr(cli_module, "stream_agent_events", fake_stream_agent_events)

    result = runner.invoke(cli_module.app, ["turn", "Find veg food", "--thread", "t1"])
    assert result.exit_code == 0
    assert captured["scoped_thread_id"] == f"user-{fake_user.id}:t1"
    payload = json.loads(result.stdout)
    assert payload["thread_id"] == "t1"
    assert payload["reply"] == "Found 2 restaurants."
    assert payload["tool_calls"] == [{"name": "search_restaurants", "args": {"city": "Pune"}}]
    assert payload["usage"]["total_tokens"] == 42


def test_cli_eval_filters_by_id_and_exits_nonzero_on_failure(monkeypatch):
    @asynccontextmanager
    async def fake_lifespan():
        yield ("cp", "store")

    async def fake_evaluate_intent(intent, checkpointer=None, store=None):
        return {
            "id": intent["id"],
            "kind": "order_confirmation",
            "passed": intent["id"] == 1,
            "checks": {"no_error": True},
            "task_criteria": {"cart_ready_after_turn1": intent["id"] == 1},
            "violations": [],
            "tools_used": ["search_restaurants"],
            "total_tokens": 100,
            "cost_usd": 0.002,
            "reply": "Test reply",
        }

    fake_eval_mod = SimpleNamespace(
        _intent_kind=lambda _expect: "order_confirmation",
        _evaluate_intent=fake_evaluate_intent,
    )
    monkeypatch.setattr(cli_module, "_load_eval_module", lambda: fake_eval_mod)
    monkeypatch.setattr(cli_module, "agent_lifespan", fake_lifespan)

    ok_res = runner.invoke(cli_module.app, ["eval", "--id", "1"])
    assert ok_res.exit_code == 0
    ok_payload = json.loads(ok_res.stdout)
    assert ok_payload["summary"]["passed"] == 1
    assert ok_payload["results"][0]["id"] == 1

    fail_res = runner.invoke(cli_module.app, ["eval", "--id", "2"])
    assert fail_res.exit_code == 1
    fail_payload = json.loads(fail_res.stdout)
    assert fail_payload["summary"]["failed"] == 1
    assert fail_payload["results"][0]["failed_criteria"] == ["cart_ready_after_turn1"]
