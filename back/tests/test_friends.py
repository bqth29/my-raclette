def _statuses(client):
    return {(r["fromId"], r["toId"]): r["status"] for r in client.get("/api/friends").json()}


def test_request_accept_flow(alice, bob):
    a, b = alice.user["id"], bob.user["id"]
    assert alice.post("/api/friends/requests", json={"toId": b}).status_code == 200
    assert _statuses(alice) == {(a, b): "pending"} == _statuses(bob)

    # idempotent
    alice.post("/api/friends/requests", json={"toId": b})
    assert len(alice.get("/api/friends").json()) == 1

    # l'expéditeur ne peut pas accepter sa propre demande
    assert alice.post(f"/api/friends/requests/{a}/accept").status_code == 404
    assert bob.post(f"/api/friends/requests/{a}/accept").status_code == 200
    assert _statuses(alice) == {(a, b): "accepted"}


def test_crossed_requests_become_friendship(alice, bob):
    a, b = alice.user["id"], bob.user["id"]
    alice.post("/api/friends/requests", json={"toId": b})
    bob.post("/api/friends/requests", json={"toId": a})
    assert _statuses(bob) == {(a, b): "accepted"}


def test_decline_deletes_so_it_can_be_renewed(alice, bob):
    a, b = alice.user["id"], bob.user["id"]
    alice.post("/api/friends/requests", json={"toId": b})
    assert bob.post(f"/api/friends/requests/{a}/decline").json() == []
    assert alice.post("/api/friends/requests", json={"toId": b}).status_code == 200
    assert _statuses(alice) == {(a, b): "pending"}


def test_invalid_requests(alice):
    assert alice.post("/api/friends/requests", json={"toId": alice.user["id"]}).status_code == 400
    assert alice.post("/api/friends/requests", json={"toId": "inconnu"}).status_code == 404
    assert alice.post("/api/friends/requests/inconnu/accept").status_code == 404


def test_third_parties_do_not_see_relationships(alice, bob, carol):
    alice.post("/api/friends/requests", json={"toId": bob.user["id"]})
    assert carol.get("/api/friends").json() == []
