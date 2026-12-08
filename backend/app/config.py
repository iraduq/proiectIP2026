from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_SECRET_KEY = "dev_secret_key_research_resource_manager_2026_super_secure"


class Settings(BaseSettings):
    database_url: str = Field(default="postgresql+asyncpg://postgres:postgres@localhost:2023/research_resource_manager")
    secret_key: str = Field(default=DEFAULT_SECRET_KEY)
    algorithm: str = Field(default="HS256")
    access_token_expire_minutes: int = Field(default=60)
    environment: str = Field(default="development")
    seed_demo_data: bool = Field(default=True)
    initial_admin_email: str = Field(default="admin@univ.ro")
    initial_admin_password: str = Field(default="")
    initial_admin_name: str = Field(default="Administrator Sistem")
    cors_origins: list[str] = Field(default=["http://localhost:5173", "http://localhost:3000"])

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @model_validator(mode="after")
    def _reject_default_secret_in_production(self) -> "Settings":
        if self.environment.lower() == "production" and (
            self.secret_key == DEFAULT_SECRET_KEY or len(self.secret_key) < 32
        ):
            raise ValueError("SECRET_KEY trebuie setat la o valoare proprie (min. 32 caractere) în producție.")
        return self


settings = Settings()
