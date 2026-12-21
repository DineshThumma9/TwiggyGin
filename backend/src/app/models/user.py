from datetime import datetime, timezone
from uuid import UUID, uuid4

from pydantic import field_validator
from sqlalchemy import Column, DateTime, Enum as SAEnum, JSON
from sqlmodel import Field, SQLModel

from app.models.enums import DietType, normalize_allergens


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class UserBase(SQLModel):
    email: str = Field(index=True, max_length=255)
    city: str = Field(max_length=100)
    address: str = Field(default="", max_length=500)
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)
    diet: DietType = Field(
        default=DietType.VEG,
        sa_column=Column(
            SAEnum(
                DietType,
                name="diet_type",
                values_callable=lambda cls: [m.value for m in cls],
            ),
            nullable=False,
        ),
    )
    allergens: list[str] = Field(default_factory=list, sa_column=Column(JSON, nullable=False))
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


class User(UserBase, table=True):
    __tablename__ = "users"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    email: str = Field(index=True, unique=True, max_length=255)
    password_hash: str = Field(max_length=255)
    is_eval_user: bool = Field(default=False)
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
