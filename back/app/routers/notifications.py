from fastapi import APIRouter

from app.deps import CurrentUser, DbDep
from app.schemas import NotificationOut
from app.services import notifications as service

router = APIRouter(prefix="/notifications", tags=["notifications"])
OUT = dict(response_model=list[NotificationOut], response_model_exclude_none=True)


@router.get("", **OUT)
def list_notifications(user: CurrentUser, db: DbDep):
    return service.list_for_user(db, user)


# Déclarée avant « /{id}/read » : « read-all » ne doit pas être pris pour un identifiant.
@router.post("/read-all", **OUT)
def mark_all_read(user: CurrentUser, db: DbDep):
    result = service.mark_all_read(db, user)
    db.commit()
    return result


@router.post("/{notification_id}/read", **OUT)
def mark_read(notification_id: str, user: CurrentUser, db: DbDep):
    result = service.mark_read(db, user, notification_id)
    db.commit()
    return result
