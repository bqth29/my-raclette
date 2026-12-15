from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import Invalid
from app.models import User
from app.schemas import ProfileUpdateIn
from app.services.text import clean_text


def list_all(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.name, User.id)))


def update_profile(db: Session, user: User, patch: ProfileUpdateIn) -> User:
    fields = patch.model_fields_set
    if "name" in fields:
        name = clean_text(patch.name or "")
        if not name:
            raise Invalid("Le nom est obligatoire.")
        user.name = name
    if "city" in fields:
        user.city = clean_text(patch.city or "")
    if "diets" in fields:
        seen: dict[str, str] = {}
        for diet in patch.diets or []:
            if cleaned := clean_text(diet):
                seen.setdefault(cleaned.lower(), cleaned)
        user.diets = list(seen.values())  # nouvelle liste : la colonne JSON ne détecte pas les mutations en place
    if "stomach_size" in fields:
        user.stomach_size = patch.stomach_size
    if "appliance" in fields:
        if patch.appliance is None:
            user.appliance_brand = user.appliance_pans = None
        else:
            user.appliance_brand = clean_text(patch.appliance.brand)
            user.appliance_pans = patch.appliance.pans
    db.flush()
    return user
