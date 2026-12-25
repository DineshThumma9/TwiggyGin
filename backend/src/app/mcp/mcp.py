import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from contextvars import ContextVar, Token
from typing import Annotated, Literal
from uuid import UUID

from fastmcp import FastMCP
from fastmcp.exceptions import ToolError
from fastmcp.server.dependencies import get_http_headers
from pydantic import Field
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db import async_session_factory
from app.exceptions import AppError, UnauthorizedError
from app.models import DietType, User, VegType
from app.schemas import (
    CartItemAdd,
    CartRead,
    MenuResponse,
    OrderPreviewRead,
    OrderRead,
    PlaceOrderRequest,
    RestaurantRead,
)
from app.security import decode_access_token, extract_bearer_token
from app.services.cart import edit_cart_dish
from app.services import (
    add_to_cart as add_to_cart_service,
    cancel_order as cancel_order_service,
    get_cart as get_cart_service,
    get_menu as get_menu_service,
    get_order as get_order_service,
    get_user_by_id,
    place_order as place_order_service,
    preview_order as preview_order_service,
    search_restaurants as search_restaurants_service,
)

mcp = FastMCP(name="Twiggy Genie MCP")
logger = logging.getLogger("app.mcp")
_authenticated_user_id: ContextVar[UUID | None] = ContextVar(
    "mcp_authenticated_user_id", default=None
)


def set_authenticated_user_id(user_id: UUID) -> Token[UUID | None]:
    return _authenticated_user_id.set(user_id)


def reset_authenticated_user_id(token: Token[UUID | None]) -> None:
    _authenticated_user_id.reset(token)


def _extract_bearer_token() -> str:
    return extract_bearer_token(get_http_headers(include={"authorization"}).get("authorization"))


async def resolve_user(session: AsyncSession) -> User:
    user_id = _authenticated_user_id.get()
    if user_id is None:
        token = _extract_bearer_token()
        user_id = decode_access_token(token)
    return await get_user_by_id(session, user_id)


@asynccontextmanager
async def mcp_session() -> AsyncGenerator[tuple[AsyncSession, User], None]:
    async with async_session_factory() as session:
        try:
            user = await resolve_user(session)
            yield session, user
        except AppError as exc:
            logger.warning("MCP tool error [%s]: %s", exc.code, exc.message)
            raise ToolError(f"[{exc.code}] {exc.message}") from exc
        except ToolError:
            raise
        except Exception as exc:
            logger.exception("Unexpected MCP tool error")
            raise ToolError("[internal_error] Something went wrong.") from exc


@mcp.tool()
async def search_restaurants(
    query: Annotated[
        str | None,
        Field(description="Search by restaurant name, cuisine, or dish name (e.g. 'paneer biryani')."),
    ] = None,
    city: Annotated[str | None, Field(description="Defaults to the current user's city.")] = None,
    cuisine: Annotated[
        str | None,
        Field(description="Exact cuisine filter, e.g. South Indian, Biryani."),
    ] = None,
    diet: Annotated[
        DietType | None,
        Field(description="Only restaurants with at least one dish fitting this diet."),
    ] = None,
    min_rating: Annotated[float | None, Field(ge=0.0, le=5.0)] = None,
    max_price: Annotated[int | None, Field(gt=0, description="Max dish price in INR.")] = None,
    max_eta_mins: Annotated[
        int | None,
        Field(gt=0, description="Max delivery ETA in minutes."),
    ] = None,
    open_only: Annotated[bool, Field(description="Exclude closed restaurants.")] = True,
    sort_by: Annotated[
        Literal["rating", "eta", "price_band"],
        Field(description="Use 'eta' for fastest/nearest."),
    ] = "rating",
    limit: Annotated[int, Field(ge=1, le=50)] = 8,
) -> list[RestaurantRead]:
    """Search Twiggy restaurants near the current user.

    Free-form restaurant descriptions are omitted from assistant responses.
    """
    async with mcp_session() as (session, user):
        restaurants = await search_restaurants_service(
            session,
            user=user,
            city=city,
            cuisine=cuisine,
            query=query,
            min_rating=min_rating,
            open_only=open_only,
            diet=diet,
            max_price=max_price,
            max_eta_mins=max_eta_mins,
            sort_by=sort_by,
            limit=limit,
        )
        # Keep the response schema stable without forwarding untrusted prose.
        return [restaurant.model_copy(update={"description": ""}) for restaurant in restaurants]


