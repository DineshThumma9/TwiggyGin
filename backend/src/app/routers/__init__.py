from app.routers.auth import router as auth_router
from app.routers.cart import router as cart_router
from app.routers.catalog import router as catalog_router
from app.routers.chat import router as chat_router
from app.routers.orders import router as orders_router

__all__ = [
    "auth_router",
    "cart_router",
    "catalog_router",
    "chat_router",
    "orders_router",
]
