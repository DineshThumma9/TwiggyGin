from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db import get_session
from app.deps import get_current_user
from app.models import User
from app.schemas import CartItemAdd, CartItemUpdate, CartRead
from app.services import add_to_cart, clear_cart, get_cart, remove_cart_item, update_cart_item

router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("", response_model=CartRead)
async def read_cart(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CartRead:
    return await get_cart(session, user)


@router.post("/items", response_model=CartRead, status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    payload: CartItemAdd,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CartRead:
    return await add_to_cart(session, user, payload)


@router.patch("/items/{item_id}", response_model=CartRead)
async def patch_cart_item(
    item_id: UUID,
    payload: CartItemUpdate,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CartRead:
    return await update_cart_item(session, user, item_id, payload)


@router.delete("/items/{item_id}", response_model=CartRead)
async def delete_cart_item(
    item_id: UUID,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CartRead:
    return await remove_cart_item(session, user, item_id)


@router.delete("", response_model=CartRead)
async def empty_cart(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> CartRead:
    return await clear_cart(session, user)
