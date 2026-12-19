from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "MysticAI"
    environment: str = "development"
    allowed_origins: str = "http://localhost:3000"
    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    database_url: str = ""
    secret_key: str = "change-me"

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
