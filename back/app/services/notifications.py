from sqlalchemy import select
from sqlalchemy.orm import Session

from app.clock import utcnow
from app.domain import NotificationKind
from app.models import Notification, Raclette, User
from app.services.participants import participant_ids


def list_for_user(db: Session, user: User) -> list[Notification]:
    return list(
        db.scalars(
            select(Notification)
            .where(Notification.user_id == user.id)
            .order_by(Notification.created_at.desc(), Notification.id.desc())
        )
    )


def mark_read(db: Session, user: User, notification_id: str) -> list[Notification]:
    notification = db.get(Notification, notification_id)
    if notification is not None and notification.user_id == user.id:
        notification.read = True
    db.flush()
    return list_for_user(db, user)


def mark_all_read(db: Session, user: User) -> list[Notification]:
    for notification in db.scalars(
        select(Notification).where(Notification.user_id == user.id, Notification.read.is_(False))
    ):
        notification.read = True
    db.flush()
    return list_for_user(db, user)


def notify_participants(
    db: Session, raclette: Raclette, actor_id: str, kind: NotificationKind, detail: str | None = None
) -> None:
    """Prévient les participants (organisateur et invités acceptés), sauf l'auteur du changement.

    Une notification non lue du même auteur, du même type et sur la même raclette est mise à jour
    plutôt que dupliquée : trois modifications de provisions de suite n'en font qu'une.
    """
    now = utcnow()
    for user_id in participant_ids(raclette):
        if user_id == actor_id:
            continue
        existing = db.scalar(
            select(Notification).where(
                Notification.user_id == user_id,
                Notification.raclette_id == raclette.id,
                Notification.actor_id == actor_id,
                Notification.kind == kind,
                Notification.read.is_(False),
            )
        )
        if existing:
            existing.detail, existing.created_at = detail, now
        else:
            db.add(
                Notification(
                    user_id=user_id, raclette_id=raclette.id, actor_id=actor_id,
                    kind=kind, detail=detail, created_at=now, read=False,
                )
            )
