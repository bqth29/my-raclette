"""Vérification des jetons d'identité Google (« Sign in with Google »)."""

from dataclasses import dataclass

from google.auth import exceptions as google_exceptions
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.errors import Invalid, Unauthorized, Unavailable
from app.schemas import EMAIL_RE


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    name: str


def verify_credential(credential: str, client_id: str) -> GoogleIdentity:
    """Contrôle signature, expiration, émetteur et destinataire (`aud`) du jeton."""
    if not client_id:
        raise Invalid("La connexion avec Google n'est pas activée.")
    try:
        claims = id_token.verify_oauth2_token(credential, google_requests.Request(), client_id)
    except google_exceptions.TransportError as exc:  # certificats de Google injoignables
        raise Unavailable("Google est injoignable, réessayez dans un instant.") from exc
    except (ValueError, google_exceptions.GoogleAuthError) as exc:
        raise Unauthorized("Connexion Google invalide ou expirée, réessayez.") from exc

    sub = claims.get("sub")
    email = str(claims.get("email", "")).strip().lower()
    if not sub or claims.get("email_verified") is not True or len(email) > 254 or not EMAIL_RE.match(email):
        raise Unauthorized("Ce compte Google n'a pas d'adresse email vérifiée.")
    return GoogleIdentity(sub=sub, email=email, name=str(claims.get("name") or email.split("@")[0]))