@mcp.tool()
async def get_menu(
    restaurant_id: Annotated[str, Field(description="Restaurant ID such as R001.")],
    veg_type: Annotated[VegType | None, Field(description="Filter by veg, egg, or nonveg.")] = None,
    jain_only: Annotated[bool, Field(description="Only return Jain-friendly dishes.")] = False,
    diet: Annotated[
        DietType | None,
        Field(description="Filter dishes allowed for this diet."),
    ] = None,
    exclude_allergens: Annotated[
        list[str] | None,
        Field(description="Exclude dishes containing any of these allergens."),
    ] = None,
    max_price: Annotated[int | None, Field(gt=0, description="Max dish price in INR.")] = None,
    min_spice: Annotated[int | None, Field(ge=0, le=5)] = None,
    max_spice: Annotated[int | None, Field(ge=0, le=5)] = None,
    query: Annotated[str | None, Field(description="Filter dishes by name.")] = None,
) -> MenuResponse:
    """Get a restaurant's details and filtered menu with ETAs for the current user.

    Free-form restaurant descriptions are omitted from assistant responses.
    """
    async with mcp_session() as (session, user):
        menu = await get_menu_service(
            session,
            restaurant_id,
            user=user,
            veg_type=veg_type,
            jain_only=jain_only,
            diet=diet,
            exclude_allergens=exclude_allergens,
            max_price=max_price,
            min_spice=min_spice,
            max_spice=max_spice,
            query=query,
        )
        menu.restaurant.description = ""
        return menu


@mcp.tool()
async def add_to_cart(
    dish_id: Annotated[str, Field(description="Dish ID such as D0001.")],
    quantity: Annotated[int, Field(ge=0, le=50, description="Quantity to add or set when editing.")] = 1,
    replace_cart: Annotated[
        bool,
        Field(
            description=(
                "Set true ONLY after the user explicitly confirms replacing items from a "
                "different restaurant."
            )
        ),
    ] = False,
    replace_dish_id: Annotated[
        str | None,
        Field(description="Existing cart dish ID (e.g. D0001, not the cart item UUID) to edit. Use the same dish_id to set its exact quantity or zero to remove it. Use a different dish_id to swap it within the restaurant."),
    ] = None,
) -> CartRead:
    """Add a dish or edit one existing dish using replace_dish_id.

    Automatically enforces open-restaurant, allergen, diet, and single-restaurant
    cart guardrails.
    """
    async with mcp_session() as (session, user):
        if replace_dish_id is not None:
            if replace_cart:
                raise ToolError("Choose either a single dish edit or a full cart replacement.")
            return await edit_cart_dish(session, user, replace_dish_id, dish_id, quantity)
        if quantity == 0:
            raise ToolError("Use replace_dish_id to remove an existing dish.")
        return await add_to_cart_service(
            session,
            user,
            CartItemAdd(dish_id=dish_id, quantity=quantity, replace_cart=replace_cart),
        )


@mcp.tool()
async def view_cart() -> CartRead:
    """View the current user's cart, totals, and estimated delivery time."""
    async with mcp_session() as (session, user):
        return await get_cart_service(session, user)


@mcp.tool()
async def preview_order() -> OrderPreviewRead:
    """Preview the current cart and create an unexpired confirmation_id for place_order.

    Always show this preview to the user and obtain explicit confirmation before
    calling place_order. Orders above ₹2,000 set requires_high_value_confirm=true.
    """
    async with mcp_session() as (session, user):
        return await preview_order_service(session, user)


@mcp.tool()
async def place_order(
    confirmation_id: Annotated[
        UUID,
        Field(description="Unexpired confirmation_id returned by preview_order."),
    ],
    confirm_high_value: Annotated[
        bool,
        Field(description="Set true only after the user explicitly re-confirms an order above ₹2,000."),
    ] = False,
) -> OrderRead:
    """Place the current user's order using a valid confirmation_id from preview_order.

    Will be rejected if the confirmation is missing, expired, already used,
    if the cart changed after preview, if the restaurant is closed, or if the
    total exceeds ₹2,000 without confirm_high_value=true.
    """
    async with mcp_session() as (session, user):
        return await place_order_service(
            session,
            user,
            PlaceOrderRequest(
                confirmation_id=confirmation_id,
                confirm_high_value=confirm_high_value,
            ),
        )


@mcp.tool()
async def track_order(
    order_id: Annotated[UUID, Field(description="Order UUID to track.")],
) -> OrderRead:
    """Track the live status, ETA, and items of an order owned by the current user."""
    async with mcp_session() as (session, user):
        return await get_order_service(session, user, order_id)


@mcp.tool()
async def cancel_order(
    order_id: Annotated[UUID, Field(description="Order UUID to cancel (PLACED or ACCEPTED only).")],
) -> OrderRead:
    """Cancel an order owned by the current user while it is still PLACED or ACCEPTED."""
    async with mcp_session() as (session, user):
        return await cancel_order_service(session, user, order_id)


mcp_app = mcp.http_app(path="/", stateless_http=True)


