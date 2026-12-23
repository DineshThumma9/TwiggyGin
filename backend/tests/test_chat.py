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
        events.append((event_name, json.loads(data_line)))
    return events


async def _issue_token(client: httpx.AsyncClient) -> str:
    resp = await client.post(
        "/api/eval/token",
        json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500},
    )
    assert resp.status_code == 201
    return resp.json()["token"]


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

    assert [name for name, _ in events] == [
        "meta",
        "tool_start",
        "tool_end",
        "token",
        "token",
        "done",
    ]
    assert events[0][1]["thread_id"] == "t-123"
    assert captured["token"] == token
    assert captured["public_thread_id"] == "t-123"
    assert captured["scoped_thread_id"].startswith("user-")
    assert captured["scoped_thread_id"].endswith(":t-123")
