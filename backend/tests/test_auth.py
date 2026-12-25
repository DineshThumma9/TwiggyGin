from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlmodel import select

from app.config import settings
from app.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.models import User
from app.routers.auth import get_me, issue_eval_token, patch_me
from app.schemas import EvalTokenRequest, LoginRequest, SignupRequest, UpdateProfileRequest
from app.security import create_access_token, decode_access_token
from app.services.auth import (
    authenticate_user,
    create_eval_user,
    get_user_by_id,
    signup_user,
    update_user_profile,
)
from tests.factories import make_user, persist


async def test_signup_creates_hashed_user_and_valid_token(session):
    payload = SignupRequest(
        email="  New.User@Example.com ",
        password="supersecret",
        city="Mumbai",
        diet="jain",
        allergens=["Peanuts"],
        default_budget=750,
    )
    user, token = await signup_user(session, payload)

    assert user.email == "new.user@example.com"
    assert user.city == "Mumbai"
    assert user.lat == 19.0760
    assert user.lng == 72.8777
    assert user.diet.value == "jain"
    assert user.allergens == ["peanut"]
    assert user.default_budget == 750
    assert user.password_hash != "supersecret"
    assert decode_access_token(token) == user.id


async def test_signup_rejects_duplicate_email(session):
    await persist(session, make_user(email="taken@example.com"))

    with pytest.raises(ConflictError) as exc:
        await signup_user(
            session,
            SignupRequest(email="taken@example.com", password="supersecret", city="Bengaluru"),
        )
    assert exc.value.code == "email_exists"


async def test_signup_handles_unique_constraint_race(session, monkeypatch):
    await persist(session, make_user(email="race@example.com"))
    original_exec = session.exec

    async def fake_exec(*args, **kwargs):
        return SimpleNamespace(first=lambda: None)

    monkeypatch.setattr(session, "exec", fake_exec)
    with pytest.raises(ConflictError) as exc:
        await signup_user(
            session,
            SignupRequest(email="race@example.com", password="supersecret", city="Bengaluru"),
        )
    assert exc.value.code == "email_exists"

    monkeypatch.setattr(session, "exec", original_exec)
    users = (await session.exec(select(User).where(User.email == "race@example.com"))).all()
    assert len(users) == 1


async def test_login_returns_token_for_valid_credentials_and_rejects_bad_ones(session):
    user = await persist(
        session,
        make_user(email="login@example.com", password="correct-password"),
    )

    logged_in, token = await authenticate_user(
        session, LoginRequest(email="  LOGIN@example.com ", password="correct-password")
    )
    assert logged_in.id == user.id
    assert decode_access_token(token) == user.id

    with pytest.raises(UnauthorizedError):
        await authenticate_user(
            session, LoginRequest(email="login@example.com", password="wrong-password")
        )
    with pytest.raises(UnauthorizedError):
        await authenticate_user(
            session, LoginRequest(email="missing@example.com", password="correct-password")
        )


def test_jwt_round_trip_and_invalid_tokens():
    user_id = uuid4()
    token = create_access_token(user_id)
    assert decode_access_token(token) == user_id

    expired = jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(timezone.utc) - timedelta(seconds=5),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    for bad_token in ("not-a-jwt", expired):
        with pytest.raises(UnauthorizedError):
            decode_access_token(bad_token)


async def test_get_user_by_id_handles_missing_user(session):
    user = await persist(session, make_user())
    assert (await get_user_by_id(session, user.id)).id == user.id

    with pytest.raises(NotFoundError) as exc:
        await get_user_by_id(session, uuid4())
    assert exc.value.code == "user_not_found"


async def test_eval_token_is_disabled_by_default(monkeypatch, session):
    monkeypatch.setattr(settings, "enable_eval_auth", False)
    with pytest.raises(HTTPException) as exc:
        await issue_eval_token(EvalTokenRequest(city="Bengaluru"), session)
    assert exc.value.status_code == 404


async def test_create_eval_user_builds_profile_and_token(session):
    user, token = await create_eval_user(
        session,
        EvalTokenRequest(city="Pune", diet="eggetarian", allergens=["dairy"], budget=400),
    )
    assert user.is_eval_user is True
    assert user.email.endswith("@twiggy.local")
    assert user.city == "Pune"
    assert user.diet.value == "eggetarian"
    assert user.allergens == ["dairy"]
    assert user.default_budget == 400
    assert decode_access_token(token) == user.id


def test_signup_and_profile_update_reject_blank_city():
    for blank in ("", "   "):
        with pytest.raises(ValidationError):
            SignupRequest(email="city@example.com", password="supersecret", city=blank)
        with pytest.raises(ValidationError):
            UpdateProfileRequest(city=blank)

    signup = SignupRequest(email="city@example.com", password="supersecret", city="  Pune  ")
    assert signup.city == "Pune"
    update = UpdateProfileRequest(city="  Mumbai  ")
    assert update.city == "Mumbai"


async def test_get_and_patch_me_updates_profile_fields(session):
    user = await persist(
        session,
        make_user(city="Bengaluru", diet="veg", allergens=[], default_budget=500),
    )

    me = await get_me(user)
    assert me.id == user.id
    assert me.city == "Bengaluru"

    updated = await patch_me(
        UpdateProfileRequest(
            city="Mumbai",
            address="  Bandra West  ",
            diet="jain",
            allergens=["Dairy"],
            default_budget=850,
        ),
        user=user,
        session=session,
    )
    assert updated.city == "Mumbai"
    assert updated.address == "Bandra West"
    assert updated.lat == 19.0760
    assert updated.lng == 72.8777
    assert updated.diet.value == "jain"
    assert updated.allergens == ["dairy"]
    assert updated.default_budget == 850

    # Partial update preserves existing fields.
    partial = await update_user_profile(session, user, UpdateProfileRequest(default_budget=600))
    assert partial.city == "Mumbai"
    assert partial.default_budget == 600
