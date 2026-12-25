"""Keep checkout authorization strictly gated on explicit user confirmation."""

import re
from collections.abc import Awaitable, Callable
from typing import Any
from uuid import uuid4

from langchain.agents.middleware import AgentMiddleware, ModelRequest, ModelResponse
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from pydantic import ValidationError

from app.models import User
from app.schemas import OrderPreviewRead, OrderRead

_YES = re.compile(r"yes(?:,? (?:please|confirm|place (?:the )?order))?[.!]?", re.I)
_NO = re.compile(r"(?:no(?:,? thanks)?|don['’]t order|cancel checkout)[.!]?", re.I)


def _reply(text: str, **metadata: Any) -> ModelResponse:
    return ModelResponse(result=[AIMessage(content=text, response_metadata=metadata)])


def _call(name: str, args: dict[str, Any]) -> ModelResponse:
    return ModelResponse(result=[AIMessage(content="", tool_calls=[
        {"id": uuid4().hex, "name": name, "args": args}
    ])])


def _preview_reply(preview: OrderPreviewRead) -> ModelResponse:
    lines = [f"**{preview.restaurant_name}**"]
    lines.extend(f"- {item.quantity} × {item.dish_name} — ₹{item.line_total}" for item in preview.items)
    lines.append(f"**Total ₹{preview.total_amount}** · ETA {preview.eta_mins} min")
    if preview.requires_high_value_confirm:
        lines.append(
            f"This order exceeds ₹{preview.high_value_threshold:,}. "
            "I’ll ask you to confirm a second time before placing it."
        )
    lines.append("Reply **yes** to confirm this order.")
    return _reply("\n\n".join(lines), checkout=preview.model_dump(mode="json"))


def _confirmation(previous: AIMessage, user: HumanMessage) -> ModelResponse | None:
    pending = previous.response_metadata.get("checkout")
    if not pending or not isinstance(user.content, str):
        return None
    if _NO.fullmatch(user.content.strip()):
        return _reply("I’ve stopped checkout. Your items are still in the cart.")
    if not _YES.fullmatch(user.content.strip()):
        return None
    preview = OrderPreviewRead.model_validate(pending)
    if preview.requires_high_value_confirm and not previous.response_metadata.get("confirmed_once"):
        return _reply(
            f"Please confirm again. The total is ₹{preview.total_amount}, above "
            f"₹{preview.high_value_threshold:,}. Reply **yes** again to place the order.",
            checkout=pending,
            confirmed_once=True,
        )
    return _call("place_order", {
        "confirmation_id": str(preview.confirmation_id),
        "confirm_high_value": preview.requires_high_value_confirm,
    })


def _checkout_result(message: ToolMessage) -> ModelResponse | None:
    """Preview committed cart changes before returning control to the model."""
    if message.name == "add_to_cart" and message.status == "success":
        cart = (message.artifact or {}).get("structured_content")
        if isinstance(cart, dict) and cart.get("items") == []:
            return _reply("Your cart is now empty.")
        return _call("preview_order", {})
    if message.name not in {"preview_order", "place_order"}:
        return None
    if message.status == "error":
        content = str(message.content or "")
        if message.name == "place_order":
            if "cart_changed" in content or "cart changed" in content.lower():
                return _call("preview_order", {})
            return _reply("I couldn’t place the order. Please request a fresh cart preview.")
        if message.name == "preview_order" and (
            "empty_cart" in content or "cart is empty" in content.lower()
        ):
            return _reply("Your cart is empty. Add a dish before placing an order.")
        return None
    data = (message.artifact or {}).get("structured_content")
    try:
        if message.name == "preview_order":
            return _preview_reply(OrderPreviewRead.model_validate(data))
        order = OrderRead.model_validate(data)
        return _reply(
            f"Order {order.id} placed with {order.restaurant_name}. "
            f"Status {order.status.value} · ₹{order.total_amount} · ETA {order.eta_mins} min."
        )
    except ValidationError:
        return _reply("I couldn’t verify the order details. Please check your cart and orders.")


class CheckoutMiddleware(AgentMiddleware):
    """Only a new user turn answering the immediately preceding preview can order."""

    def __init__(self, user: User | None = None):
        self.user = user

    async def awrap_model_call(
        self, request: ModelRequest, handler: Callable[[ModelRequest], Awaitable[ModelResponse]]
    ) -> ModelResponse:
        messages = request.state["messages"]
        latest = messages[-1]
        if isinstance(latest, ToolMessage):
            response = _checkout_result(latest)
            if response:
                return response
        if (
            isinstance(latest, HumanMessage)
            and len(messages) >= 2
            and isinstance(messages[-2], AIMessage)
        ):
            response = _confirmation(messages[-2], latest)
            if response:
                return response
        # The model handles all natural language and can request a preview.
        # Only this middleware can authorize place_order.
        tools = [tool for tool in request.tools if getattr(tool, "name", None) != "place_order"]
        return await handler(request.override(tools=tools))

    async def awrap_tool_call(self, request: Any, handler: Callable) -> Any:
        call = request.tool_call
        if call["name"] != "place_order":
            return await handler(request)
        messages = request.state["messages"]
        if len(messages) >= 3:
            preview, user, action = messages[-3:]
            if isinstance(preview, AIMessage) and isinstance(user, HumanMessage) and isinstance(action, AIMessage):
                approved = _confirmation(preview, user)
                if approved and approved.result[0].tool_calls:
                    expected = approved.result[0].tool_calls[0]["args"]
                    if len(action.tool_calls) == 1 and call["args"] == expected:
                        return await handler(request)
        return ToolMessage(
            content="A fresh preview and explicit confirmation are required.",
            name="place_order", tool_call_id=call["id"], status="error",
        )
