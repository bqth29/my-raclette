from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.db import make_engine, make_session_factory
from app.errors import register_error_handlers
from app.realtime import EventBroker, install_change_tracking
from app.routers import auth, events, friends, notifications, raclettes, users


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(title="Ça fond ! – API", version="0.1.0")

    engine = make_engine(settings.database_url, echo=settings.echo_sql)
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = make_session_factory(engine)
    app.state.broker = EventBroker()
    install_change_tracking(app.state.session_factory, app.state.broker)

    if settings.cors_origin_list:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origin_list,
            allow_credentials=True,  # cookie de session
            allow_methods=["*"],
            allow_headers=["Content-Type", "X-Client-Id"],
        )

    @app.middleware("http")
    async def no_store(request: Request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"  # données privées : jamais de cache partagé
        return response

    register_error_handlers(app)
    for router in (auth.router, users.router, friends.router, notifications.router, raclettes.router, events.router):
        app.include_router(router, prefix="/api")

    @app.get("/api/health", tags=["meta"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
