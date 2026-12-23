import logging
import time
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.agent import agent_lifespan
from app.config import settings
from app.db import engine, init_db
from app.exceptions import (
    BadRequestError,
    ConflictError,
    GuardrailError,
    NotFoundError,
    UnauthorizedError,
)
from app.logging_config import configure_logging
from app.mcp import mcp_app
from app.routers import auth_router, cart_router, catalog_router, chat_router, orders_router
from app.security import decode_access_token

configure_logging()
logger = logging.getLogger("app.http")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting Twiggy Commerce API + MCP server + Genie agent")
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
        auth_header = request.headers.get("authorization", "").strip()
        scheme, _, token = auth_header.partition(" ")
        if scheme.lower() != "bearer" or not token.strip():
            logger.warning("%s %s unauthorized [missing_mcp_token]", request.method, request.url.path)
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": "Missing bearer token.", "code": "unauthorized"},
            )
        try:
            decode_access_token(token.strip())
        except UnauthorizedError as exc:
            logger.warning("%s %s unauthorized [%s]", request.method, request.url.path, exc.code)
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": exc.message, "code": exc.code},
            )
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


@app.exception_handler(NotFoundError)
async def _handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
    logger.warning("%s %s not_found [%s]: %s", request.method, request.url.path, exc.code, exc.message)
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={"detail": exc.message, "code": exc.code},
    )


@app.exception_handler(ConflictError)
async def _handle_conflict(request: Request, exc: ConflictError) -> JSONResponse:
    logger.warning("%s %s conflict [%s]: %s", request.method, request.url.path, exc.code, exc.message)
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={"detail": exc.message, "code": exc.code},
    )


@app.exception_handler(GuardrailError)
async def _handle_guardrail(request: Request, exc: GuardrailError) -> JSONResponse:
    logger.warning("%s %s guardrail [%s]: %s", request.method, request.url.path, exc.code, exc.message)
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.message, "code": exc.code},
    )


@app.exception_handler(UnauthorizedError)
async def _handle_unauthorized(request: Request, exc: UnauthorizedError) -> JSONResponse:
    logger.warning("%s %s unauthorized [%s]: %s", request.method, request.url.path, exc.code, exc.message)
    return JSONResponse(
        status_code=status.HTTP_401_UNAUTHORIZED,
        content={"detail": exc.message, "code": exc.code},
    )


@app.exception_handler(BadRequestError)
async def _handle_bad_request(request: Request, exc: BadRequestError) -> JSONResponse:
    logger.warning("%s %s bad_request [%s]: %s", request.method, request.url.path, exc.code, exc.message)
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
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
