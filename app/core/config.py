from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    app_name: str = "Smart Transaction System"
    database_url: str ="postgresql://postgres:"
    secret_key: str = "your-256-bit-secret-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # app/core/config.py
    large_tx_threshold: int = 10000
    rapid_window_minutes: int = 10
    rapid_repeat_count: int = 3

settings = Settings()