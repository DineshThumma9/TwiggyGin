import logging
import secrets
from uuid import UUID, uuid4

from sqlalchemy.exc import IntegrityError
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.models import User
from app.schemas import EvalTokenRequest, LoginRequest, SignupRequest, UpdateProfileRequest
from app.security import create_access_token, hash_password, verify_password
from app.services.guardrails import resolve_city_coords

logger = logging.getLogger("app.auth")


async def get_user_by_id(session: AsyncSession, user_id: UUID) -> User:
    user = await session.get(User, user_id)
    if user is None:
        raise NotFoundError("User not found", code="user_not_found")
    return user


async def signup_user(session: AsyncSession, payload: SignupRequest) -> tuple[User, str]:
    existing = await session.exec(select(User).where(User.email == payload.email))
    if existing.first() is not None:
        raise ConflictError("An account with this email already exists.", code="email_exists")

    lat, lng = resolve_city_coords(payload.city, payload.lat, payload.lng)
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        city=payload.city.strip(),
        address=payload.address.strip(),
        lat=lat,
        lng=lng,
        diet=payload.diet,
        allergens=payload.allergens,
        default_budget=payload.default_budget,
        is_eval_user=False,
    )
    session.add(user)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ConflictError("An account with this email already exists.", code="email_exists") from None
    await session.refresh(user)
    logger.info("User signed up: id=%s city=%s diet=%s", user.id, user.city, user.diet.value)
    return user, create_access_token(user.id)


async def authenticate_user(session: AsyncSession, payload: LoginRequest) -> tuple[User, str]:
    result = await session.exec(select(User).where(User.email == payload.email))
    user = result.first()
    if user is None or not verify_password(payload.password, user.password_hash):
        logger.warning("Failed login attempt for email=%s", payload.email)
        raise UnauthorizedError("Invalid email or password.")
    logger.info("User logged in: id=%s", user.id)
    return user, create_access_token(user.id)


async def create_eval_user(session: AsyncSession, payload: EvalTokenRequest) -> tuple[User, str]:
    city = payload.city.strip()
    lat, lng = resolve_city_coords(city)
    user = User(
        email=f"eval-{uuid4()}@twiggy.local",
        password_hash=hash_password(secrets.token_urlsafe(32)),
        city=city,
        address=f"{city} city center",
        lat=lat,
        lng=lng,
        diet=payload.diet,
        allergens=payload.allergens,
        default_budget=payload.budget,
        is_eval_user=True,
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)
    logger.info(
        "Created eval user: id=%s city=%s diet=%s allergens=%s budget=%d",
        user.id,
        user.city,
        user.diet.value,
        user.allergens,
        user.default_budget,
    )
    return user, create_access_token(user.id)



async def update_user_profile(
    session: AsyncSession,
    user: User,
    payload: UpdateProfileRequest,
) -> User:
    if payload.city is not None:
        user.city = payload.city.strip()
        if payload.lat is None or payload.lng is None:
            user.lat, user.lng = resolve_city_coords(user.city)
    if payload.address is not None:
        user.address = payload.address.strip()
    if payload.lat is not None:
        user.lat = payload.lat
    if payload.lng is not None:
        user.lng = payload.lng
    if payload.diet is not None:
        user.diet = payload.diet
    if payload.allergens is not None:
        user.allergens = payload.allergens
    if payload.default_budget is not None:
        user.default_budget = payload.default_budget

    session.add(user)
    await session.commit()
    await session.refresh(user)
    return user
