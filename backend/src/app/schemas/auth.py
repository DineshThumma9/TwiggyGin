from datetime import datetime
from uuid import UUID

from pydantic import field_validator
from sqlmodel import Field, SQLModel

from app.models.enums import DietType, normalize_allergens


class SignupRequest(SQLModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    city: str = Field(max_length=100)
    address: str = Field(default="", max_length=500)
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    diet: DietType = Field(default=DietType.VEG)
    allergens: list[str] = Field(default_factory=list)
    default_budget: int = Field(default=500, gt=0)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@", 1)[-1]:
            raise ValueError("Invalid email address")
        return cleaned

    @field_validator("allergens", mode="before")
    @classmethod
    def clean_allergens(cls, value: list[str] | None) -> list[str]:
        return normalize_allergens(value)


class LoginRequest(SQLModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class EvalTokenRequest(SQLModel):
    diet: DietType = Field(default=DietType.VEG)
    allergens: list[str] = Field(default_factory=list)
    city: str = Field(max_length=100)
    budget: int = Field(default=500, gt=0)

    @field_validator("allergens", mode="before")
    @classmethod
    def clean_allergens(cls, value: list[str] | None) -> list[str]:
        return normalize_allergens(value)


class UpdateProfileRequest(SQLModel):
    city: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=500)
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    diet: DietType | None = None
    allergens: list[str] | None = None
    default_budget: int | None = Field(default=None, gt=0)

    @field_validator("allergens", mode="before")
    @classmethod
    def clean_allergens(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return normalize_allergens(value)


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
