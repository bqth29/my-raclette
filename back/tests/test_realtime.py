import asyncio
import json
import threading

from app.config import Settings
from app.main import create_app
from app.models import Base
from app.realtime import Changes, EventBroker, Payload
from tests.conftest import TEST_DATABASE_URL, accept, befriend, create_raclette


class Recorder:
    """Remplace le courtier : garde ce qui serait diffusé, par destinataire."""

    def __init__(self, app):
        self.published: list[tuple[Changes, str | None]] = []
        app.state.broker.publish = lambda changes, origin=None: self.published.append((changes, origin))

    def clear(self):
        self.published.clear()

    def payload(self, client) -> dict:
        merged = Payload()
        for changes, _ in self.published:
            merged.merge(changes.payload_for(client.user["id"]))
        return merged.to_json()


def test_new_raclette_reaches_organizer_and_invitees(app, alice, bob, carol):
    befriend(alice, bob)  # avant l'écoute : on n'observe que la création
    rec = Recorder(app)
    raclette = create_raclette(alice, invitees=[bob])
    assert rec.payload(alice) == {"raclettes": [raclette["id"]]}
    assert rec.payload(bob) == {"raclettes": [raclette["id"]]}
    assert rec.payload(carol) == {}  # non concerné


def test_changes_are_published_once_per_transaction_and_tagged_with_origin(app, alice, bob):
    raclette = create_raclette(alice, invitees=[bob])
    accept(bob, raclette["id"])
    rec = Recorder(app)
    response = alice.patch(
        f"/api/raclettes/{raclette['id']}", json={"place": "Ailleurs"}, headers={"X-Client-Id": "tab-a"}
    )
    assert response.status_code == 200
    assert len(rec.published) == 1
    assert rec.published[0][1] == "tab-a"
    # Bob reçoit la raclette modifiée ET la notification créée dans la même transaction.
    assert rec.payload(bob) == {"notifications": True, "raclettes": [raclette["id"]]}
    assert rec.payload(alice) == {"raclettes": [raclette["id"]]}


def test_rolled_back_or_rejected_changes_publish_nothing(app, alice, bob):
    raclette = create_raclette(alice, invitees=[bob])
    rec = Recorder(app)
    # Bob n'est pas organisateur : refus métier, la transaction n'est pas validée.
    assert bob.patch(f"/api/raclettes/{raclette['id']}", json={"place": "X"}).status_code == 403
    assert rec.published == []


def test_removed_invitee_and_deleted_raclette_are_notified(app, alice, bob, carol):
    raclette = create_raclette(alice, invitees=[bob, carol])
    rec = Recorder(app)
    alice.put(f"/api/raclettes/{raclette['id']}/invitees", json={"userIds": [carol.user["id"]]})
    assert rec.payload(bob) == {"raclettes": [raclette["id"]]}  # la raclette disparaît chez lui

    rec.clear()
    alice.delete(f"/api/raclettes/{raclette['id']}")
    assert rec.payload(carol) == {"notifications": True, "raclettes": [raclette["id"]]}
    assert rec.payload(bob) == {}  # plus invité : rien à retirer


def test_friend_requests_and_profiles(app, alice, bob, carol):
    rec = Recorder(app)
    alice.post("/api/friends/requests", json={"toId": bob.user["id"]})
    assert rec.payload(bob) == {"friends": True}
    assert rec.payload(carol) == {}

    rec.clear()
    alice.patch("/api/users/me", json={"city": "Annecy"})
    assert all(rec.payload(c) == {"users": True} for c in (alice, bob, carol))  # profils publics


def test_mark_read_only_concerns_its_owner(app, alice, bob):
    raclette = create_raclette(alice, invitees=[bob])
    accept(bob, raclette["id"])
    alice.patch(f"/api/raclettes/{raclette['id']}", json={"place": "Ailleurs"})
    rec = Recorder(app)
    bob.post("/api/notifications/read-all")
    assert rec.payload(bob) == {"notifications": True}
    assert rec.payload(alice) == {}


def test_broker_coalesces_and_skips_origin():
    async def scenario():
        broker = EventBroker()
        mine = broker.subscribe("u1", "tab-1")
        other_tab = broker.subscribe("u1", "tab-2")
        stranger = broker.subscribe("u2", None)

        def burst():
            for rid in ("a", "b"):
                changes = Changes()
                changes.per_user["u1"].raclettes.add(rid)
                broker.publish(changes, origin="tab-1")

        await asyncio.get_running_loop().run_in_executor(None, burst)  # depuis un autre thread, comme une route
        await asyncio.sleep(0.05)
        assert await mine.next(0.05) is None  # écho à l'origine supprimé
        assert (await other_tab.next(0.5)).to_json() == {"raclettes": ["a", "b"]}  # deux changements, un message
        assert await stranger.next(0.05) is None
        broker.unsubscribe(other_tab)
        assert broker.subscriber_count == 2

    asyncio.run(scenario())


def test_sse_endpoint_requires_authentication(app):
    from fastapi.testclient import TestClient

    assert TestClient(app).get("/api/events").status_code == 401


def test_sse_stream_delivers_changes_end_to_end():
    app = create_app(
        Settings(database_url=TEST_DATABASE_URL, _env_file=None, sse_heartbeat_seconds=0.2, sse_max_lifetime_seconds=3)
    )
    Base.metadata.drop_all(app.state.engine)
    Base.metadata.create_all(app.state.engine)
    from fastapi.testclient import TestClient

    def register(name):
        client = TestClient(app)
        r = client.post(
            "/api/auth/register",
            json={"name": name, "city": "Lyon", "email": f"{name}@example.com", "password": "motdepasse-solide"},
        )
        client.user = r.json()
        return client

    alice, bob = register("alice"), register("bob")
    befriend(alice, bob)  # avant l'abonnement : on n'observe que la création
    lines: list[str] = []
    ready = threading.Event()

    def listen():
        with bob.stream("GET", "/api/events?clientId=tab-bob") as stream:
            for line in stream.iter_lines():
                lines.append(line)
                if line == "event: ready":
                    ready.set()

    thread = threading.Thread(target=listen, daemon=True)
    thread.start()
    assert ready.wait(5)
    raclette = create_raclette(alice, invitees=[bob])
    thread.join(10)  # le flux se referme tout seul après sse_max_lifetime_seconds
    assert not thread.is_alive()

    data = [json.loads(line[6:]) for i, line in enumerate(lines) if i and lines[i - 1] == "event: change"]
    assert data == [{"raclettes": [raclette["id"]]}]
    assert ": ping" in lines  # maintien de connexion
    assert app.state.broker.subscriber_count == 0  # abonnement nettoyé à la fermeture
    Base.metadata.drop_all(app.state.engine)
    app.state.engine.dispose()
