import pytest
from fastapi.testclient import TestClient
from google.auth import exceptions as google_exceptions
from google.oauth2 import id_token
from sqlalchemy import func, select

from app.models import Credential, User

CLIENT_ID = "test.apps.googleusercontent.com"
CLAIMS = {"sub": "g-123", "email": "Nina@Example.com", "email_verified": True, "name": "Nina Martin"}


@pytest.fixture
def claims(app, monkeypatch):
    """Active la fonctionnalité et remplace la vérification cryptographique de Google."""
    app.state.settings.google_client_id = CLIENT_ID
    current = dict(CLAIMS)

    def verify(credential, _request, audience):
        assert audience == CLIENT_ID
        if credential != "valid":
            raise ValueError("bad token")
        return current

    monkeypatch.setattr(id_token, "verify_oauth2_token", verify)
    return current


def sign_in(client, **extra):
    return client.post("/api/auth/google", json={"credential": "valid", **extra})


def count_users(app) -> int:
    with app.state.session_factory() as db:
        return db.scalar(select(func.count()).select_from(User))


def test_config_exposes_client_id_only_when_set(app):
    client = TestClient(app)
    assert client.get("/api/auth/config").json() == {}
    assert client.post("/api/auth/google", json={"credential": "x"}).status_code == 400
    app.state.settings.google_client_id = CLIENT_ID
    assert client.get("/api/auth/config").json() == {"googleClientId": CLIENT_ID}


def test_new_account_asks_for_city_then_signs_in(app, claims):
    client = TestClient(app)
    assert sign_in(client).json() == {"status": "city_required", "email": "nina@example.com"}
    assert count_users(app) == 0
    assert client.get("/api/auth/me").status_code == 401

    created = sign_in(client, city="Lyon")
    assert created.status_code == 200
    assert created.json()["name"] == "Nina Martin"
    assert client.get("/api/auth/me").json()["id"] == created.json()["id"]

    # Ensuite : connexion directe, même si l'email du compte Google a changé.
    claims["email"] = "nina.new@example.com"
    assert sign_in(TestClient(app)).json()["id"] == created.json()["id"]
    assert count_users(app) == 1


def test_google_only_account_cannot_use_password_login(app, claims):
    sign_in(TestClient(app), city="Lyon")
    response = TestClient(app).post("/api/auth/login", json={"email": "nina@example.com", "password": "whatever1"})
    assert response.status_code == 401


def test_linking_an_existing_account_requires_its_password(app, claims, make_client):
    existing = make_client("Nina")  # nina@example.com / motdepasse-solide
    client = TestClient(app)
    assert sign_in(client).json()["status"] == "password_required"
    assert sign_in(client, password="mauvais-mot-de-passe").status_code == 401
    assert client.get("/api/auth/me").status_code == 401

    assert sign_in(client, password="motdepasse-solide").json()["id"] == existing.user["id"]
    assert sign_in(TestClient(app)).json()["id"] == existing.user["id"]
    assert count_users(app) == 1

    claims["sub"] = "another-google-account"
    assert sign_in(TestClient(app)).status_code == 409


def test_invalid_token_and_unverified_email_are_rejected(app, claims):
    client = TestClient(app)
    assert client.post("/api/auth/google", json={"credential": "forged"}).status_code == 401
    claims["email_verified"] = False
    assert sign_in(client, city="Lyon").status_code == 401
    with app.state.session_factory() as db:
        assert db.scalar(select(Credential)) is None


def test_google_unreachable(app, claims, monkeypatch):
    def unreachable(*_args):
        raise google_exceptions.TransportError("offline")

    monkeypatch.setattr(id_token, "verify_oauth2_token", unreachable)
    assert sign_in(TestClient(app)).status_code == 503
