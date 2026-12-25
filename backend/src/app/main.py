import asyncio
import logging
import time
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.agent import agent_lifespan, get_injection_detector
from app.config import settings
from app.db import engine, init_db
from app.exceptions import (
    AppError,
    BadRequestError,
    ConflictError,
    GuardrailError,
    NotFoundError,
    UnauthorizedError,
)
from app.logging_config import configure_logging
from app.mcp import mcp_app
from app.routers import auth_router, cart_router, catalog_router, chat_router, orders_router
from app.security import decode_access_token, extract_bearer_token

configure_logging()
logger = logging.getLogger("app.http")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting Twiggy Commerce API + MCP server + Genie agent")
    try:
        await asyncio.to_thread(get_injection_detector)
        logger.info("Prompt-injection detector ready")
    except Exception:
        logger.warning(
            "Prompt-injection detector unavailable at startup; continuing fail-open",
            exc_info=True,
        )
    await init_db()
    async with mcp_app.lifespan(app), agent_lifespan() as (checkpointer,store):
        app.state.checkpointer = checkpointer
        app.state.store = store
        try:
            yield
        finally:
            app.state.store = None 
            app.state.checkpointer = None
            logger.info("Shutting down Twiggy Commerce API + MCP server + Genie agent")
            await engine.dispose()


app = FastAPI(title="Twiggy Commerce API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def protect_mcp_endpoint(request: Request, call_next):
    if request.url.path == "/mcp" or request.url.path.startswith("/mcp/"):
        try:
            token = extract_bearer_token(request.headers.get("authorization"))
            user_id = decode_access_token(token)
        except UnauthorizedError as exc:
            logger.warning("%s %s unauthorized [%s]", request.method, request.url.path, exc.code)
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": exc.message, "code": exc.code},
            )
        from app.mcp.mcp import reset_authenticated_user_id, set_authenticated_user_id

        # Starlette mounts match /mcp/ by default. Route /mcp internally so
        # clients can send MCP requests without following a redirect.
        if request.url.path == "/mcp":
            request.scope["path"] = "/mcp/"

        ctx_token = set_authenticated_user_id(user_id)
        try:
            return await call_next(request)
        finally:
            reset_authenticated_user_id(ctx_token)
    return await call_next(request)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        elapsed_ms = (time.perf_counter() - start) * 1000
        logger.exception("%s %s -> 500 (%.1fms)", request.method, request.url.path, elapsed_ms)
        raise
    elapsed_ms = (time.perf_counter() - start) * 1000
    logger.info(
        "%s %s -> %d (%.1fms)",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response


_APP_ERROR_STATUS: dict[type[AppError], int] = {
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    GuardrailError: status.HTTP_422_UNPROCESSABLE_ENTITY,
    UnauthorizedError: status.HTTP_401_UNAUTHORIZED,
    BadRequestError: status.HTTP_400_BAD_REQUEST,
}


@app.exception_handler(AppError)
async def _handle_app_error(request: Request, exc: AppError) -> JSONResponse:
    status_code = _APP_ERROR_STATUS.get(type(exc), status.HTTP_400_BAD_REQUEST)
    logger.warning("%s %s %s [%s]: %s", request.method, request.url.path, status_code, exc.code, exc.message)
    return JSONResponse(
        status_code=status_code,
        content={"detail": exc.message, "code": exc.code},
    )


@app.get("/health", tags=["system"])
async def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth_router)
app.include_router(catalog_router)
app.include_router(cart_router)
app.include_router(orders_router)
app.include_router(chat_router)
app.mount("/mcp", mcp_app)
