from fastapi import APIRouter

from app.deps import CurrentUser, DbDep
from app.schemas import ProfileUpdateIn, UserOut
from app.serializers import user_out
from app.services import users as service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserOut], response_model_exclude_none=True)
def list_users(_: CurrentUser, db: DbDep):
    return [user_out(u) for u in service.list_all(db)]


@router.patch("/me", response_model=UserOut, response_model_exclude_none=True)
def update_me(patch: ProfileUpdateIn, user: CurrentUser, db: DbDep):
    updated = service.update_profile(db, user, patch)
    db.commit()
    return user_out(updated)
