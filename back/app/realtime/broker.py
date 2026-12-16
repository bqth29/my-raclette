"""Courtier d'évènements en mémoire : relie les transactions validées aux flux SSE ouverts.

Les routes synchrones tournent dans un pool de threads, les flux SSE dans la boucle asyncio : `publish`
est donc appelable depuis n'importe quel thread et rebascule dans la boucle avant de toucher aux abonnés.

Le message ne contient jamais de données métier, seulement *ce qui a changé* (« recharge la raclette X »).
Le navigateur relit ensuite les routes habituelles, qui appliquent déjà les droits d'accès : le temps réel
ne peut donc rien révéler de plus que l'API classique.

Limite : l'état est propre au processus. Avec plusieurs workers uvicorn, un changement n'atteint que les
abonnés du worker qui l'a traité. Il faudrait alors remplacer `publish` par un bus partagé (PostgreSQL
LISTEN/NOTIFY, Redis pub/sub…) ; tout le reste (suivi des changements, route SSE, front) reste inchangé.
"""

from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)


@dataclass
class Payload:
    """Ce qu'un utilisateur doit recharger. Fusionnable : plusieurs changements deviennent un seul message."""

    notifications: bool = False
    friends: bool = False
    users: bool = False
    raclettes: set[str] = field(default_factory=set)

    def is_empty(self) -> bool:
        return not (self.notifications or self.friends or self.users or self.raclettes)

    def merge(self, other: Payload) -> None:
        self.notifications |= other.notifications
        self.friends |= other.friends
        self.users |= other.users
        self.raclettes |= other.raclettes

    def to_json(self) -> dict[str, object]:
        data: dict[str, object] = {}
        if self.notifications:
            data["notifications"] = True
        if self.friends:
            data["friends"] = True
        if self.users:
            data["users"] = True
        if self.raclettes:
            data["raclettes"] = sorted(self.raclettes)
        return data


@dataclass
class Changes:
    """Résultat d'une transaction : un `Payload` par destinataire, plus ce qui concerne tout le monde."""

    per_user: dict[str, Payload] = field(default_factory=lambda: defaultdict(Payload))
    everyone: Payload = field(default_factory=Payload)

    def is_empty(self) -> bool:
        return self.everyone.is_empty() and all(p.is_empty() for p in self.per_user.values())

    def payload_for(self, user_id: str) -> Payload:
        payload = Payload()
        payload.merge(self.everyone)
        if user_id in self.per_user:
            payload.merge(self.per_user[user_id])
        return payload


class Subscription:
    """Un flux SSE ouvert. Les changements s'accumulent (fusionnés) jusqu'à ce que le flux les lise."""

    def __init__(self, user_id: str, client_id: str | None) -> None:
        self.user_id = user_id
        self.client_id = client_id
        self._pending = Payload()
        self._wakeup = asyncio.Event()

    def push(self, payload: Payload) -> None:
        self._pending.merge(payload)
        self._wakeup.set()

    async def next(self, timeout: float) -> Payload | None:
        """Prochain lot de changements, ou `None` si rien n'est arrivé pendant `timeout` secondes."""
        try:
            await asyncio.wait_for(self._wakeup.wait(), timeout)
        except asyncio.TimeoutError:  # noqa: UP041 - alias de TimeoutError seulement depuis Python 3.11
            return None
        self._wakeup.clear()
        pending, self._pending = self._pending, Payload()
        return pending


class EventBroker:
    def __init__(self) -> None:
        self._subscriptions: set[Subscription] = set()
        self._loop: asyncio.AbstractEventLoop | None = None

    @property
    def subscriber_count(self) -> int:
        return len(self._subscriptions)

    # --- côté boucle asyncio (route SSE) ------------------------------------------------------

    def subscribe(self, user_id: str, client_id: str | None = None) -> Subscription:
        self._loop = asyncio.get_running_loop()
        subscription = Subscription(user_id, client_id)
        self._subscriptions.add(subscription)
        return subscription

    def unsubscribe(self, subscription: Subscription) -> None:
        self._subscriptions.discard(subscription)

    # --- côté threads de requêtes (après un commit) -------------------------------------------

    def publish(self, changes: Changes, origin: str | None = None) -> None:
        """Diffuse les changements d'une transaction validée. Ne bloque pas et ne lève jamais.

        `origin` est l'identifiant de l'onglet qui a provoqué le changement : cet onglet connaît déjà le
        résultat (réponse de sa requête), l'écho risquerait d'écraser une mise à jour optimiste plus récente.
        """
        loop = self._loop
        if loop is None or changes.is_empty():
            return  # aucun flux n'a jamais été ouvert : personne à prévenir
        try:
            loop.call_soon_threadsafe(self._dispatch, changes, origin)
        except RuntimeError:  # boucle fermée (arrêt du serveur)
            logger.debug("Boucle asyncio fermée : évènement ignoré")

    def _dispatch(self, changes: Changes, origin: str | None) -> None:
        for subscription in tuple(self._subscriptions):
            if origin is not None and subscription.client_id == origin:
                continue
            payload = changes.payload_for(subscription.user_id)
            if not payload.is_empty():
                subscription.push(payload)
