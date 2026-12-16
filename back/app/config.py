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

    # Connexion avec Google (identifiant public). Vide = désactivée.
    google_client_id: str = ""

    # Temps réel (SSE). Un commentaire de maintien est envoyé toutes les `sse_heartbeat_seconds` (évite les
    # coupures par les proxys) ; le flux est refermé après `sse_max_lifetime_seconds` : le navigateur se
    # reconnecte alors tout seul, ce qui revalide la session (une déconnexion ne laisse pas de flux ouvert).
    sse_heartbeat_seconds: float = 15
    sse_max_lifetime_seconds: float = 600

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
