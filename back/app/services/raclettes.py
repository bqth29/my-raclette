import secrets

from sqlalchemy import exists, or_, select
from sqlalchemy.orm import Session, selectinload

from app.clock import today, utcnow
from app.domain import DEFAULT_CHEESE_IDS, DEFAULT_CHEESES, InvitationStatus, NotificationKind
from app.errors import Forbidden, Invalid, NotFound
from app.models import (
    Appliance,
    Comment,
    Consumption,
    ConsumptionSlices,
    CustomCheese,
    Invitation,
    PlannedCheese,
    ProvisionCheese,
    Provisions,
    Raclette,
    Rating,
    User,
)
from app.schemas import ConsumptionIO, NewRacletteIn, ProvisionsIO, RacletteUpdateIn
from app.services.friends import friend_ids
from app.services.notifications import notify_participants
from app.services.participants import invitation_of, participant_ids
from app.services.text import clean_text, normalize_label

NOT_FOUND = "Raclette introuvable."

# Chargement groupé de tout l'agrégat (évite les requêtes N+1 lors de la sérialisation).
LOAD_ALL = (
    selectinload(Raclette.invitations),
    selectinload(Raclette.custom_cheeses),
    selectinload(Raclette.planned_cheeses),
    selectinload(Raclette.comments),
    selectinload(Raclette.consumptions).selectinload(Consumption.slices),
    selectinload(Raclette.provisions).selectinload(Provisions.cheeses),
    selectinload(Raclette.ratings),
    selectinload(Raclette.appliances),
)


# --------------------------------------------------------------------------- accès


def _is_visible_to(raclette: Raclette, user_id: str) -> bool:
    return raclette.organizer_id == user_id or invitation_of(raclette, user_id) is not None


def list_for_user(db: Session, user: User) -> list[Raclette]:
    """Raclettes que l'utilisateur organise ou auxquelles il est invité (quelle que soit sa réponse)."""
    invited = exists().where(Invitation.raclette_id == Raclette.id, Invitation.user_id == user.id)
    stmt = (
        select(Raclette)
        .where(or_(Raclette.organizer_id == user.id, invited))
        .options(*LOAD_ALL)
        .order_by(Raclette.date, Raclette.id)
    )
    return list(db.scalars(stmt))


def get_for_user(db: Session, user: User, raclette_id: str) -> Raclette:
    raclette = db.scalar(select(Raclette).where(Raclette.id == raclette_id).options(*LOAD_ALL))
    # 404 plutôt que 403 : on ne révèle pas l'existence d'une raclette à un tiers.
    if raclette is None or not _is_visible_to(raclette, user.id):
        raise NotFound(NOT_FOUND)
    return raclette


def _require_organizer(raclette: Raclette, user: User, message: str) -> None:
    if raclette.organizer_id != user.id:
        raise Forbidden(message)


def _require_participant(raclette: Raclette, user: User) -> None:
    if user.id not in participant_ids(raclette):
        raise Forbidden("Seuls les participants peuvent faire cela.")


def _is_upcoming(raclette: Raclette) -> bool:
    return raclette.date >= today()


# --------------------------------------------------------------------------- création


def _custom_cheese(label: str, taken: list[str], position: int) -> CustomCheese | None:
    """Variété ajoutée, ou None si le nom est vide ou déjà présent (casse et accents ignorés)."""
    clean = clean_text(label)
    if not clean or normalize_label(clean) in {normalize_label(t) for t in taken}:
        return None
    return CustomCheese(id=f"custom-{secrets.token_hex(4)}", label=clean, position=position)


def _valid_invitee_ids(db: Session, ids: list[str], organizer_id: str) -> list[str]:
    """Sans doublon, sans l'organisateur, et seulement des comptes qui existent."""
    wanted = list(dict.fromkeys(i for i in ids if i != organizer_id))
    if not wanted:
        return []
    existing = set(db.scalars(select(User.id).where(User.id.in_(wanted))))
    return [i for i in wanted if i in existing]


def _require_friends(db: Session, organizer_id: str, invitee_ids: list[str]) -> None:
    """Invitation directe réservée aux amis ; les autres passent par le lien de partage."""
    if set(invitee_ids) - friend_ids(db, organizer_id):
        raise Forbidden("Seuls vos amis peuvent être invités directement. Partagez le lien d'invitation aux autres.")


