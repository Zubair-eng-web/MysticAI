from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "MysticAI"
    environment: str = "development"
    allowed_origins: str = "http://localhost:3000,http://localhost:3001,http://localhost:3100"
    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    hand_model_path: str = "models/hand_landmarker.task"
    database_url: str = "sqlite:///./mysticai.db"
    secret_key: str = "change-me-in-production-please-use-a-long-random-string"
    access_token_minutes: int = 15
    refresh_token_days: int = 7
    cookie_secure: bool = False
    frontend_url: str = "http://localhost:3100"
    email_backend: str = "console"
    email_from: str = "MysticAI <no-reply@mysticai.local>"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_starttls: bool = True

    @field_validator("database_url")
    @classmethod
    def _fix_database_url(cls, v: str) -> str:
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://"):]
        if v.startswith("postgresql://"):
            v = "postgresql+psycopg://" + v[len("postgresql://"):]
        return v

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


def check_production_settings(s: "Settings") -> None:
    """Refuses to start in production with unsafe settings."""
    if s.environment.lower() != "production":
        return
    problems = []
    if "change-me" in s.secret_key or len(s.secret_key) < 32:
        problems.append("SECRET_KEY must be a long random value (32+ characters)")
    if not s.cookie_secure:
        problems.append("COOKIE_SECURE must be true")
    if problems:
        raise RuntimeError("Unsafe production settings: " + "; ".join(problems))


settings = Settings()
check_production_settings(settings)

