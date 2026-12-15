from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration lue dans l'environnement (ou dans un fichier `.env`)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Seule cette valeur change entre SQLite (fichier) et une base serveur (PostgreSQL, MySQL…).
    database_url: str = "sqlite:///./raclette.db"
    echo_sql: bool = False

    app_timezone: str = "Europe/Paris"

    session_cookie_name: str = "raclette_session"
    session_ttl_days: int = 30
    cookie_secure: bool = False

    cors_origins: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
