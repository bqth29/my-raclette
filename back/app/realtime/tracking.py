"""Détection des changements de données, au niveau de la session SQLAlchemy.

Tout ce qui est écrit par l'API passe par une `Session` : on écoute donc ses évènements plutôt que de
parsemer chaque route d'appels « publier ». Une nouvelle route, un nouveau service ou une nouvelle
colonne sont couverts sans y penser.

- `before_flush`  : pour les raclettes supprimées, relève les destinataires *avant* que les lignes partent.
- `after_flush`   : relève ce qui a été touché (lignes ajoutées, modifiées, supprimées) et qui doit le savoir.
- `after_commit`  : publie, uniquement si la transaction est validée (jamais un changement annulé).
- `after_rollback`: oublie.

Un échec ici ne doit jamais faire échouer l'écriture : toute erreur est journalisée puis ignorée.
"""

from __future__ import annotations

import logging
from collections.abc import Callable, Iterable
from typing import Any

from sqlalchemy import event, inspect, select
from sqlalchemy.orm import Session, sessionmaker

from app.models import (
    Appliance,
    Comment,
    Consumption,
    ConsumptionSlices,
    CustomCheese,
    FriendRequest,
    Invitation,
    Notification,
    PlannedCheese,
    ProvisionCheese,
    Provisions,
    Raclette,
    Rating,
    User,
)
from app.realtime.broker import Changes, EventBroker

logger = logging.getLogger(__name__)

CHANGES_KEY = "realtime.changes"
ORIGIN_KEY = "realtime.origin"  # identifiant de l'onglet à l'origine de la requête (voir `deps.get_db`)

# Tables qui font partie de l'agrégat « raclette » (ce que renvoie `GET /raclettes/{id}`).
_RACLETTE_PARTS = (
    CustomCheese,
    PlannedCheese,
    Consumption,
    ConsumptionSlices,
    Provisions,
    ProvisionCheese,
    Rating,
    Appliance,
    Comment,
)


def _changes(session: Session) -> Changes:
    return session.info.setdefault(CHANGES_KEY, Changes())


def _audience(session: Session, raclette_ids: Iterable[str]) -> dict[str, set[str]]:
    """Pour chaque raclette : son organisateur et tous ses invités, quelle que soit leur réponse.

    C'est exactement l'ensemble des personnes à qui `GET /raclettes` la montre.
    """
    ids = set(raclette_ids)
    audience: dict[str, set[str]] = {raclette_id: set() for raclette_id in ids}
    if not ids:
        return audience
    for raclette_id, organizer_id in session.execute(
        select(Raclette.id, Raclette.organizer_id).where(Raclette.id.in_(ids))
    ):
        audience[raclette_id].add(organizer_id)
    for raclette_id, user_id in session.execute(
        select(Invitation.raclette_id, Invitation.user_id).where(Invitation.raclette_id.in_(ids))
    ):
        audience[raclette_id].add(user_id)
    return audience


def _guarded(listener: Callable[..., None]) -> Callable[..., None]:
    def wrapper(*args: Any, **kwargs: Any) -> None:
        try:
            listener(*args, **kwargs)
        except Exception:  # noqa: BLE001 - le temps réel est un bonus : il ne doit jamais casser une écriture
            logger.exception("Suivi des changements en échec (ignoré)")

    return wrapper


def install_change_tracking(session_factory: sessionmaker[Session], broker: EventBroker) -> None:
    """Branche le suivi sur toutes les sessions créées par `session_factory`."""

    def before_flush(session: Session, _context: Any, _instances: Any) -> None:
        # Une raclette supprimée emporte ses invitations (et les notifications liées) : les destinataires
        # ne sont plus lisibles après coup.
        deleted = {obj.id for obj in session.deleted if isinstance(obj, Raclette)}
        if not deleted:
            return
        changes = _changes(session)
        for raclette_id, users in _audience(session, deleted).items():
            for user_id in users:
                payload = changes.per_user[user_id]
                payload.raclettes.add(raclette_id)
                payload.notifications = True

    def after_flush(session: Session, _context: Any) -> None:
        changes = _changes(session)
        raclette_ids: set[str] = set()
        touched = [*session.new, *session.deleted, *(o for o in session.dirty if session.is_modified(o))]

        for obj in touched:
            if isinstance(obj, Notification):
                changes.per_user[obj.user_id].notifications = True
            elif isinstance(obj, FriendRequest):
                changes.per_user[obj.from_id].friends = True
                changes.per_user[obj.to_id].friends = True
            elif isinstance(obj, User):
                changes.everyone.users = True  # les profils sont publics : tout le monde les relit
            elif isinstance(obj, Raclette):
                raclette_ids.add(obj.id)
                # Invité retiré de la collection (`passive_deletes` : la ligne n'apparaît pas dans
                # `session.deleted`) : il n'est plus dans l'audience mais doit voir la raclette disparaître.
                for invitation in inspect(obj).attrs.invitations.history.deleted:
                    changes.per_user[invitation.user_id].raclettes.add(obj.id)
            elif isinstance(obj, Invitation):
                raclette_ids.add(obj.raclette_id)
                # Invitation retirée : la personne n'est plus dans l'audience, mais doit voir la raclette partir.
                changes.per_user[obj.user_id].raclettes.add(obj.raclette_id)
            elif isinstance(obj, _RACLETTE_PARTS):
                raclette_ids.add(obj.raclette_id)

        for raclette_id, users in _audience(session, raclette_ids).items():
            for user_id in users:
                changes.per_user[user_id].raclettes.add(raclette_id)

    def after_commit(session: Session) -> None:
        changes = session.info.pop(CHANGES_KEY, None)
        if changes is not None:
            broker.publish(changes, session.info.get(ORIGIN_KEY))

    def after_rollback(session: Session) -> None:
        session.info.pop(CHANGES_KEY, None)

    event.listen(session_factory, "before_flush", _guarded(before_flush))
    event.listen(session_factory, "after_flush", _guarded(after_flush))
    event.listen(session_factory, "after_commit", _guarded(after_commit))
    event.listen(session_factory, "after_rollback", _guarded(after_rollback))
