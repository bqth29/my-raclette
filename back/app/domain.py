"""Constantes et énumérations métier, miroir de `front/src/constants` et `front/src/types`."""

from dataclasses import dataclass
from enum import Enum


class StrEnum(str, Enum):
    pass


class InvitationStatus(StrEnum):
    pending = "pending"
    to_validate = "to_validate"
    accepted = "accepted"
    declined = "declined"


class FriendRequestStatus(StrEnum):
    pending = "pending"
    accepted = "accepted"


class NotificationKind(StrEnum):
    date_changed = "date_changed"
    place_changed = "place_changed"
    address_changed = "address_changed"
    provisions_updated = "provisions_updated"
    appliance_updated = "appliance_updated"


STOMACH_SIZES = ("XS", "S", "M", "L", "XL")


@dataclass(frozen=True)
class Cheese:
    id: str
    label: str


# Variétés proposées pour toutes les raclettes (voir front/src/constants/cheeses.ts).
DEFAULT_CHEESES: tuple[Cheese, ...] = (
    Cheese("nature", "Nature"),
    Cheese("fumee", "Fumée"),
    Cheese("poivre", "Poivre"),
    Cheese("piment-espelette", "Piment d'Espelette"),
    Cheese("ail-des-ours", "Ail des ours"),
)
DEFAULT_CHEESE_IDS = frozenset(c.id for c in DEFAULT_CHEESES)
