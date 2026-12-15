from fastapi.testclient import TestClient

from app.seed import DEMO_EMAIL, DEMO_PASSWORD, seed


def test_demo_data_loads_and_serves_the_demo_user(app):
    with app.state.session_factory() as db:
        seed(db)
    client = TestClient(app)
    assert client.post("/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}).status_code == 200

    raclettes = {r["id"]: r for r in client.get("/api/raclettes").json()}
    assert set(raclettes) == {"r1", "r2", "r3", "r4", "r6"}  # r5 : Camille n'y est ni organisatrice ni invitée
    assert raclettes["r1"]["joinToken"] and raclettes["r2"]["joinToken"] == ""
    assert raclettes["r2"]["customCheeses"] == [{"id": "morbier", "label": "Morbier"}]
    assert raclettes["r1"]["provisions"]["u1"]["cheeses"] == {"nature": 300, "fumee": 300, "poivre": 200}
    assert len(client.get("/api/friends").json()) == 5  # f3 (Julien–Sophie) ne la concerne pas
