from fastapi import APIRouter, Response, status

from app.deps import CurrentUser, DbDep
from app.schemas import (
    CheeseIn,
    CheesemongerIn,
    CheesemongerOut,
    CheeseOut,
    ConsumptionIO,
    InviteesIn,
    JoinIn,
    NewRacletteIn,
    ProvisionsIO,
    RacletteOut,
    RacletteUpdateIn,
    RespondIn,
    ReviewIn,
)
from app.serializers import consumption_out, provisions_out, raclette_out
from app.services import raclettes as service

router = APIRouter(prefix="/raclettes", tags=["raclettes"])
RACLETTE = dict(response_model=RacletteOut, response_model_exclude_none=True)


@router.get("", response_model=list[RacletteOut], response_model_exclude_none=True)
def list_raclettes(user: CurrentUser, db: DbDep):
    return [raclette_out(r, user) for r in service.list_for_user(db, user)]


@router.post("", status_code=status.HTTP_201_CREATED, **RACLETTE)
def create_raclette(data: NewRacletteIn, user: CurrentUser, db: DbDep):
    raclette = service.create(db, user, data)
    db.commit()
    return raclette_out(raclette, user)


# Avant « /{id} » pour ne pas être confondu avec un identifiant.
@router.post("/join", **RACLETTE)
def join_via_link(data: JoinIn, user: CurrentUser, db: DbDep):
    raclette = service.join_via_link(db, user, data.token)
    db.commit()
    return raclette_out(raclette, user)


@router.get("/{raclette_id}", **RACLETTE)
def get_raclette(raclette_id: str, user: CurrentUser, db: DbDep):
    return raclette_out(service.get_for_user(db, user, raclette_id), user)


@router.patch("/{raclette_id}", **RACLETTE)
def update_raclette(raclette_id: str, patch: RacletteUpdateIn, user: CurrentUser, db: DbDep):
    raclette = service.update(db, user, raclette_id, patch)
    db.commit()
    return raclette_out(raclette, user)


@router.delete("/{raclette_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_raclette(raclette_id: str, user: CurrentUser, db: DbDep):
    service.remove(db, user, raclette_id)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{raclette_id}/invitees", **RACLETTE)
def set_invitees(raclette_id: str, data: InviteesIn, user: CurrentUser, db: DbDep):
    raclette = service.set_invitees(db, user, raclette_id, data.user_ids)
    db.commit()
    return raclette_out(raclette, user)


@router.post("/{raclette_id}/invitation/respond", **RACLETTE)
def respond_to_invitation(raclette_id: str, data: RespondIn, user: CurrentUser, db: DbDep):
    raclette = service.respond_to_invitation(db, user, raclette_id, data.accept)
    db.commit()
    return raclette_out(raclette, user)


@router.post("/{raclette_id}/join-requests/{user_id}/review", **RACLETTE)
def review_join_request(raclette_id: str, user_id: str, data: ReviewIn, user: CurrentUser, db: DbDep):
    raclette = service.review_join_request(db, user, raclette_id, user_id, data.approve)
    db.commit()
    return raclette_out(raclette, user)


@router.post("/{raclette_id}/cheeses", response_model=list[CheeseOut])
def add_cheese(raclette_id: str, data: CheeseIn, user: CurrentUser, db: DbDep):
    cheeses = service.add_cheese(db, user, raclette_id, data.label)
    db.commit()
    return cheeses


@router.put("/{raclette_id}/cheesemonger", response_model=CheesemongerOut, response_model_exclude_none=True)
def set_cheesemonger(raclette_id: str, data: CheesemongerIn, user: CurrentUser, db: DbDep):
    name = service.set_cheesemonger(db, user, raclette_id, data.name)
    db.commit()
    return CheesemongerOut(cheesemonger=name)


@router.put("/{raclette_id}/consumption", response_model=ConsumptionIO)
def set_consumption(raclette_id: str, data: ConsumptionIO, user: CurrentUser, db: DbDep):
    consumption = service.set_consumption(db, user, raclette_id, data)
    db.commit()
    return consumption_out(consumption)


@router.put("/{raclette_id}/provisions", response_model=dict[str, ProvisionsIO])
def set_provisions(raclette_id: str, data: ProvisionsIO, user: CurrentUser, db: DbDep):
    provisions = service.set_provisions(db, user, raclette_id, data)
    db.commit()
    return {user_id: provisions_out(p) for user_id, p in provisions.items()}
