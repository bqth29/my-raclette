"""Schéma relationnel.

Rien ici n'est propre à SQLite : types génériques, clés étrangères avec ON DELETE, contraintes CHECK
nommées (convention de nommage ci-dessous, nécessaire aux migrations Alembic sur toutes les bases).
Les identifiants sont des chaînes (UUID) : les ids du front sont des `string`.
"""

import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    MetaData,
    String,
    Text,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    attribute_keyed_dict,
    mapped_column,
    relationship,
)
from sqlalchemy.types import TypeDecorator

from app.domain import FriendRequestStatus, InvitationStatus, NotificationKind


def new_id() -> str:
    return str(uuid.uuid4())


class UTCDateTime(TypeDecorator):
    """Horodatage stocké en UTC « naïf » (identique sur toutes les bases), relu en UTC avec fuseau."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("Un datetime avec fuseau horaire est requis")
        return value.astimezone(timezone.utc).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        return None if value is None else value.replace(tzinfo=timezone.utc)


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )


def _in_list(column: str, values) -> str:
    return f"{column} IN ({', '.join(repr(v.value) for v in values)})"


# --------------------------------------------------------------------------- comptes


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100))
    city: Mapped[str] = mapped_column(String(100))
    member_since: Mapped[date] = mapped_column(Date)
    diets: Mapped[list[str]] = mapped_column(JSON, default=list)
    stomach_size: Mapped[str | None] = mapped_column(String(2))
    appliance_brand: Mapped[str | None] = mapped_column(String(100))
    appliance_pans: Mapped[int | None] = mapped_column(Integer)

    credential: Mapped["Credential | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )

    __table_args__ = (
        CheckConstraint(
            "stomach_size IN ('XS', 'S', 'M', 'L', 'XL')", name="stomach_size_valid"
        ),
        CheckConstraint(
            "appliance_pans IS NULL OR appliance_pans > 0",
            name="appliance_pans_positive",
        ),
    )


class Credential(Base):
    """Identifiants, séparés du profil : le profil est public, pas l'email ni le hash."""

    __tablename__ = "credentials"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    email: Mapped[str] = mapped_column(
        String(254), unique=True
    )  # toujours en minuscules
    password_hash: Mapped[str | None] = mapped_column(String(255))  # absent : compte créé avec Google
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True)  # identifiant Google stable

    user: Mapped[User] = relationship(back_populates="credential")

    __table_args__ = (
        CheckConstraint("password_hash IS NOT NULL OR google_sub IS NOT NULL", name="has_sign_in_method"),
    )


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)


# --------------------------------------------------------------------------- amis


class FriendRequest(Base):
    __tablename__ = "friend_requests"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    from_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    to_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[FriendRequestStatus] = mapped_column(String(10))
    created_at: Mapped[date] = mapped_column(Date)
    # Ids triés et joints : garantit « au plus une relation par paire », quel que soit le sens.
    pair_key: Mapped[str] = mapped_column(String(73), unique=True)

    __table_args__ = (
        CheckConstraint("from_id <> to_id", name="not_self"),
        CheckConstraint(_in_list("status", FriendRequestStatus), name="status_valid"),
    )


# --------------------------------------------------------------------------- raclettes


