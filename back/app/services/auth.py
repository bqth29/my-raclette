from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.clock import today, utcnow
from app.errors import Conflict, Invalid, Unauthorized
from app.models import AuthSession, Credential, User
from app.schemas import GoogleLoginIn, GooglePendingOut, LoginIn, RegisterIn
from app.security import (
    DUMMY_HASH,
    hash_password,
    hash_token,
    new_session_token,
    verify_password,
)
from app.services.google import GoogleIdentity
from app.services.text import clean_text


def register(db: Session, data: RegisterIn) -> User:
    if db.scalar(select(Credential.user_id).where(Credential.email == data.email)):
        raise Conflict("Un compte existe déjà avec cet email.")
    name, city = clean_text(data.name), clean_text(data.city)
    if not name or not city:
        raise Invalid("Le nom et la ville sont obligatoires.")
    user = User(name=name, city=city, member_since=today(), diets=[])
    user.credential = Credential(email=data.email, password_hash=hash_password(data.password))
    db.add(user)
    db.flush()
    return user


def authenticate(db: Session, data: LoginIn) -> User:
    credential = db.scalar(select(Credential).where(Credential.email == data.email.strip().lower()))
    # Même coût de calcul et même message que l'email existe ou non.
    stored = credential.password_hash if credential else None
    valid = verify_password(data.password, stored or DUMMY_HASH)
    if not credential or not stored or not valid:
        raise Unauthorized("Email ou mot de passe incorrect.")
    return credential.user


def authenticate_google(db: Session, identity: GoogleIdentity, data: GoogleLoginIn) -> User | GooglePendingOut:
    """Connecte, lie ou crée le compte correspondant à une identité Google déjà vérifiée."""
    # 1. Compte déjà lié : seul `sub` fait foi (l'email d'un compte Google peut changer).
    if linked := db.scalar(select(Credential).where(Credential.google_sub == identity.sub)):
        return linked.user

    # 2. Un compte utilise déjà cet email. L'inscription ne vérifie pas les emails : lier sans preuve
    #    permettrait à quiconque a réservé l'adresse d'un tiers de partager ensuite son compte.
    if existing := db.scalar(select(Credential).where(Credential.email == identity.email)):
        if existing.google_sub is not None:
            raise Conflict("Cet email est déjà associé à un autre compte Google.")
        if data.password is None:
            return GooglePendingOut(status="password_required", email=identity.email)
        if not verify_password(data.password, existing.password_hash or DUMMY_HASH):
            raise Unauthorized("Mot de passe incorrect.")
        existing.google_sub = identity.sub
        db.flush()
        return existing.user

    # 3. Nouveau compte : il ne manque que la ville.
    city = clean_text(data.city or "")
    if not city:
        return GooglePendingOut(status="city_required", email=identity.email)
    name = clean_text(identity.name)[:100] or identity.email.split("@")[0][:100]
    user = User(name=name, city=city, member_since=today(), diets=[])
    user.credential = Credential(email=identity.email, google_sub=identity.sub)
    db.add(user)
    db.flush()
    return user


def open_session(db: Session, user: User, ttl_days: int) -> str:
    """Crée une session et renvoie le jeton à placer dans le cookie (seule son empreinte est stockée)."""
    now = utcnow()
    # Ménage opportuniste des sessions expirées de cet utilisateur.
    for expired in db.scalars(
        select(AuthSession).where(AuthSession.user_id == user.id, AuthSession.expires_at < now)
    ):
        db.delete(expired)
    token = new_session_token()
    db.add(AuthSession(token_hash=hash_token(token), user_id=user.id, expires_at=now + timedelta(days=ttl_days)))
    db.flush()
    return token


def user_for_token(db: Session, token: str | None) -> User | None:
    if not token:
        return None
    session = db.get(AuthSession, hash_token(token))
    if session is None or session.expires_at < utcnow():
        return None
    return db.get(User, session.user_id)


def close_session(db: Session, token: str | None) -> None:
    if token and (session := db.get(AuthSession, hash_token(token))):
        db.delete(session)
