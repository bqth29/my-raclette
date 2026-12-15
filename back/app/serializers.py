"""ORM → schémas de l'API. Centralisé pour que les routes restent minces."""

from app.models import Consumption, Provisions, Raclette, User
from app.schemas import (
    ApplianceIO,
    CheeseOut,
    CommentOut,
    ConsumptionIO,
    InvitationOut,
    ProvisionsIO,
    RacletteOut,
    RatingIn,
    UserOut,
)


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        city=user.city,
        member_since=user.member_since,
        diets=user.diets or None,
        stomach_size=user.stomach_size,
        appliance=(
            ApplianceIO(brand=user.appliance_brand or "", pans=user.appliance_pans) if user.appliance_pans else None
        ),
    )


def consumption_out(c: Consumption) -> ConsumptionIO:
    return ConsumptionIO(potatoes=c.potatoes, cheeses={k: v.slices for k, v in c.slices.items()})


def provisions_out(p: Provisions) -> ProvisionsIO:
    return ProvisionsIO(
        cheeses={k: v.grams for k, v in p.cheeses.items()},
        potatoes_grams=p.potatoes_grams,
        charcuterie_grams=p.charcuterie_grams,
        vegetables_grams=p.vegetables_grams,
        wine_bottles=p.wine_bottles,
        cost_cents=p.cost_cents,
    )


def raclette_out(r: Raclette, viewer: User) -> RacletteOut:
    return RacletteOut(
        id=r.id,
        date=r.date,
        place=r.place,
        address=r.address,
        organizer_id=r.organizer_id,
        invitations=[
            InvitationOut(user_id=i.user_id, status=i.status, via_link=True if i.via_link else None)
            for i in r.invitations
        ],
        # Le jeton du lien de partage est réservé à l'organisateur.
        join_token=r.join_token if r.organizer_id == viewer.id else "",
        consumptions={k: consumption_out(v) for k, v in r.consumptions.items()},
        custom_cheeses=[CheeseOut(id=c.id, label=c.label) for c in r.custom_cheeses],
        planned_cheese_ids=sorted(c.cheese_id for c in r.planned_cheeses),
        cheesemonger=r.cheesemonger,
        provisions={k: provisions_out(v) for k, v in r.provisions.items()},
        ratings={k: RatingIn(cheese=v.cheese, mood=v.mood) for k, v in r.ratings.items()} or None,
        comments=[CommentOut(id=c.id, author_id=c.author_id, text=c.text) for c in r.comments] or None,
        photo=r.photo,
        appliances={k: v.pans for k, v in r.appliances.items()} or None,
    )
