"""Données de démonstration (reprise de `front/src/data/mockData.ts`). Usage : `python -m app.seed`.

À réserver au développement : le compte de démo a un mot de passe connu de tous.
"""

import sys
from datetime import date, datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import make_engine, make_session_factory
from app.models import (
    Consumption,
    ConsumptionSlices,
    Credential,
    CustomCheese,
    FriendRequest,
    Invitation,
    PlannedCheese,
    ProvisionCheese,
    Provisions,
    Raclette,
    User,
)

DEMO_EMAIL = "camille.durand@example.com"
DEMO_PASSWORD = "12345!"


def _user(
    id: str,
    name: str,
    city: str,
    since: str,
    stomach: str | None = None,
    diets: list[str] | None = None,
):
    return User(
        id=id,
        name=name,
        city=city,
        member_since=date.fromisoformat(since),
        stomach_size=stomach,
        diets=diets or [],
    )


def _bring(cheeses: dict[str, int] | None = None, **amounts: int) -> Provisions:
    p = Provisions(**amounts)
    p.cheeses = {
        k: ProvisionCheese(cheese_id=k, grams=v) for k, v in (cheeses or {}).items()
    }
    return p


def _eat(potatoes: int, cheeses: dict[str, int]) -> Consumption:
    c = Consumption(potatoes=potatoes)
    c.slices = {k: ConsumptionSlices(cheese_id=k, slices=v) for k, v in cheeses.items()}
    return c


def _raclette(
    id,
    token,
    when,
    place,
    organizer,
    guests,
    planned,
    *,
    address=None,
    cheesemonger=None,
    custom=(),
    provisions=None,
    consumptions=None,
) -> Raclette:
    now = datetime.now(timezone.utc)
    r = Raclette(
        id=id,
        join_token=token,
        date=date.fromisoformat(when),
        place=place,
        address=address,
        organizer_id=organizer,
        cheesemonger=cheesemonger,
        created_at=now,
    )
    r.invitations = [
        Invitation(user_id=u, status=status, via_link=False, created_at=now)
        for u, status in guests
    ]
    r.custom_cheeses = [
        CustomCheese(id=i, label=label, position=n)
        for n, (i, label) in enumerate(custom)
    ]
    r.planned_cheeses = [PlannedCheese(cheese_id=c) for c in planned]
    r.provisions = {u: _with_user(p, u) for u, p in (provisions or {}).items()}
    r.consumptions = {u: _with_user(c, u) for u, c in (consumptions or {}).items()}
    return r


def _with_user(row, user_id: str):
    row.user_id = user_id
    return row


def _guests(*ids: str, **status: str) -> list[tuple[str, str]]:
    return [(i, "accepted") for i in ids] + list(status.items())


