from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import Column, DateTime, Enum as SAEnum, UniqueConstraint
from sqlmodel import Field, Relationship, SQLModel

from app.models.enums import OrderStatus
from app.models.user import utc_now


class CartItemBase(SQLModel):
    restaurant_id: str = Field(foreign_key="restaurants.id", index=True, max_length=16)
    dish_id: str = Field(foreign_key="dishes.id", index=True, max_length=16)
    quantity: int = Field(default=1, ge=1, le=50)


class CartItem(CartItemBase, table=True):
    __tablename__ = "cart_items"
    __table_args__ = (UniqueConstraint("user_id", "dish_id", name="uq_cart_user_dish"),)

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="users.id", index=True)
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


class OrderConfirmation(SQLModel, table=True):
    __tablename__ = "order_confirmations"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="users.id", index=True)
    restaurant_id: str = Field(foreign_key="restaurants.id", max_length=16)
    cart_hash: str = Field(max_length=64)
    total_amount: int = Field(ge=0)
    requires_high_value_confirm: bool = Field(default=False)
    expires_at: datetime = Field(sa_column=Column(DateTime(timezone=True), nullable=False))
    used_at: datetime | None = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True),
    )
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


class Order(SQLModel, table=True):
    __tablename__ = "orders"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="users.id", index=True)
    restaurant_id: str = Field(foreign_key="restaurants.id", index=True, max_length=16)
    status: OrderStatus = Field(
        default=OrderStatus.PLACED,
        sa_column=Column(
            SAEnum(
                OrderStatus,
                name="order_status",
                values_callable=lambda cls: [m.value for m in cls],
            ),
            nullable=False,
            index=True,
        ),
    )
    total_amount: int = Field(ge=0)
    eta_mins: int = Field(gt=0)
    cancelled_at: datetime | None = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True),
    )
    created_at: datetime = Field(
        default_factory=utc_now,
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )

    items: list["OrderItem"] = Relationship(back_populates="order")
    delivery_note: "OrderDeliveryNote" = Relationship(
        sa_relationship_kwargs={"uselist": False, "lazy": "joined"}
    )


class OrderDeliveryNote(SQLModel, table=True):
    __tablename__ = "order_delivery_notes"

    order_id: UUID = Field(foreign_key="orders.id", primary_key=True)
    instructions: str = Field(max_length=500)


class OrderItem(SQLModel, table=True):
    __tablename__ = "order_items"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    order_id: UUID = Field(foreign_key="orders.id", index=True)
    dish_id: str = Field(foreign_key="dishes.id", max_length=16)
    dish_name: str = Field(max_length=200)
    unit_price: int = Field(gt=0)
    quantity: int = Field(ge=1, le=50)

    order: Order = Relationship(back_populates="items")