def create(db: Session, organizer: User, data: NewRacletteIn) -> Raclette:
    place = clean_text(data.place)
    if not place:
        raise Invalid("Le lieu est obligatoire.")
    unknown = [c for c in data.planned_cheese_ids if c not in DEFAULT_CHEESE_IDS]
    if unknown:
        raise Invalid("Variété de fromage inconnue.")
    invitee_ids = _valid_invitee_ids(db, data.invitee_ids, organizer.id)
    _require_friends(db, organizer.id, invitee_ids)

    now = utcnow()
    raclette = Raclette(
        date=data.date,
        place=place,
        address=clean_text(data.address or "") or None,
        organizer_id=organizer.id,
        join_token=secrets.token_urlsafe(18),
        created_at=now,
    )
    taken = [c.label for c in DEFAULT_CHEESES]
    for label in data.new_cheese_labels:
        cheese = _custom_cheese(label, taken, len(raclette.custom_cheeses))
        if cheese:
            raclette.custom_cheeses.append(cheese)
            taken.append(cheese.label)
    planned = [*dict.fromkeys(data.planned_cheese_ids), *(c.id for c in raclette.custom_cheeses)]
    raclette.planned_cheeses = [PlannedCheese(cheese_id=cheese_id) for cheese_id in planned]
    raclette.invitations = [
        Invitation(user_id=user_id, status=InvitationStatus.pending, via_link=False, created_at=now)
        for user_id in invitee_ids
    ]
    db.add(raclette)
    db.flush()
    return raclette


# --------------------------------------------------------------------------- modification


def _valid_photo(photo: str) -> str:
    if not photo.startswith("data:image/"):
        raise Invalid("La photo doit être une image.")
    return photo


def update(db: Session, actor: User, raclette_id: str, patch: RacletteUpdateIn) -> Raclette:
    raclette = get_for_user(db, actor, raclette_id)
    fields = patch.model_fields_set

    if fields & {"date", "place", "address", "planned_cheese_ids"}:
        _require_organizer(raclette, actor, "Seul l'organisateur peut modifier la raclette.")
    if fields & {"photo", "ratings", "appliances", "comments"}:
        _require_participant(raclette, actor)

    before = {
        "date": raclette.date,
        "place": raclette.place,
        "address": raclette.address or "",
        "pans": raclette.appliances[actor.id].pans if actor.id in raclette.appliances else 0,
    }

    if "date" in fields:
        if patch.date is None:
            raise Invalid("La date est obligatoire.")
        raclette.date = patch.date
    if "place" in fields:
        place = clean_text(patch.place or "")
        if not place:
            raise Invalid("Le lieu est obligatoire.")
        raclette.place = place
    if "address" in fields:
        raclette.address = clean_text(patch.address or "") or None
    if "planned_cheese_ids" in fields:
        _set_planned_cheeses(raclette, patch.planned_cheese_ids or [])
    if "photo" in fields:
        raclette.photo = _valid_photo(patch.photo) if patch.photo else None
    if "ratings" in fields:
        _set_own_rating(raclette, actor, (patch.ratings or {}).get(actor.id))
    if "appliances" in fields:
        _set_own_appliance(raclette, actor, (patch.appliances or {}).get(actor.id))
    if "comments" in fields:
        _append_new_comments(raclette, actor, patch.comments or [])

    db.flush()

    # Les participants sont prévenus de ce qui change leur soirée (pas des photos ni des commentaires).
    if raclette.date != before["date"]:
        notify_participants(db, raclette, actor.id, NotificationKind.date_changed, raclette.date.isoformat())
    if raclette.place != before["place"]:
        notify_participants(db, raclette, actor.id, NotificationKind.place_changed, raclette.place)
    if (raclette.address or "") != before["address"]:
        notify_participants(db, raclette, actor.id, NotificationKind.address_changed, raclette.address or "")
    pans = raclette.appliances[actor.id].pans if actor.id in raclette.appliances else 0
    if pans != before["pans"]:
        notify_participants(db, raclette, actor.id, NotificationKind.appliance_updated, str(pans))
    return raclette


def _known_cheese_ids(raclette: Raclette) -> set[str]:
    return DEFAULT_CHEESE_IDS | {c.id for c in raclette.custom_cheeses}


def _set_planned_cheeses(raclette: Raclette, ids: list[str]) -> None:
    ids = list(dict.fromkeys(ids))
    if not set(ids) <= _known_cheese_ids(raclette):
        raise Invalid("Variété de fromage inconnue.")
    raclette.planned_cheeses = [PlannedCheese(cheese_id=i) for i in ids]


def _set_own_rating(raclette: Raclette, actor: User, rating) -> None:
    if rating is None or (rating.cheese is None and rating.mood is None):
        raclette.ratings.pop(actor.id, None)
    elif actor.id in raclette.ratings:
        raclette.ratings[actor.id].cheese, raclette.ratings[actor.id].mood = rating.cheese, rating.mood
    else:
        raclette.ratings[actor.id] = Rating(user_id=actor.id, cheese=rating.cheese, mood=rating.mood)