def build() -> list:
    from app.security import hash_password

    users = [
        _user("u1", "Camille Durand", "Lyon", "2025-09-01", "L"),
        _user("u2", "Julien Moreau", "Grenoble", "2025-10-12", "XL"),
        _user("u3", "Sophie Martin", "Annecy", "2025-11-03", "M", ["Végétarien.ne"]),
        _user(
            "u4",
            "Thomas Bernard",
            "Paris",
            "2026-01-20",
            None,
            ["Pas de porc", "Sans noix"],
        ),
        _user("u5", "Léa Petit", "Chambéry", "2026-02-14", "S", ["Pas d'alcool"]),
        _user("u6", "Hugo Lefèvre", "Lyon", "2026-03-08"),
    ]
    users[0].credential = Credential(
        email=DEMO_EMAIL, password_hash=hash_password(DEMO_PASSWORD)
    )

    raclettes = [
        _raclette(
            "r1",
            "dab00a8e9d9561beb5f485ea",
            "2026-09-12",
            "Chez Camille, Lyon",
            "u1",
            _guests("u2", "u3"),
            ["nature", "fumee", "poivre"],
            address="12 rue de la République, 69002 Lyon",
            cheesemonger="La Fromagerie des Brotteaux, Lyon",
            provisions={
                "u1": _bring(
                    {"nature": 300, "fumee": 300, "poivre": 200},
                    potatoes_grams=1200,
                    charcuterie_grams=400,
                    cost_cents=4250,
                ),
                "u2": _bring(wine_bottles=2, cost_cents=2400),
            },
            consumptions={
                "u1": _eat(5, {"nature": 3, "fumee": 2, "poivre": 1}),
                "u2": _eat(7, {"nature": 4, "fumee": 3, "piment-espelette": 2}),
                "u3": _eat(4, {"nature": 2, "ail-des-ours": 3}),
            },
        ),
        _raclette(
            "r2",
            "b09b28f736390495448b070f",
            "2026-11-14",
            "Chalet des Aravis",
            "u3",
            _guests("u1", "u4", "u5"),
            ["nature", "poivre", "ail-des-ours", "morbier"],
            address="Route des Confins, 74220 La Clusaz",
            cheesemonger="Fromagerie Les Aravis, La Clusaz",
            custom=[("morbier", "Morbier")],
            consumptions={
                "u1": _eat(6, {"nature": 3, "poivre": 2, "ail-des-ours": 3}),
                "u3": _eat(5, {"nature": 3, "fumee": 4}),
                "u4": _eat(
                    9, {"nature": 4, "fumee": 3, "piment-espelette": 3, "morbier": 2}
                ),
                "u5": _eat(3, {"nature": 2, "poivre": 2}),
            },
        ),
        _raclette(
            "r3",
            "df03a38d3133374d5c7b81d8",
            "2026-12-20",
            "Bureau – open space (raclette de Noël)",
            "u1",
            _guests("u2", "u4", u6="pending", u5="declined"),
            ["nature", "fumee"],
            provisions={
                "u1": _bring(
                    {"nature": 400, "fumee": 300},
                    potatoes_grams=1500,
                    wine_bottles=2,
                    cost_cents=5890,
                ),
                "u2": _bring(charcuterie_grams=500, wine_bottles=1, cost_cents=4120),
                "u4": _bring({"poivre": 300}, vegetables_grams=600, cost_cents=2750),
            },
        ),
        _raclette(
            "r4",
            "a8a0994dbde33f5a8a791323",
            "2027-01-10",
            "Chez Julien, Grenoble",
            "u2",
            _guests("u1", "u5"),
            ["nature", "piment-espelette"],
            address="5 place Grenette, 38000 Grenoble",
            provisions={
                "u2": _bring(
                    {"nature": 500, "piment-espelette": 300},
                    potatoes_grams=2000,
                    cost_cents=6500,
                ),
                "u1": _bring(charcuterie_grams=400, wine_bottles=2, cost_cents=3980),
            },
        ),
        _raclette(
            "r5",
            "3425c3b5b0c40b2473cfe037",
            "2026-10-03",
            "Chez Léa, Chambéry",
            "u5",
            _guests("u3", "u6"),
            [],
            consumptions={
                "u3": _eat(5, {"nature": 3, "fumee": 3}),
                "u5": _eat(6, {"nature": 4, "piment-espelette": 3}),
                "u6": _eat(7, {"nature": 3, "poivre": 2, "ail-des-ours": 3}),
            },
        ),
        _raclette(
            "r6",
            "ef54115ad4354e185cf302ba",
            "2027-02-06",
            "Chez Thomas, Paris",
            "u4",
            _guests("u3", u1="pending", u5="pending"),
            ["nature", "poivre"],
        ),
    ]

    def friend(id: str, a: str, b: str, status: str, since: str) -> FriendRequest:
        return FriendRequest(
            id=id,
            from_id=a,
            to_id=b,
            status=status,
            created_at=date.fromisoformat(since),
            pair_key="|".join(sorted((a, b))),
        )

    friends = [
        friend("f1", "u1", "u2", "accepted", "2025-10-15"),
        friend("f2", "u3", "u1", "accepted", "2025-11-05"),
        friend("f3", "u2", "u3", "accepted", "2025-11-20"),
        friend("f4", "u1", "u5", "pending", "2026-03-01"),  # envoyée par Camille
        friend("f5", "u4", "u1", "pending", "2026-03-10"),  # reçue par Camille
        friend("f6", "u6", "u1", "pending", "2026-03-12"),  # reçue par Camille
    ]
    return [*users, *raclettes, *friends]


def seed(db: Session) -> None:
    if db.scalar(select(func.count()).select_from(User)):
        raise SystemExit(
            "La base contient déjà des utilisateurs : seed annulé (videz-la d'abord)."
        )
    # Utilisateurs d'abord : les autres tables en dépendent par clé étrangère.
    objects = build()
    db.add_all([o for o in objects if isinstance(o, User)])
    db.flush()
    db.add_all([o for o in objects if not isinstance(o, User)])
    db.commit()


def main() -> None:
    engine = make_engine(get_settings().database_url)
    with make_session_factory(engine)() as db:
        seed(db)
    print(
        f"Base remplie. Compte de démo : {DEMO_EMAIL} / {DEMO_PASSWORD}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
