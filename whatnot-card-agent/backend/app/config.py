from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    pricing_provider: str = "mock"

    tcgplayer_api_key: str = ""
    tcgplayer_api_secret: str = ""

    ebay_app_id: str = ""

    pricecharting_api_key: str = ""

    default_margin_pct: float = 30.0

    host: str = "127.0.0.1"
    port: int = 8787


settings = Settings()
