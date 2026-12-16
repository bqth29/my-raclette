"""Contrat de l'API : les noms (en camelCase) et les formes reprennent `front/src/types/index.ts`."""

import math
import re
from datetime import date as DateType
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

from app.domain import FriendRequestStatus, InvitationStatus, NotificationKind

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")  # identique au front (EMAIL_RE)
MIN_PASSWORD_LENGTH = 8
MAX_PHOTO_CHARS = 4_000_000  # data URL d'une photo réduite à 1200 px : largement suffisant


def _clean_int(value: Any) -> Any:
    """Quantité entière >= 0. Arrondit comme le front (`Math.max(0, Math.round(n))`) au lieu de rejeter."""
    if isinstance(value, bool):
        return value
    if value is None:
        return 0
    if isinstance(value, int | float):
        return max(0, round(value)) if math.isfinite(value) else 0
    return value


Quantity = Annotated[int, BeforeValidator(_clean_int)]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


# --------------------------------------------------------------------------- entrées : comptes


class LoginIn(CamelModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)


class RegisterIn(LoginIn):
    name: str = Field(max_length=100)
    city: str = Field(max_length=100)

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        value = value.strip().lower()
        if not EMAIL_RE.match(value):
            raise ValueError("Adresse email invalide.")
        return value

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        if len(value) < MIN_PASSWORD_LENGTH:
            raise ValueError(f"Le mot de passe doit contenir au moins {MIN_PASSWORD_LENGTH} caractères.")
        return value


class GoogleLoginIn(CamelModel):
    credential: str = Field(max_length=4096)  # jeton d'identité (JWT) remis par Google au navigateur
    city: str | None = Field(default=None, max_length=100)  # première connexion : Google ne la fournit pas
    password: str | None = Field(default=None, max_length=128)  # liaison à un compte existant


class AuthConfigOut(CamelModel):
    google_client_id: str | None = None


class GooglePendingOut(CamelModel):
    """Jeton Google valide, mais il manque une information avant d'ouvrir une session."""

    status: Literal["city_required", "password_required"]
    email: str


class ApplianceIO(CamelModel):
    brand: str = Field(max_length=100)
    pans: int = Field(gt=0, le=100)


class ProfileUpdateIn(CamelModel):
    """Mise à jour partielle : un champ absent est inchangé, un champ à `null` est effacé."""

    name: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    diets: list[Annotated[str, Field(max_length=60)]] | None = Field(default=None, max_length=20)
    stomach_size: Literal["XS", "S", "M", "L", "XL"] | None = None
    appliance: ApplianceIO | None = None


# --------------------------------------------------------------------------- entrées : raclettes


class NewRacletteIn(CamelModel):
    date: DateType
    place: str = Field(max_length=200)
    address: str | None = Field(default=None, max_length=300)
    invitee_ids: list[str] = Field(default_factory=list, max_length=200)
    planned_cheese_ids: list[str] = Field(default_factory=list, max_length=50)
    new_cheese_labels: list[Annotated[str, Field(max_length=100)]] = Field(default_factory=list, max_length=20)


class RatingIn(CamelModel):
    cheese: int | None = Field(default=None, ge=1, le=5)
    mood: int | None = Field(default=None, ge=1, le=5)


class CommentIn(CamelModel):
    id: str | None = None
    text: str = Field(max_length=2000)


class RacletteUpdateIn(CamelModel):
    """Champs modifiables d'une raclette (voir `RacletteUpdate` côté front).

    Seuls les champs présents sont appliqués (`null` efface les champs facultatifs).
    Pour les tables indexées par utilisateur (`ratings`, `appliances`), seule l'entrée de l'appelant
    est prise en compte ; son absence l'efface. Pour `comments`, les entrées dont l'id est inconnu
    sont ajoutées (auteur = appelant) et les autres sont ignorées.
    """

    date: DateType | None = None
    place: str | None = Field(default=None, max_length=200)
    address: str | None = Field(default=None, max_length=300)
    planned_cheese_ids: list[str] | None = Field(default=None, max_length=50)
    photo: str | None = Field(default=None, max_length=MAX_PHOTO_CHARS)
    ratings: dict[str, RatingIn] | None = None
    appliances: dict[str, Annotated[int, Field(gt=0, le=100)]] | None = None
    comments: list[CommentIn] | None = Field(default=None, max_length=1000)


class InviteesIn(CamelModel):
    user_ids: list[str] = Field(max_length=200)


class RespondIn(CamelModel):
    accept: bool


class JoinIn(CamelModel):
    token: str = Field(max_length=64)


class ReviewIn(CamelModel):
    approve: bool


class CheeseIn(CamelModel):
    label: str = Field(max_length=100)


class CheesemongerIn(CamelModel):
    name: str = Field(max_length=200)


class ConsumptionIO(CamelModel):
    potatoes: Quantity
    cheeses: dict[str, Quantity] = Field(default_factory=dict)


class ProvisionsIO(CamelModel):
    cheeses: dict[str, Quantity] = Field(default_factory=dict)
    potatoes_grams: Quantity = 0
    charcuterie_grams: Quantity = 0
    vegetables_grams: Quantity = 0
    wine_bottles: Quantity = 0
    cost_cents: Quantity = 0


class FriendRequestIn(CamelModel):
    to_id: str


# --------------------------------------------------------------------------- sorties


class UserOut(CamelModel):
    id: str
    name: str
    city: str
    member_since: DateType
    diets: list[str] | None = None
    stomach_size: str | None = None
    appliance: ApplianceIO | None = None


class InvitationOut(CamelModel):
    user_id: str
    status: InvitationStatus
    via_link: bool | None = None  # absent (et non `false`) quand l'invitation ne vient pas du lien


class CheeseOut(CamelModel):
    id: str
    label: str


class CommentOut(CamelModel):
    id: str
    author_id: str
    text: str


class RacletteOut(CamelModel):
    id: str
    date: DateType
    place: str
    address: str | None = None
    organizer_id: str
    invitations: list[InvitationOut]
    join_token: str  # chaîne vide pour tout le monde sauf l'organisateur
    consumptions: dict[str, ConsumptionIO]
    custom_cheeses: list[CheeseOut]
    planned_cheese_ids: list[str]
    cheesemonger: str | None = None
    provisions: dict[str, ProvisionsIO]
    ratings: dict[str, RatingIn] | None = None
    comments: list[CommentOut] | None = None
    photo: str | None = None
    appliances: dict[str, int] | None = None


class CheesemongerOut(CamelModel):
    cheesemonger: str | None = None


class FriendRequestOut(CamelModel):
    id: str
    from_id: str
    to_id: str
    status: FriendRequestStatus
    created_at: DateType


class NotificationOut(CamelModel):
    id: str
    user_id: str
    raclette_id: str
    actor_id: str
    kind: NotificationKind
    detail: str | None = None
    created_at: datetime
    read: bool
