from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db import get_session
from app.deps import get_current_user
from app.models import User
from app.schemas import OrderPreviewRead, OrderRead, PlaceOrderRequest
from app.services import cancel_order, get_order, list_orders, place_order, preview_order

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("/preview", response_model=OrderPreviewRead)
async def create_order_preview(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderPreviewRead:
    return await preview_order(session, user)


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: PlaceOrderRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderRead:
    return await place_order(session, user, payload)


@router.get("", response_model=list[OrderRead])
async def read_orders(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> list[OrderRead]:
    return await list_orders(session, user)


@router.get("/{order_id}", response_model=OrderRead)
async def read_order(
    order_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderRead:
    return await get_order(session, user, order_id)


@router.post("/{order_id}/cancel", response_model=OrderRead)
async def cancel_user_order(
    order_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderRead:
    return await cancel_order(session, user, order_id)