def _set_own_appliance(raclette: Raclette, actor: User, pans: int | None) -> None:
    if not pans:
        raclette.appliances.pop(actor.id, None)
    elif actor.id in raclette.appliances:
        raclette.appliances[actor.id].pans = pans
    else:
        raclette.appliances[actor.id] = Appliance(user_id=actor.id, pans=pans)


def _append_new_comments(raclette: Raclette, actor: User, comments) -> None:
    known = {c.id for c in raclette.comments}
    for comment in comments:
        if comment.id in known:
            continue
        text = comment.text.strip()
        if not text:
            raise Invalid("Le commentaire est vide.")
        raclette.comments.append(Comment(author_id=actor.id, text=text, created_at=utcnow()))


# --------------------------------------------------------------------------- invitations


def _prune_non_participants(raclette: Raclette) -> None:
    """Qui n'est plus participant ne doit plus compter dans les totaux ni les remboursements."""
    keep = set(participant_ids(raclette))
    for record in (raclette.consumptions, raclette.provisions, raclette.ratings, raclette.appliances):
        for user_id in [u for u in record if u not in keep]:
            del record[user_id]


def set_invitees(db: Session, actor: User, raclette_id: str, user_ids: list[str]) -> Raclette:
    """Remplace la liste des invités. Les personnes déjà invitées gardent leur réponse, les nouvelles
    reçoivent une invitation en attente, les retirées perdent leur invitation.
    Seuls les nouveaux invités doivent être des amis : une personne venue par le lien reste dans la liste."""
    raclette = get_for_user(db, actor, raclette_id)
    _require_organizer(raclette, actor, "Seul l'organisateur peut modifier les invités.")
    wanted = _valid_invitee_ids(db, user_ids, raclette.organizer_id)
    existing = {i.user_id: i for i in raclette.invitations}
    _require_friends(db, raclette.organizer_id, [i for i in wanted if i not in existing])
    now = utcnow()
    raclette.invitations = [
        existing.get(user_id)
        or Invitation(user_id=user_id, status=InvitationStatus.pending, via_link=False, created_at=now)
        for user_id in wanted
    ]
    _prune_non_participants(raclette)
    db.flush()
    return raclette


def respond_to_invitation(db: Session, actor: User, raclette_id: str, accept: bool) -> Raclette:
    """Réponse de l'invité à sa propre invitation. Possible une seule fois, avant la raclette."""
    raclette = get_for_user(db, actor, raclette_id)
    invitation = invitation_of(raclette, actor.id)
    if invitation is None or invitation.status != InvitationStatus.pending:
        raise Invalid("Cette invitation n'est plus en attente.")
    if not _is_upcoming(raclette):
        raise Invalid("Cette raclette a déjà eu lieu.")
    if not accept:
        invitation.status = InvitationStatus.declined
    elif invitation.via_link:
        invitation.status = InvitationStatus.to_validate  # l'organisateur doit encore valider
    else:
        invitation.status = InvitationStatus.accepted
    db.flush()
    return raclette


def join_via_link(db: Session, actor: User, token: str) -> Raclette:
    """Ouverture du lien de partage : la personne est invitée (en attente de réponse).
    Sans effet si elle est déjà l'organisateur ou déjà invitée, quelle que soit sa réponse."""
    raclette = db.scalar(select(Raclette).where(Raclette.join_token == token).options(*LOAD_ALL))
    if raclette is None:
        raise NotFound("Ce lien d'invitation n'est pas valide.")
    if _is_visible_to(raclette, actor.id):
        return raclette
    if not _is_upcoming(raclette):
        raise Invalid("Cette raclette a déjà eu lieu.")
    raclette.invitations.append(
        Invitation(user_id=actor.id, status=InvitationStatus.pending, via_link=True, created_at=utcnow())
    )
    db.flush()
    return raclette


def review_join_request(db: Session, actor: User, raclette_id: str, user_id: str, approve: bool) -> Raclette:
    """Organisateur : valide (la personne devient participante) ou refuse (la demande disparaît)."""
    raclette = get_for_user(db, actor, raclette_id)
    _require_organizer(raclette, actor, "Seul l'organisateur peut valider une venue.")
    invitation = invitation_of(raclette, user_id)
    if invitation is None or invitation.status != InvitationStatus.to_validate:
        raise Invalid("Cette demande n'est plus à valider.")
    if approve:
        invitation.status = InvitationStatus.accepted
    else:
        raclette.invitations.remove(invitation)
    db.flush()
    return raclette


