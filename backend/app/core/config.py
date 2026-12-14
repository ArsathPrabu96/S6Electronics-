import secrets
import warnings
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # backend/


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"  # development | production
    app_name: str = "SYN6 Electronics API"

    # PostgreSQL in production, e.g. postgresql+psycopg://user:pass@localhost:5432/syn6
    # Falls back to a local SQLite file only for development when unset.
    database_url: str = f"sqlite:///{(BASE_DIR / 'syn6_dev.db').as_posix()}"

    jwt_secret: str = ""
    jwt_expire_minutes: int = 60 * 24 * 7
    cookie_name: str = "syn6_session"
    cookie_secure: bool = False  # set true behind HTTPS

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    frontend_url: str = "http://localhost:5173"

    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""

    media_dir: Path = BASE_DIR / "media"
    max_image_mb: int = 5
    max_datasheet_mb: int = 15

    # first admin, created by the seed script
    admin_email: str = ""
    admin_password: str = ""

    @field_validator("database_url", mode="before")
    @classmethod
    def _default_db(cls, v):
        return v or f"sqlite:///{(BASE_DIR / 'syn6_dev.db').as_posix()}"

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def razorpay_enabled(self) -> bool:
        return bool(self.razorpay_key_id and self.razorpay_key_secret)

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if not s.jwt_secret:
        if s.is_production:
            raise RuntimeError("JWT_SECRET must be set in production.")
        # Dev only: a per-process secret. Sessions reset when the server restarts.
        s.jwt_secret = secrets.token_urlsafe(48)
        warnings.warn("JWT_SECRET not set; using a temporary development secret.", stacklevel=1)
    if s.is_production and s.database_url.startswith("sqlite"):
        raise RuntimeError("Use PostgreSQL (DATABASE_URL) in production.")
    s.media_dir.mkdir(parents=True, exist_ok=True)
    return s
