import os
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_DIR = BACKEND_ROOT / "data" / "twiggy_genie_v1"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str
    data_dir: Path = DEFAULT_DATA_DIR
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 24
    confirmation_ttl_minutes: int = 5
    high_value_threshold: int = 2000
    enable_eval_auth: bool = False
    log_level: str = "INFO"
    log_file: Path = BACKEND_ROOT / "logs" / "twiggy.log"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # LLM / Genie agent settings
    # Override MCP_URL when deploying the API on a host or port other than localhost:8000.
    mcp_url: str = "http://localhost:8000/mcp/"
    llm_provider: str = "openrouter"
    llm_model: str = ""
    summary_provider: str | None = None
    summary_model: str | None = None
    classifier_provider: str | None = None
    classifier_model: str | None = None
    llm_max_tokens: int = 2048
    llm_timeout: float = 60.0
    model_max_retries: int = 3
    tool_max_retries: int = 3
    tool_timeout: float = 30.0
    tool_init_timeout: float = 10.0
    # Postgres connection/query bounding (applied for PostgreSQL URLs only).
    db_pool_timeout: float = 10.0
    db_pool_recycle: int = 300
    db_connect_timeout: float = 10.0
    db_command_timeout: float = 30.0
    # Optional pricing config for eval cost reporting (USD per 1M tokens).
    llm_input_cost_per_million: float = 0.0
    llm_output_cost_per_million: float = 0.0

    # Prompt-injection detector: "onnx" (local model) or "lakera" (Lakera Guard API).
    injection_detector: str = "onnx"
    lakera_api_key: str | None = None
    lakera_project_id: str | None = None
    lakera_timeout: float = 10.0

    nvidia_api_key: str | None = None
    nvidia_model: str = ""
    sarvam_api_key: str | None = None
    sarvam_model: str = "sarvam-105b"
    groq_api_key: str | None = None
    groq_model: str = ""
    ollama_api_key: str | None = None
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1"
    mistral_api_key: str | None = None
    mistral_model: str = ""
    gemini_api_key: str | None = None
    gemini_model: str = ""
    openrouter_api_key: str | None = None
    openrouter_model: str = ""
    huggingface_api_key: str | None = None
    huggingface_model: str = ""
    cerebras_api_key: str | None = None
    cerebras_model: str = ""
    cloudflare_api_key: str | None = None
    cloudflare_account_id: str | None = None
    cloudflare_model: str = ""

    # LangSmith observability (read from os.environ by LangChain/LangSmith)
    langsmith_api_key: str | None = None
    langchain_api_key: str | None = None
    langsmith_tracing: str | None = None
    langchain_tracing_v2: str | None = None
    langsmith_project: str | None = None
    langchain_project: str | None = None
    langsmith_endpoint: str | None = None
    langchain_endpoint: str | None = None

    @field_validator("database_url")
    @classmethod
    def use_asyncpg(cls, url: str) -> str:
        scheme, separator, address = url.partition("://")
        if separator and scheme in {"postgresql", "postgres"}:
            return f"postgresql+asyncpg://{address}"
        return url


settings = Settings()


def _export_langsmith_env() -> None:
    """Export LangSmith vars from .env into os.environ for LangChain/LangGraph."""
    env_map = {
        "LANGSMITH_API_KEY": settings.langsmith_api_key or settings.langchain_api_key,
        "LANGCHAIN_API_KEY": settings.langchain_api_key or settings.langsmith_api_key,
        "LANGSMITH_TRACING": settings.langsmith_tracing or settings.langchain_tracing_v2,
        "LANGCHAIN_TRACING_V2": settings.langchain_tracing_v2 or settings.langsmith_tracing,
        "LANGSMITH_PROJECT": settings.langsmith_project or settings.langchain_project,
        "LANGCHAIN_PROJECT": settings.langchain_project or settings.langsmith_project,
        "LANGSMITH_ENDPOINT": settings.langsmith_endpoint or settings.langchain_endpoint,
        "LANGCHAIN_ENDPOINT": settings.langchain_endpoint or settings.langsmith_endpoint,
    }
    for key, value in env_map.items():
        if value:
            os.environ.setdefault(key, value.strip())


_export_langsmith_env()