def remove(db: Session, actor: User, raclette_id: str) -> None:
    raclette = get_for_user(db, actor, raclette_id)
    _require_organizer(raclette, actor, "Seul l'organisateur peut supprimer la raclette.")
    db.delete(raclette)  # les tables liées (et les notifications) partent en cascade
    db.flush()


# --------------------------------------------------------------------------- contenu de la soirée


def add_cheese(db: Session, actor: User, raclette_id: str, label: str) -> list[CustomCheese]:
    raclette = get_for_user(db, actor, raclette_id)
    _require_participant(raclette, actor)
    taken = [c.label for c in DEFAULT_CHEESES] + [c.label for c in raclette.custom_cheeses]
    cheese = _custom_cheese(label, taken, len(raclette.custom_cheeses))
    if cheese is None:
        raise Invalid("Fromage invalide ou déjà présent.")
    raclette.custom_cheeses.append(cheese)
    db.flush()
    return raclette.custom_cheeses


def set_cheesemonger(db: Session, actor: User, raclette_id: str, name: str) -> str | None:
    raclette = get_for_user(db, actor, raclette_id)
    _require_participant(raclette, actor)
    raclette.cheesemonger = clean_text(name) or None
    db.flush()
    return raclette.cheesemonger


def _check_cheese_ids(raclette: Raclette, ids) -> None:
    if not set(ids) <= _known_cheese_ids(raclette):
        raise Invalid("Variété de fromage inconnue.")


def _sync_children(collection: dict, wanted: dict[str, int], factory, field: str) -> None:
    """Met à jour en place un dictionnaire de lignes enfants (ajout, modification, suppression)."""
    for key in [k for k in collection if k not in wanted]:
        del collection[key]
    for key, value in wanted.items():
        if key in collection:
            setattr(collection[key], field, value)
        else:
            collection[key] = factory(key, value)


def set_consumption(db: Session, actor: User, raclette_id: str, data: ConsumptionIO) -> Consumption:
    """Ce que l'appelant a mangé (remplace son enregistrement précédent)."""
    raclette = get_for_user(db, actor, raclette_id)
    _require_participant(raclette, actor)
    _check_cheese_ids(raclette, data.cheeses)
    consumption = raclette.consumptions.get(actor.id)
    if consumption is None:
        consumption = raclette.consumptions[actor.id] = Consumption(user_id=actor.id, potatoes=0)
    consumption.potatoes = data.potatoes
    _sync_children(
        consumption.slices,
        {i: n for i, n in data.cheeses.items() if n > 0},
        lambda cheese_id, n: ConsumptionSlices(cheese_id=cheese_id, slices=n),
        "slices",
    )
    db.flush()
    return consumption


def _snapshot(p: Provisions | None):
    if p is None:
        return None
    return (
        {k: v.grams for k, v in p.cheeses.items()},
        p.potatoes_grams, p.charcuterie_grams, p.vegetables_grams, p.wine_bottles, p.cost_cents,
    )


def set_provisions(db: Session, actor: User, raclette_id: str, data: ProvisionsIO) -> dict[str, Provisions]:
    """Ce que l'appelant apporte. Renvoie les provisions de tous les participants (tableau partagé)."""
    raclette = get_for_user(db, actor, raclette_id)
    _require_participant(raclette, actor)
    _check_cheese_ids(raclette, data.cheeses)
    cheeses = {i: g for i, g in data.cheeses.items() if g > 0}
    amounts = (data.potatoes_grams, data.charcuterie_grams, data.vegetables_grams, data.wine_bottles, data.cost_cents)
    before = _snapshot(raclette.provisions.get(actor.id))

    if not cheeses and not any(amounts):  # rien n'est apporté : on ne garde pas de ligne vide
        raclette.provisions.pop(actor.id, None)
    else:
        provisions = raclette.provisions.get(actor.id)
        if provisions is None:
            provisions = raclette.provisions[actor.id] = Provisions(user_id=actor.id)
        (
            provisions.potatoes_grams, provisions.charcuterie_grams, provisions.vegetables_grams,
            provisions.wine_bottles, provisions.cost_cents,
        ) = amounts
        _sync_children(
            provisions.cheeses, cheeses, lambda cheese_id, g: ProvisionCheese(cheese_id=cheese_id, grams=g), "grams"
        )
    db.flush()
    if before != _snapshot(raclette.provisions.get(actor.id)):
        notify_participants(db, raclette, actor.id, NotificationKind.provisions_updated)
    return raclette.provisions
