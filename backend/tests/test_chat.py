import asyncio
import json

import httpx
import pytest

from app.config import settings
from app.db import get_session
from app.main import app
from app.routers import chat as chat_router


@pytest.fixture
def wired_app(monkeypatch, db_factory):
    monkeypatch.setattr(settings, "enable_eval_auth", True)

    async def override_get_session():
        async with db_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    try:
        yield app
    finally:
        app.dependency_overrides.clear()


def _parse_sse(body: str) -> list[tuple[str, dict]]:
    events: list[tuple[str, dict]] = []
    for frame in body.strip().split("\n\n"):
        if not frame.strip():
            continue
        event_name = ""
        data_line = ""
        for line in frame.splitlines():
            if line.startswith("event:"):
                event_name = line.removeprefix("event:").strip()
            elif line.startswith("data:"):
                data_line = line.removeprefix("data:").strip()
        if not data_line:
            continue
        events.append((event_name, json.loads(data_line)))
    return events


async def _issue_token(client: httpx.AsyncClient) -> str:
    resp = await client.post(
        "/api/eval/token",
        json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500},
    )
    assert resp.status_code == 201
    return resp.json()["token"]


async def test_chat_stream_emits_heartbeat_while_waiting(wired_app, monkeypatch):
    async def slow_stream(**kwargs):
        yield ("meta", {"thread_id": kwargs["public_thread_id"]})
        await asyncio.sleep(0.05)
        yield ("done", {"thread_id": kwargs["public_thread_id"]})

    monkeypatch.setattr(chat_router, "stream_agent_events", slow_stream)
    monkeypatch.setattr(chat_router, "_SSE_HEARTBEAT_SECONDS", 0.01)

    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        token = await _issue_token(client)
        resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token}"},
            json={"message": "hi", "thread_id": "t-ping"},
        )

    assert resp.status_code == 200
    assert ": ping" in resp.text
    assert [name for name, _ in _parse_sse(resp.text)] == ["meta", "done"]


async def test_chat_stream_requires_auth(wired_app):
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/api/chat/stream", json={"message": "hi"})
        assert resp.status_code == 401


async def test_chat_stream_requires_message_or_decisions(wired_app):
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        token = await _issue_token(client)
        resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token}"},
            json={"message": "   "},
        )
        assert resp.status_code == 400


async def test_chat_stream_emits_sse_events_and_scopes_thread(wired_app, monkeypatch):
    captured: dict = {}

    async def fake_stream_agent_events(**kwargs):
        captured.update(kwargs)
        yield ("meta", {"thread_id": kwargs["public_thread_id"]})
        yield ("tool_start", {"id": "c1", "name": "search_restaurants", "args": {"city": "Bengaluru"}})
        yield ("tool_end", {"id": "c1", "name": "search_restaurants", "detail": "2 found", "ok": True, "duration_ms": 42})
        yield ("token", {"text": "**Hello** "})
        yield ("token", {"text": "from Genie!"})
        yield ("done", {"thread_id": kwargs["public_thread_id"]})

    monkeypatch.setattr(chat_router, "stream_agent_events", fake_stream_agent_events)
    sentinel_checkpointer = object()
    wired_app.state.checkpointer = sentinel_checkpointer

    try:
        transport = httpx.ASGITransport(app=wired_app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            token = await _issue_token(client)
            resp = await client.post(
                "/api/chat/stream",
                headers={"Authorization": f"Bearer {token}"},
                json={"message": "Order spicy veg under 300", "thread_id": "t-123"},
            )
            assert resp.status_code == 200
            assert resp.headers["content-type"].startswith("text/event-stream")
            events = _parse_sse(resp.text)
    finally:
        wired_app.state.checkpointer = None

    assert [name for name, _ in events] == [
        "meta",
        "tool_start",
        "tool_end",
        "token",
        "token",
        "done",
    ]
    assert events[0][1]["thread_id"] == "t-123"
    assert resp.headers["cache-control"] == "no-cache"
    assert resp.headers["x-accel-buffering"] == "no"
    assert captured["token"] == token
    assert captured["checkpointer"] is sentinel_checkpointer
    assert captured["public_thread_id"] == "t-123"
    assert captured["scoped_thread_id"].startswith("user-")
    assert captured["scoped_thread_id"].endswith(":t-123")


async def test_chat_stream_rejects_invalid_token(wired_app):
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": "Bearer not-a-real-jwt"},
            json={"message": "hi"},
        )
        assert resp.status_code == 401


async def test_chat_stream_isolates_threads_per_user_and_generates_default(wired_app, monkeypatch):
    seen_scoped: list[str] = []

    async def fake_stream_agent_events(**kwargs):
        seen_scoped.append(kwargs["scoped_thread_id"])
        yield ("meta", {"thread_id": kwargs["public_thread_id"]})
        yield ("done", {"thread_id": kwargs["public_thread_id"]})

    monkeypatch.setattr(chat_router, "stream_agent_events", fake_stream_agent_events)

    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        token_a = await _issue_token(client)
        token_b = await _issue_token(client)

        await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "hi", "thread_id": "shared"},
        )
        await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token_b}"},
            json={"message": "hi", "thread_id": "shared"},
        )
        auto_resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "hi"},
        )

    assert len(seen_scoped) == 3
    assert seen_scoped[0] != seen_scoped[1]
    assert _parse_sse(auto_resp.text)[0][1]["thread_id"]


async def test_chat_stream_forwards_decisions_and_handles_errors(wired_app, monkeypatch):
    captured: dict = {}

    async def fake_decisions_stream(**kwargs):
        captured.update(kwargs)
        yield ("meta", {"thread_id": kwargs["public_thread_id"]})
        yield ("done", {"thread_id": kwargs["public_thread_id"]})

    monkeypatch.setattr(chat_router, "stream_agent_events", fake_decisions_stream)

    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        token = await _issue_token(client)
        ok_resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token}"},
            json={"thread_id": "t-resume", "decisions": [{"type": "approve"}]},
        )
        assert ok_resp.status_code == 200
        assert captured["message"] is None
        assert captured["decisions"] == [{"type": "approve"}]

        async def failing_stream(**_kwargs):
            raise RuntimeError("boom")
            yield  # pragma: no cover

        monkeypatch.setattr(chat_router, "stream_agent_events", failing_stream)
        err_resp = await client.post(
            "/api/chat/stream",
            headers={"Authorization": f"Bearer {token}"},
            json={"message": "hi"},
        )
        assert err_resp.status_code == 200
        err_events = _parse_sse(err_resp.text)
        assert err_events == [
            (
                "error",
                {"message": "Genie hit an unexpected error while responding. Please try again."},
            )
        ]
