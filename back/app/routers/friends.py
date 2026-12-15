from fastapi import APIRouter

from app.deps import CurrentUser, DbDep
from app.schemas import FriendRequestIn, FriendRequestOut
from app.services import friends as service

router = APIRouter(prefix="/friends", tags=["friends"])
OUT = dict(response_model=list[FriendRequestOut])


@router.get("", **OUT)
def list_friends(user: CurrentUser, db: DbDep):
    return service.list_for_user(db, user)


@router.post("/requests", **OUT)
def send_request(data: FriendRequestIn, user: CurrentUser, db: DbDep):
    result = service.send(db, user, data.to_id)
    db.commit()
    return result


@router.post("/requests/{from_id}/accept", **OUT)
def accept_request(from_id: str, user: CurrentUser, db: DbDep):
    result = service.accept(db, user, from_id)
    db.commit()
    return result


@router.post("/requests/{from_id}/decline", **OUT)
def decline_request(from_id: str, user: CurrentUser, db: DbDep):
    result = service.decline(db, user, from_id)
    db.commit()
    return result
