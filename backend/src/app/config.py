from pathlib import Path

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
    llm_provider: str = "groq"
    llm_model: str = ""
    summary_model: str | None = None
    llm_max_tokens: int = 2048
    llm_timeout: float = 60.0

    nvidia_api_key: str | None = None
    nvidia_model: str = ""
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


settings = Settings()
