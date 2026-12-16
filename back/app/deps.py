from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.config import Settings
from app.db import session_scope
from app.errors import Unauthorized
from app.models import User
from app.realtime.tracking import ORIGIN_KEY
from app.services import auth as auth_service


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_db(request: Request) -> Iterator[Session]:
    for session in session_scope(request.app.state.session_factory):
        # Onglet à l'origine de la requête : il ne reçoit pas l'écho de ses propres changements.
        session.info[ORIGIN_KEY] = request.headers.get("x-client-id")
        yield session


DbDep = Annotated[Session, Depends(get_db)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def current_user(request: Request, db: DbDep, settings: SettingsDep) -> User:
    """L'utilisateur connecté, déduit du cookie de session — jamais d'un paramètre fourni par le client."""
    user = auth_service.user_for_token(db, request.cookies.get(settings.session_cookie_name))
    if user is None:
        raise Unauthorized("Authentification requise.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]
