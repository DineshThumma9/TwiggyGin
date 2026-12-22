from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import settings
from app.db import get_session
from app.deps import get_current_user
from app.models import User
from app.schemas import (
    EvalTokenRequest,
    EvalTokenResponse,
    LoginRequest,
    SignupRequest,
    TokenResponse,
    UpdateProfileRequest,
    UserRead,
)
from app.services import authenticate_user, create_eval_user, signup_user, update_user_profile

router = APIRouter(tags=["auth"])


def _to_user_read(user: User) -> UserRead:
    return UserRead(
        id=user.id,
        email=user.email,
        city=user.city,
        address=user.address,
        lat=user.lat,
        lng=user.lng,
        diet=user.diet,
        allergens=user.allergens,
        default_budget=user.default_budget,
        created_at=user.created_at,
    )


@router.post("/api/auth/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    payload: SignupRequest,
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    user, token = await signup_user(session, payload)
    return TokenResponse(token=token, user=_to_user_read(user))


@router.post("/api/auth/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    user, token = await authenticate_user(session, payload)
    return TokenResponse(token=token, user=_to_user_read(user))


@router.get("/api/auth/me", response_model=UserRead)
async def get_me(user: User = Depends(get_current_user)) -> UserRead:
    return _to_user_read(user)


@router.patch("/api/auth/me", response_model=UserRead)
async def patch_me(
    payload: UpdateProfileRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserRead:
    updated = await update_user_profile(session, user, payload)
    return _to_user_read(updated)


@router.post("/api/eval/token", response_model=EvalTokenResponse, status_code=status.HTTP_201_CREATED)
async def issue_eval_token(
    payload: EvalTokenRequest,
    session: AsyncSession = Depends(get_session),
) -> EvalTokenResponse:
    if not settings.enable_eval_auth:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")
    _, token = await create_eval_user(session, payload)
    return EvalTokenResponse(token=token)
