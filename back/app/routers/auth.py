from fastapi import APIRouter, Request, Response, status

from app.deps import CurrentUser, DbDep, SettingsDep
from app.schemas import LoginIn, RegisterIn, UserOut
from app.serializers import user_out
from app.services import auth as service

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_cookie(response: Response, settings, token: str) -> None:
    response.set_cookie(
        settings.session_cookie_name,
        token,
        max_age=settings.session_ttl_days * 86400,
        httponly=True,  # invisible pour le JavaScript de la page
        samesite="lax",  # n'est pas envoyé par les requêtes POST venues d'un autre site (CSRF)
        secure=settings.cookie_secure,
        path="/",
    )


@router.post("/register", response_model=UserOut, response_model_exclude_none=True, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, response: Response, db: DbDep, settings: SettingsDep):
    user = service.register(db, data)
    token = service.open_session(db, user, settings.session_ttl_days)
    db.commit()
    _set_cookie(response, settings, token)
    return user_out(user)


@router.post("/login", response_model=UserOut, response_model_exclude_none=True)
def login(data: LoginIn, response: Response, db: DbDep, settings: SettingsDep):
    user = service.authenticate(db, data)
    token = service.open_session(db, user, settings.session_ttl_days)
    db.commit()
    _set_cookie(response, settings, token)
    return user_out(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response, db: DbDep, settings: SettingsDep):
    service.close_session(db, request.cookies.get(settings.session_cookie_name))
    db.commit()
    response.delete_cookie(settings.session_cookie_name, path="/")


@router.get("/me", response_model=UserOut, response_model_exclude_none=True)
def me(user: CurrentUser):
    return user_out(user)
