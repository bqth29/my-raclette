"""Moteur et sessions SQLAlchemy.

Le choix de la base ne dépend que de l'URL : `sqlite:///./raclette.db` pour un fichier,
`postgresql+psycopg://…` (ou mysql, etc.) pour un serveur. Aucun autre code n'est à modifier.
"""

from collections.abc import Iterator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


def make_engine(url: str, echo: bool = False) -> Engine:
    kwargs: dict = {}
    is_sqlite = url.startswith("sqlite")
    if is_sqlite:
        # Les routes synchrones de FastAPI s'exécutent dans un pool de threads.
        kwargs["connect_args"] = {"check_same_thread": False}
        if url in ("sqlite://", "sqlite:///:memory:"):
            kwargs["poolclass"] = StaticPool  # une seule connexion partagée : base en mémoire (tests)
    engine = create_engine(url, echo=echo, pool_pre_ping=True, **kwargs)

    if is_sqlite:

        @event.listens_for(engine, "connect")
        def _enable_foreign_keys(dbapi_connection, _record) -> None:  # pragma: no cover - trivial
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")  # désactivé par défaut dans SQLite
            cursor.close()

    return engine


def make_session_factory(engine: Engine) -> sessionmaker[Session]:
    # expire_on_commit=False : les objets restent lisibles après commit (sérialisation de la réponse).
    return sessionmaker(bind=engine, expire_on_commit=False)


def session_scope(factory: sessionmaker[Session]) -> Iterator[Session]:
    """Une session par requête. Les routes valident explicitement (`db.commit()`) ; sinon, rollback."""
    session = factory()
    try:
        yield session
    finally:
        session.close()
