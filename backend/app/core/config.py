"""Configuration settings for the application."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables (and `.env`)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # LLM Configuration
    OPENAI_API_KEY: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_TEMPERATURE: float = 0.3

    # API Configuration
    API_V1_PREFIX: str = "/api"

    # CORS Configuration
    FRONTEND_URL: str = "http://localhost:3000"

    # Statistical defaults
    DEFAULT_ALPHA: float = 0.05
    DEFAULT_POWER: float = 0.8

    # Sample size thresholds
    MIN_SAMPLE_SIZE_WARNING: int = 100
    MIN_EVENTS_WARNING: int = 10


settings = Settings()
