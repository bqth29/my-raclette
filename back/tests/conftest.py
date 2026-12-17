import os
from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.models import Base

# Par défaut : SQLite en mémoire. Pour valider une base serveur :
#   TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost/raclette_test pytest
TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "sqlite://")

FUTURE = "2999-01-01"
PAST = "2000-01-01"


@pytest.fixture
def app() -> Iterator:
    app = create_app(Settings(database_url=TEST_DATABASE_URL, _env_file=None))
    Base.metadata.drop_all(app.state.engine)
    Base.metadata.create_all(app.state.engine)
    yield app
    Base.metadata.drop_all(app.state.engine)
    app.state.engine.dispose()


@pytest.fixture
def make_client(app) -> Callable[[str], TestClient]:
    """Fabrique un client HTTP avec son propre cookie, déjà inscrit (`client.user` = profil renvoyé)."""

    def factory(name: str = "Camille") -> TestClient:
        client = TestClient(app)
        response = client.post(
            "/api/auth/register",
            json={
                "name": name,
                "city": "Lyon",
                "email": f"{name.lower().replace(' ', '.')}@example.com",
                "password": "motdepasse-solide",
            },
        )
        assert response.status_code == 201, response.text
        client.user = response.json()  # type: ignore[attr-defined]
        return client

    return factory


@pytest.fixture
def alice(make_client):
    return make_client("Alice")


@pytest.fixture
def bob(make_client):
    return make_client("Bob")


@pytest.fixture
def carol(make_client):
    return make_client("Carol")


def befriend(client: TestClient, other: TestClient) -> None:
    """Rend deux clients amis (sans effet s'ils le sont déjà)."""
    response = client.post("/api/friends/requests", json={"toId": other.user["id"]})
    assert response.status_code == 200, response.text
    if any(r["status"] == "pending" for r in response.json() if r["toId"] == other.user["id"]):
        response = other.post(f"/api/friends/requests/{client.user['id']}/accept")
        assert response.status_code == 200, response.text


def create_raclette(client: TestClient, invitees=(), date: str = FUTURE, **extra) -> dict:
    for invitee in invitees:
        befriend(client, invitee)
    body = {
        "date": date,
        "place": "Chez moi",
        "inviteeIds": [u.user["id"] for u in invitees],
        "plannedCheeseIds": ["nature"],
        "newCheeseLabels": [],
        **extra,
    }
    response = client.post("/api/raclettes", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def accept(client: TestClient, raclette_id: str) -> dict:
    response = client.post(f"/api/raclettes/{raclette_id}/invitation/respond", json={"accept": True})
    assert response.status_code == 200, response.text
    return response.json()