class Raclette(Base):
    __tablename__ = "raclettes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    date: Mapped[date] = mapped_column(Date, index=True)
    place: Mapped[str] = mapped_column(String(200))
    address: Mapped[str | None] = mapped_column(String(300))
    organizer_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    join_token: Mapped[str] = mapped_column(String(64), unique=True)
    cheesemonger: Mapped[str | None] = mapped_column(String(200))
    photo: Mapped[str | None] = mapped_column(Text)  # data URL
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)

    invitations: Mapped[list["Invitation"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(Invitation.created_at, Invitation.user_id)",
    )
    custom_cheeses: Mapped[list["CustomCheese"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="CustomCheese.position",
    )
    planned_cheeses: Mapped[list["PlannedCheese"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )
    comments: Mapped[list["Comment"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="(Comment.created_at, Comment.id)",
    )
    # Dictionnaires indexés par id d'utilisateur : même forme que les `Record<string, …>` du front.
    consumptions: Mapped[dict[str, "Consumption"]] = relationship(
        collection_class=attribute_keyed_dict("user_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    provisions: Mapped[dict[str, "Provisions"]] = relationship(
        collection_class=attribute_keyed_dict("user_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    ratings: Mapped[dict[str, "Rating"]] = relationship(
        collection_class=attribute_keyed_dict("user_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    appliances: Mapped[dict[str, "Appliance"]] = relationship(
        collection_class=attribute_keyed_dict("user_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Invitation(Base):
    __tablename__ = "invitations"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    status: Mapped[InvitationStatus] = mapped_column(String(11))
    via_link: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)

    __table_args__ = (
        CheckConstraint(_in_list("status", InvitationStatus), name="status_valid"),
    )


class CustomCheese(Base):
    """Variété ajoutée à une raclette (les variétés par défaut vivent dans `app.domain`)."""

    __tablename__ = "custom_cheeses"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    label: Mapped[str] = mapped_column(String(100))
    position: Mapped[int] = mapped_column(Integer)


class PlannedCheese(Base):
    __tablename__ = "planned_cheeses"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    cheese_id: Mapped[str] = mapped_column(String(40), primary_key=True)


class Consumption(Base):
    __tablename__ = "consumptions"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    potatoes: Mapped[int] = mapped_column(Integer, default=0)

    slices: Mapped[dict[str, "ConsumptionSlices"]] = relationship(
        collection_class=attribute_keyed_dict("cheese_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (CheckConstraint("potatoes >= 0", name="potatoes_positive"),)


class ConsumptionSlices(Base):
    __tablename__ = "consumption_slices"

    raclette_id: Mapped[str] = mapped_column(primary_key=True)
    user_id: Mapped[str] = mapped_column(primary_key=True)
    cheese_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    slices: Mapped[int] = mapped_column(Integer)

    __table_args__ = (
        ForeignKeyConstraint(
            ["raclette_id", "user_id"],
            ["consumptions.raclette_id", "consumptions.user_id"],
            ondelete="CASCADE",
        ),
        CheckConstraint("slices > 0", name="slices_positive"),
    )


class Provisions(Base):
    __tablename__ = "provisions"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    potatoes_grams: Mapped[int] = mapped_column(Integer, default=0)
    charcuterie_grams: Mapped[int] = mapped_column(Integer, default=0)
    vegetables_grams: Mapped[int] = mapped_column(Integer, default=0)
    wine_bottles: Mapped[int] = mapped_column(Integer, default=0)
    cost_cents: Mapped[int] = mapped_column(Integer, default=0)

    cheeses: Mapped[dict[str, "ProvisionCheese"]] = relationship(
        collection_class=attribute_keyed_dict("cheese_id"),
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (
        CheckConstraint(
            "potatoes_grams >= 0 AND charcuterie_grams >= 0 AND vegetables_grams >= 0 "
            "AND wine_bottles >= 0 AND cost_cents >= 0",
            name="amounts_positive",
        ),
    )


class ProvisionCheese(Base):
    __tablename__ = "provision_cheeses"

    raclette_id: Mapped[str] = mapped_column(primary_key=True)
    user_id: Mapped[str] = mapped_column(primary_key=True)
    cheese_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    grams: Mapped[int] = mapped_column(Integer)

    __table_args__ = (
        ForeignKeyConstraint(
            ["raclette_id", "user_id"],
            ["provisions.raclette_id", "provisions.user_id"],
            ondelete="CASCADE",
        ),
        CheckConstraint("grams > 0", name="grams_positive"),
    )


class Rating(Base):
    __tablename__ = "ratings"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    cheese: Mapped[int | None] = mapped_column(Integer)
    mood: Mapped[int | None] = mapped_column(Integer)

    __table_args__ = (
        CheckConstraint(
            "cheese IS NULL OR cheese BETWEEN 1 AND 5", name="cheese_range"
        ),
        CheckConstraint("mood IS NULL OR mood BETWEEN 1 AND 5", name="mood_range"),
    )


class Appliance(Base):
    """Appareil à raclette apporté par un participant (nombre de poêlons)."""

    __tablename__ = "appliances"

    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), primary_key=True
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    pans: Mapped[int] = mapped_column(Integer)

    __table_args__ = (CheckConstraint("pans > 0", name="pans_positive"),)


class Comment(Base):
    __tablename__ = "comments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE"), index=True
    )
    author_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)


# --------------------------------------------------------------------------- notifications


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    raclette_id: Mapped[str] = mapped_column(
        ForeignKey("raclettes.id", ondelete="CASCADE")
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    kind: Mapped[NotificationKind] = mapped_column(String(20))
    detail: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime)
    read: Mapped[bool] = mapped_column(Boolean, default=False)

    __table_args__ = (
        CheckConstraint(_in_list("kind", NotificationKind), name="kind_valid"),
        Index("ix_notifications_user_id_created_at", "user_id", "created_at"),
    )
