from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.clock import today
from app.domain import FriendRequestStatus
from app.errors import Invalid, NotFound
from app.models import FriendRequest, User


def _pair_key(a: str, b: str) -> str:
    return "|".join(sorted((a, b)))


def list_for_user(db: Session, user: User) -> list[FriendRequest]:
    """Amitiés et demandes en attente qui concernent l'utilisateur."""
    return list(
        db.scalars(
            select(FriendRequest)
            .where(or_(FriendRequest.from_id == user.id, FriendRequest.to_id == user.id))
            .order_by(FriendRequest.created_at, FriendRequest.id)
        )
    )


def friend_ids(db: Session, user_id: str) -> set[str]:
    """Identifiants des amis : seules les demandes acceptées comptent, dans un sens comme dans l'autre."""
    stmt = select(FriendRequest.from_id, FriendRequest.to_id).where(
        FriendRequest.status == FriendRequestStatus.accepted,
        or_(FriendRequest.from_id == user_id, FriendRequest.to_id == user_id),
    )
    return {to_id if from_id == user_id else from_id for from_id, to_id in db.execute(stmt)}


def send(db: Session, actor: User, to_id: str) -> list[FriendRequest]:
    """Envoie une demande. Idempotent ; deux demandes croisées valent acceptation."""
    if actor.id == to_id:
        raise Invalid("Vous ne pouvez pas vous ajouter vous-même.")
    if db.get(User, to_id) is None:
        raise NotFound("Utilisateur introuvable.")
    existing = db.scalar(select(FriendRequest).where(FriendRequest.pair_key == _pair_key(actor.id, to_id)))
    if existing is None:
        db.add(
            FriendRequest(
                from_id=actor.id,
                to_id=to_id,
                status=FriendRequestStatus.pending,
                created_at=today(),
                pair_key=_pair_key(actor.id, to_id),
            )
        )
    elif existing.status == FriendRequestStatus.pending and existing.to_id == actor.id:
        existing.status = FriendRequestStatus.accepted
    db.flush()
    return list_for_user(db, actor)


def _pending_from(db: Session, actor: User, from_id: str) -> FriendRequest:
    request = db.scalar(
        select(FriendRequest).where(
            FriendRequest.from_id == from_id,
            FriendRequest.to_id == actor.id,
            FriendRequest.status == FriendRequestStatus.pending,
        )
    )
    if request is None:
        raise NotFound("Cette demande n'existe plus.")
    return request


def accept(db: Session, actor: User, from_id: str) -> list[FriendRequest]:
    _pending_from(db, actor, from_id).status = FriendRequestStatus.accepted
    db.flush()
    return list_for_user(db, actor)


def decline(db: Session, actor: User, from_id: str) -> list[FriendRequest]:
    """Un refus supprime la demande : l'expéditeur pourra la renouveler."""
    db.delete(_pending_from(db, actor, from_id))
    db.flush()
    return list_for_user(db, actor)
