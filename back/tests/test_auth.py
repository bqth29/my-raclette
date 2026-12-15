from sqlalchemy import select

from app.models import AuthSession, Credential


def test_register_logs_in_and_never_exposes_credentials(make_client, app):
    client = make_client("Camille Durand")
    assert set(client.user) == {"id", "name", "city", "memberSince"}  # ni email, ni hash, ni champs nuls
    me = client.get("/api/auth/me")
    assert me.status_code == 200 and me.json()["id"] == client.user["id"]

    with app.state.session_factory() as db:
        credential = db.scalar(select(Credential))
        assert credential.password_hash.startswith("scrypt$")
        assert "motdepasse" not in credential.password_hash
        # seule l'empreinte du jeton est stockée
        token = client.cookies.get("raclette_session")
        assert db.scalar(select(AuthSession.token_hash)) != token


def test_session_cookie_is_httponly(app, make_client):
    from fastapi.testclient import TestClient

    response = TestClient(app).post(
        "/api/auth/register",
        json={"name": "A", "city": "B", "email": "a@b.fr", "password": "longpassword"},
    )
    header = response.headers["set-cookie"].lower()
    assert "httponly" in header and "samesite=lax" in header


def test_duplicate_email_is_rejected_case_insensitively(make_client, app):
    from fastapi.testclient import TestClient

    make_client("Camille")
    response = TestClient(app).post(
        "/api/auth/register",
        json={"name": "X", "city": "Y", "email": "  CAMILLE@example.com ", "password": "longpassword"},
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "Un compte existe déjà avec cet email."


def test_register_validation(app):
    from fastapi.testclient import TestClient

    client = TestClient(app)
    base = {"name": "A", "city": "B", "email": "a@b.fr", "password": "longpassword"}
    assert client.post("/api/auth/register", json={**base, "password": "court"}).status_code == 422
    assert client.post("/api/auth/register", json={**base, "email": "pas-un-email"}).status_code == 422
    assert client.post("/api/auth/register", json={**base, "name": "   "}).status_code == 400


def test_login_and_logout(make_client, app):
    from fastapi.testclient import TestClient

    make_client("Camille")
    other = TestClient(app)
    ok = other.post("/api/auth/login", json={"email": "Camille@example.com", "password": "motdepasse-solide"})
    assert ok.status_code == 200 and other.get("/api/auth/me").status_code == 200

    assert other.post("/api/auth/logout").status_code == 204
    assert other.get("/api/auth/me").status_code == 401


def test_login_failures_share_one_message(make_client, app):
    from fastapi.testclient import TestClient

    make_client("Camille")
    client = TestClient(app)
    wrong_password = client.post("/api/auth/login", json={"email": "camille@example.com", "password": "nope"})
    unknown_email = client.post("/api/auth/login", json={"email": "inconnu@example.com", "password": "nope"})
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


def test_private_routes_require_a_session(app):
    from fastapi.testclient import TestClient

    client = TestClient(app)
    for path in ("/api/users", "/api/raclettes", "/api/friends", "/api/notifications"):
        assert client.get(path).status_code == 401, path


def test_forged_cookie_is_rejected(app):
    from fastapi.testclient import TestClient

    client = TestClient(app, cookies={"raclette_session": "n-importe-quoi"})
    assert client.get("/api/auth/me").status_code == 401


def test_profile_update_set_and_clear(alice):
    patch = {
        "name": "  Alice   Martin ",
        "diets": ["Végétarien.ne", "végétarien.ne", " "],
        "stomachSize": "XL",
        "appliance": {"brand": "Tefal", "pans": 8},
    }
    response = alice.patch("/api/users/me", json=patch)
    assert response.status_code == 200
    assert response.json() == {
        **alice.user,
        "name": "Alice Martin",
        "diets": ["Végétarien.ne"],
        "stomachSize": "XL",
        "appliance": {"brand": "Tefal", "pans": 8},
    }
    # `null` efface, l'absence laisse inchangé
    cleared = alice.patch("/api/users/me", json={"stomachSize": None, "appliance": None, "diets": []}).json()
    assert cleared == {**alice.user, "name": "Alice Martin"}
    assert alice.patch("/api/users/me", json={"stomachSize": "XXL"}).status_code == 422


def test_users_list_is_public_profiles_only(alice, bob):
    users = alice.get("/api/users").json()
    assert {u["name"] for u in users} == {"Alice", "Bob"}
    assert all("email" not in u for u in users)
