from typing import Any, Literal

from pydantic import BaseModel, Field


class ChatDecision(BaseModel):
    type: Literal["approve", "reject", "edit"]
    edited_action: dict[str, Any] | None = None
    message: str | None = None


class ChatStreamRequest(BaseModel):
    message: str | None = Field(default=None, max_length=4000)
    thread_id: str | None = Field(default=None, max_length=128)
    decisions: list[ChatDecision] | None = None
