from app.domain import InvitationStatus
from app.models import Invitation, Raclette


def participant_ids(raclette: Raclette) -> list[str]:
    """L'organisateur et les invités qui ont accepté (invitations en attente ou refusées exclues)."""
    return [
        raclette.organizer_id,
        *(i.user_id for i in raclette.invitations if i.status == InvitationStatus.accepted),
    ]


def invitation_of(raclette: Raclette, user_id: str) -> Invitation | None:
    return next((i for i in raclette.invitations if i.user_id == user_id), None)
