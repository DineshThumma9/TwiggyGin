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

def _engine_target() -> tuple[str | object, dict]:
    url = make_url(settings.database_url)
    options: dict = {"echo": False, "pool_pre_ping": True}
    if url.get_backend_name() == "postgresql":
        connect_args: dict = {
            "timeout": settings.db_connect_timeout,
            "command_timeout": settings.db_command_timeout,
        }
        sslmode = url.query.get("sslmode")
        if sslmode:
            query = dict(url.query)
            query.pop("sslmode", None)
            url = url.set(query=query)
            connect_args["ssl"] = False if sslmode == "disable" else sslmode
        options.update(
            pool_timeout=settings.db_pool_timeout,
            pool_recycle=settings.db_pool_recycle,
            connect_args=connect_args,
        )
    return url, options


_db_url, _db_options = _engine_target()
engine: AsyncEngine = create_async_engine(_db_url, **_db_options)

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
