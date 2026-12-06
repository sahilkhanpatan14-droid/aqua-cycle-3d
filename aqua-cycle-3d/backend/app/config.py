"""Application configuration.

Environment variables are read from the process environment or a local ``.env``
file (never committed). Development defaults are deliberately obvious and
insecure so that a missing SECRET_KEY in production is easy to spot.
"""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)


class Settings(BaseSettings):
    app_name: str = "Aqua Cycle 3D API"
    version: str = "1.0.0"
    environment: str = "development"
    api_prefix: str = "/api"

    # SQLite by default; any SQLAlchemy URL works (e.g. postgresql://...).
    database_url: str = f"sqlite:///{(DATA_DIR / 'aqua_cycle.db').as_posix()}"

    # Replace with a long random value in production (see .env.example).
    secret_key: str = "dev-insecure-secret-change-me"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # Comma separated list of allowed browser origins.
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173"
    )

    log_level: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"), env_file_encoding="utf-8", extra="ignore"
    )

    @property
    def cors_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment.lower() in {"production", "prod"}


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
