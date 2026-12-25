from datetime import datetime
from uuid import UUID

from pydantic import field_validator
from sqlmodel import Field, SQLModel

from app.models.enums import CleanAllergens, DietType, NormalizedEmail, OptionalCleanAllergens


class SignupRequest(SQLModel):
    email: NormalizedEmail = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    city: str = Field(min_length=1, max_length=100)
    address: str = Field(default="", max_length=500)
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    diet: DietType = Field(default=DietType.VEG)
    allergens: CleanAllergens = Field(default_factory=list)
    default_budget: int = Field(default=500, gt=0)

    @field_validator("city")
    @classmethod
    def validate_city(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("City must not be blank.")
        return cleaned


class LoginRequest(SQLModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class EvalTokenRequest(SQLModel):
    diet: DietType = Field(default=DietType.VEG)
    allergens: CleanAllergens = Field(default_factory=list)
    city: str = Field(max_length=100)
    budget: int = Field(default=500, gt=0)


class UpdateProfileRequest(SQLModel):
    city: str | None = Field(default=None, min_length=1, max_length=100)
    address: str | None = Field(default=None, max_length=500)
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    diet: DietType | None = None
    allergens: OptionalCleanAllergens = None
    default_budget: int | None = Field(default=None, gt=0)

    @field_validator("city")
    @classmethod
    def validate_city(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("City must not be blank.")
        return cleaned


class UserRead(SQLModel):
    id: UUID
    email: str
    city: str
    address: str
    lat: float
    lng: float
    diet: DietType
    allergens: list[str]
    default_budget: int
    created_at: datetime


class TokenResponse(SQLModel):
    token: str
    user: UserRead


class EvalTokenResponse(SQLModel):
    token: str
