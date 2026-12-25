from datetime import datetime
from uuid import UUID

from sqlmodel import Field, SQLModel

from app.models.enums import OrderStatus, VegType


class CartItemAdd(SQLModel):
    dish_id: str = Field(max_length=16)
    quantity: int = Field(default=1, ge=1, le=50)
    replace_cart: bool = False


class CartItemUpdate(SQLModel):
    quantity: int = Field(ge=1, le=50)


class CartItemRead(SQLModel):
    id: UUID
    restaurant_id: str
    dish_id: str
    dish_name: str
    veg_type: VegType
    jain_friendly: bool
    spice_level: int
    allergens: list[str]
    unit_price: int
    quantity: int
    line_total: int


class CartRead(SQLModel):
    restaurant_id: str | None = None
    restaurant_name: str | None = None
    items: list[CartItemRead]
    item_count: int
    total_amount: int
    eta_mins: int | None = None


class OrderPreviewRead(SQLModel):
    confirmation_id: UUID
    restaurant_id: str
    restaurant_name: str
    items: list[CartItemRead]
    total_amount: int
    eta_mins: int
    requires_high_value_confirm: bool
    high_value_threshold: int
    expires_at: datetime


class PlaceOrderRequest(SQLModel):
    confirmation_id: UUID
    confirm_high_value: bool = False
    delivery_instructions: str = Field(default="", max_length=500)


class OrderItemRead(SQLModel):
    id: UUID
    dish_id: str
    dish_name: str
    veg_type: VegType
    jain_friendly: bool = False
    spice_level: int
    allergens: list[str]
    unit_price: int
    quantity: int
    line_total: int


class OrderRead(SQLModel):
    id: UUID
    restaurant_id: str
    restaurant_name: str
    restaurant_cuisine: str = ""
    delivery_instructions: str = ""
    status: OrderStatus
    total_amount: int
    eta_mins: int
    cancelled_at: datetime | None = None
    created_at: datetime
    items: list[OrderItemRead]
