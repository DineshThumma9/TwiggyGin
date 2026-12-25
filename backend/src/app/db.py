from collections.abc import AsyncGenerator

from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import settings
from app.models import (  # noqa: F401 - register all SQLModel tables with metadata
    CartItem,
    Dish,
    Order,
    OrderConfirmation,
    OrderItem,
    Restaurant,
    User,
)

def _engine_options() -> dict:
    options: dict = {"echo": False, "pool_pre_ping": True}
    if make_url(settings.database_url).get_backend_name() == "postgresql":
        options.update(
            pool_timeout=settings.db_pool_timeout,
            pool_recycle=settings.db_pool_recycle,
            connect_args={
                "timeout": settings.db_connect_timeout,
                "command_timeout": settings.db_command_timeout,
            },
        )
    return options


engine: AsyncEngine = create_async_engine(settings.database_url, **_engine_options())

async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        yield session
