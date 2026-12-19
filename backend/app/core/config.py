"""Application settings, read from environment variables (or a .env file).

Every setting has a safe default so the API runs out of the box for local
development. Secrets (Groq key, admin token) are optional: without them the
assistant uses its offline fallback and the admin API stays switched off.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Company Website API"
    app_env: str = "development"  # development | production | test
    version: str = "1.0.0"

    # Storage. SQLite is enough to start; switch to Postgres by changing the URL.
    database_url: str = f"sqlite:///{BACKEND_DIR / 'data' / 'app.db'}"

    # Comma-separated list of allowed browser origins for CORS.
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Shared content file that the frontend also renders.
    content_path: Path = REPO_DIR / "content" / "company.json"

    # AI assistant (Groq, OpenAI-compatible API). Leave the key empty to use the offline fallback.
    groq_api_key: SecretStr | None = None
    groq_model: str = "llama-3.3-70b-versatile"
    groq_base_url: str = "https://api.groq.com/openai/v1"
    llm_timeout_seconds: float = 20.0
    llm_max_tokens: int = 400
    llm_temperature: float = 0.3

    # Admin API. Leave empty to disable it entirely.
    admin_token: SecretStr | None = None

    # Rate limits, written as "<requests>/<seconds>".
    rate_limit_enquiries: str = "5/600"
    rate_limit_chat: str = "20/60"

    # Read the client IP from X-Forwarded-For. Only enable behind a trusted proxy.
    trust_proxy_headers: bool = False

    # Optional webhook (Slack, Discord, Make, Zapier...) called for every new enquiry.
    notify_webhook_url: str | None = None

    # Salt for hashing visitor IPs before they are stored (privacy).
    ip_hash_salt: SecretStr = SecretStr("change-me")

    @field_validator("groq_api_key", "admin_token", mode="before")
    @classmethod
    def _empty_to_none(cls, v: object) -> object:
        return None if v in ("", None) else v

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def assistant_mode(self) -> str:
        return "ai" if self.groq_api_key else "fallback"

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
