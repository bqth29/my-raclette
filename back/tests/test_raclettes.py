from tests.conftest import FUTURE, PAST, accept, befriend, create_raclette


def _get(client, raclette_id):
    response = client.get(f"/api/raclettes/{raclette_id}")
    assert response.status_code == 200, response.text
    return response.json()


# ------------------------------------------------------------------ création et visibilité


def test_create_normalises_input(alice, bob):
    r = create_raclette(
        alice,
        invitees=[bob, bob],
        place="  Chez   Alice ",
        address="  ",
        plannedCheeseIds=["fumee", "fumee", "nature"],
        newCheeseLabels=["Morbier", " morbier ", "NATURE", "Pépère"],
    )
    assert r["place"] == "Chez Alice" and "address" not in r
    assert r["organizerId"] == alice.user["id"]
    assert r["invitations"] == [{"userId": bob.user["id"], "status": "pending"}]
    assert [c["label"] for c in r["customCheeses"]] == ["Morbier", "Pépère"]  # doublons et variétés par défaut écartés
    custom_ids = [c["id"] for c in r["customCheeses"]]
    assert sorted(r["plannedCheeseIds"]) == sorted(["fumee", "nature", *custom_ids])
    assert r["joinToken"]


def test_create_rejects_bad_input(alice):
    assert alice.post("/api/raclettes", json={"date": "pas-une-date", "place": "x"}).status_code == 422
    assert alice.post("/api/raclettes", json={"date": FUTURE, "place": "  "}).status_code == 400
    assert alice.post("/api/raclettes", json={"date": FUTURE, "place": "x", "plannedCheeseIds": ["?"]}).status_code == 400


def test_only_organizer_and_invitees_can_see_a_raclette(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob])
    assert [x["id"] for x in alice.get("/api/raclettes").json()] == [r["id"]]
    assert [x["id"] for x in bob.get("/api/raclettes").json()] == [r["id"]]
    assert carol.get("/api/raclettes").json() == []
    assert carol.get(f"/api/raclettes/{r['id']}").status_code == 404  # on ne révèle même pas qu'elle existe


def test_join_token_is_only_given_to_the_organizer(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    assert _get(alice, r["id"])["joinToken"] == r["joinToken"] != ""
    assert _get(bob, r["id"])["joinToken"] == ""


# ------------------------------------------------------------------ invitations


def test_invitation_response_is_single_use_and_participant_only(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob])
    assert carol.post(f"/api/raclettes/{r['id']}/invitation/respond", json={"accept": True}).status_code == 404
    assert alice.post(f"/api/raclettes/{r['id']}/invitation/respond", json={"accept": True}).status_code == 400

    after = accept(bob, r["id"])
    assert after["invitations"][0]["status"] == "accepted"
    assert bob.post(f"/api/raclettes/{r['id']}/invitation/respond", json={"accept": False}).status_code == 400


def test_cannot_answer_an_invitation_to_a_past_raclette(alice, bob):
    r = create_raclette(alice, invitees=[bob], date=PAST)
    response = bob.post(f"/api/raclettes/{r['id']}/invitation/respond", json={"accept": True})
    assert response.status_code == 400 and response.json()["detail"] == "Cette raclette a déjà eu lieu."


def test_share_link_flow_requires_organizer_approval(alice, bob):
    r = create_raclette(alice)
    joined = bob.post("/api/raclettes/join", json={"token": r["joinToken"]}).json()
    assert joined["invitations"] == [{"userId": bob.user["id"], "status": "pending", "viaLink": True}]
    assert joined["joinToken"] == ""

    # idempotent
    again = bob.post("/api/raclettes/join", json={"token": r["joinToken"]}).json()
    assert len(again["invitations"]) == 1

    assert accept(bob, r["id"])["invitations"][0]["status"] == "to_validate"
    review = f"/api/raclettes/{r['id']}/join-requests/{bob.user['id']}/review"
    assert bob.post(review, json={"approve": True}).status_code == 403  # pas son rôle
    approved = alice.post(review, json={"approve": True}).json()
    assert approved["invitations"][0]["status"] == "accepted"
    assert alice.post(review, json={"approve": True}).status_code == 400  # plus à valider


def test_share_link_refusal_removes_the_request(alice, bob):
    r = create_raclette(alice)
    bob.post("/api/raclettes/join", json={"token": r["joinToken"]})
    accept(bob, r["id"])
    review = f"/api/raclettes/{r['id']}/join-requests/{bob.user['id']}/review"
    assert alice.post(review, json={"approve": False}).json()["invitations"] == []


def test_invalid_or_expired_share_links(alice, bob):
    assert bob.post("/api/raclettes/join", json={"token": "nope"}).status_code == 404
    past = create_raclette(alice, date=PAST)
    assert bob.post("/api/raclettes/join", json={"token": past["joinToken"]}).status_code == 400


def test_set_invitees_keeps_answers_and_prunes_removed_guests(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob, carol])
    accept(bob, r["id"])
    bob.put(f"/api/raclettes/{r['id']}/consumption", json={"potatoes": 3, "cheeses": {"nature": 2}})
    bob.put(f"/api/raclettes/{r['id']}/provisions", json={"wineBottles": 1, "costCents": 900})
    bob.patch(f"/api/raclettes/{r['id']}", json={"appliances": {bob.user["id"]: 6}})

    assert bob.put(f"/api/raclettes/{r['id']}/invitees", json={"userIds": []}).status_code == 403

    kept = alice.put(f"/api/raclettes/{r['id']}/invitees", json={"userIds": [bob.user["id"]]}).json()
    assert [(i["userId"], i["status"]) for i in kept["invitations"]] == [(bob.user["id"], "accepted")]

    removed = alice.put(f"/api/raclettes/{r['id']}/invitees", json={"userIds": [carol.user["id"]]}).json()
    assert [i["userId"] for i in removed["invitations"]] == [carol.user["id"]]
    assert removed["consumptions"] == {} and removed["provisions"] == {} and "appliances" not in removed
    assert bob.get(f"/api/raclettes/{r['id']}").status_code == 404


def test_only_friends_can_be_invited_directly(alice, bob, carol):
    befriend(bob, alice)  # l'amitié vaut quel que soit l'auteur de la demande
    alice.post("/api/friends/requests", json={"toId": carol.user["id"]})  # en attente : pas encore amis

    body = {"date": FUTURE, "place": "Chez moi", "inviteeIds": [bob.user["id"], carol.user["id"]]}
    assert alice.post("/api/raclettes", json=body).status_code == 403
    assert alice.get("/api/raclettes").json() == []  # rien n'est créé

    r = create_raclette(alice, invitees=[bob])
    path = f"/api/raclettes/{r['id']}/invitees"
    assert alice.put(path, json={"userIds": [bob.user["id"], carol.user["id"]]}).status_code == 403
    assert [i["userId"] for i in _get(alice, r["id"])["invitations"]] == [bob.user["id"]]


def test_link_guests_who_are_not_friends_are_kept_when_editing_invitees(alice, bob, carol):
    r = create_raclette(alice)
    carol.post("/api/raclettes/join", json={"token": r["joinToken"]})
    befriend(alice, bob)

    path = f"/api/raclettes/{r['id']}/invitees"
    out = alice.put(path, json={"userIds": [carol.user["id"], bob.user["id"]]}).json()
    assert {i["userId"] for i in out["invitations"]} == {bob.user["id"], carol.user["id"]}

    # une fois retirée, elle ne peut revenir que par le lien
    alice.put(path, json={"userIds": []})
    assert alice.put(path, json={"userIds": [carol.user["id"]]}).status_code == 403


# ------------------------------------------------------------------ modification et notifications


def test_only_organizer_edits_date_place_address(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    for patch in ({"date": FUTURE}, {"place": "Ailleurs"}, {"address": "1 rue X"}):
        assert bob.patch(f"/api/raclettes/{r['id']}", json=patch).status_code == 403
    ok = alice.patch(f"/api/raclettes/{r['id']}", json={"place": " Ailleurs ", "address": "1 rue X"}).json()
    assert (ok["place"], ok["address"]) == ("Ailleurs", "1 rue X")
    assert alice.patch(f"/api/raclettes/{r['id']}", json={"address": ""}).json().get("address") is None
    assert alice.patch(f"/api/raclettes/{r['id']}", json={"place": " "}).status_code == 400
    assert alice.patch(f"/api/raclettes/{r['id']}", json={"date": None}).status_code == 400


def test_changes_notify_other_participants_only_and_dedupe(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob, carol])
    accept(bob, r["id"])  # carol reste en attente : non notifiée

    alice.patch(f"/api/raclettes/{r['id']}", json={"date": "2999-02-02"})
    alice.patch(f"/api/raclettes/{r['id']}", json={"date": "2999-03-03"})  # même type, non lu : mis à jour
    alice.patch(f"/api/raclettes/{r['id']}", json={"place": "Au chalet", "address": ""})  # adresse inchangée

    notifications = bob.get("/api/notifications").json()
    assert sorted((n["kind"], n.get("detail")) for n in notifications) == [
        ("date_changed", "2999-03-03"),
        ("place_changed", "Au chalet"),
    ]
    assert all(n["actorId"] == alice.user["id"] and not n["read"] for n in notifications)
    assert alice.get("/api/notifications").json() == [] == carol.get("/api/notifications").json()

    # lecture, puis nouvelle notification distincte
    assert bob.post(f"/api/notifications/{notifications[0]['id']}/read").json()[0]["read"] is True
    assert carol.post(f"/api/notifications/{notifications[0]['id']}/read").json() == []  # pas la sienne
    assert [n["read"] for n in bob.post("/api/notifications/read-all").json()] == [True, True]
    alice.patch(f"/api/raclettes/{r['id']}", json={"date": "2999-04-04"})
    assert len([n for n in bob.get("/api/notifications").json() if not n["read"]]) == 1


def test_appliance_and_provisions_notify(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    bob.patch(f"/api/raclettes/{r['id']}", json={"appliances": {bob.user["id"]: 8}})
    bob.put(f"/api/raclettes/{r['id']}/provisions", json={"wineBottles": 2})
    bob.put(f"/api/raclettes/{r['id']}/provisions", json={"wineBottles": 2})  # inchangé : pas de bruit
    got = {n["kind"]: n.get("detail") for n in alice.get("/api/notifications").json()}
    assert got == {"appliance_updated": "8", "provisions_updated": None}


def test_ratings_and_appliances_only_touch_the_callers_entry(alice, bob):
    r = create_raclette(alice, invitees=[bob], date=PAST)
    # Bob invité mais pas encore participant → refusé
    assert bob.patch(f"/api/raclettes/{r['id']}", json={"ratings": {}}).status_code == 403

    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    a, b = alice.user["id"], bob.user["id"]
    path = f"/api/raclettes/{r['id']}"
    # Bob essaie d'écrire la note et l'appareil d'Alice : seule sa propre entrée compte
    out = bob.patch(path, json={"ratings": {a: {"cheese": 1}, b: {"cheese": 5, "mood": 4}}, "appliances": {a: 9, b: 6}}).json()
    assert out["ratings"] == {b: {"cheese": 5, "mood": 4}}
    assert out["appliances"] == {b: 6}

    # `null` sur un critère l'efface ; tout effacer supprime la note ; l'absence efface l'appareil
    assert bob.patch(path, json={"ratings": {b: {"cheese": 5, "mood": None}}}).json()["ratings"] == {b: {"cheese": 5}}
    out = bob.patch(path, json={"ratings": {b: {"cheese": None, "mood": None}}, "appliances": {}}).json()
    assert "ratings" not in out and "appliances" not in out
    assert bob.patch(path, json={"ratings": {b: {"cheese": 6}}}).status_code == 422


def test_comments_are_appended_with_the_callers_identity(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    path = f"/api/raclettes/{r['id']}"
    first = bob.patch(path, json={"comments": [{"id": "m1", "authorId": alice.user["id"], "text": " Super soirée "}]}).json()
    assert [(c["authorId"], c["text"]) for c in first["comments"]] == [(bob.user["id"], "Super soirée")]

    existing_id = first["comments"][0]["id"]
    second = alice.patch(path, json={"comments": [{"id": existing_id, "text": "modifié"}, {"id": "m2", "text": "Merci !"}]}).json()
    assert [(c["authorId"], c["text"]) for c in second["comments"]] == [
        (bob.user["id"], "Super soirée"),
        (alice.user["id"], "Merci !"),
    ]
    assert bob.patch(path, json={"comments": [{"id": "m3", "text": "  "}]}).status_code == 400


def test_photo_is_validated_and_clearable(alice):
    r = create_raclette(alice)
    path = f"/api/raclettes/{r['id']}"
    assert alice.patch(path, json={"photo": "http://evil/x.png"}).status_code == 400
    assert alice.patch(path, json={"photo": "data:image/jpeg;base64,AAAA"}).json()["photo"].startswith("data:image/")
    assert "photo" not in alice.patch(path, json={"photo": None}).json()


def test_ids_and_organizer_cannot_be_patched(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    out = alice.patch(f"/api/raclettes/{r['id']}", json={"organizerId": bob.user["id"], "joinToken": "x", "id": "z"}).json()
    assert (out["id"], out["organizerId"], out["joinToken"]) == (r["id"], alice.user["id"], r["joinToken"])


# ------------------------------------------------------------------ contenu de la soirée


def test_consumption_roundtrip_and_replacement(alice, bob):
    r = create_raclette(alice, invitees=[bob], newCheeseLabels=["Morbier"])
    morbier = r["customCheeses"][0]["id"]
    accept(bob, r["id"])
    path = f"/api/raclettes/{r['id']}/consumption"

    saved = alice.put(path, json={"potatoes": 4, "cheeses": {"nature": 3, "fumee": 0, morbier: 2.4}}).json()
    assert saved == {"potatoes": 4, "cheeses": {"nature": 3, morbier: 2}}  # zéros écartés, entiers arrondis
    assert alice.put(path, json={"potatoes": 5, "cheeses": {"nature": 1}}).json() == {"potatoes": 5, "cheeses": {"nature": 1}}
    assert bob.put(path, json={"potatoes": 1, "cheeses": {}}).status_code == 200

    shared = _get(bob, r["id"])["consumptions"]  # visible de tous les participants
    assert shared == {
        alice.user["id"]: {"potatoes": 5, "cheeses": {"nature": 1}},
        bob.user["id"]: {"potatoes": 1, "cheeses": {}},
    }
    assert alice.put(path, json={"potatoes": -3, "cheeses": {}}).json()["potatoes"] == 0  # borné comme dans le front


def test_consumption_and_provisions_require_participation_and_known_cheeses(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob])  # Bob invité mais pas encore accepté
    base = f"/api/raclettes/{r['id']}"
    assert bob.put(f"{base}/consumption", json={"potatoes": 1, "cheeses": {}}).status_code == 403
    assert bob.put(f"{base}/provisions", json={"wineBottles": 1}).status_code == 403
    assert carol.put(f"{base}/consumption", json={"potatoes": 1, "cheeses": {}}).status_code == 404
    assert alice.put(f"{base}/consumption", json={"potatoes": 1, "cheeses": {"inconnu": 1}}).status_code == 400
    assert alice.put(f"{base}/provisions", json={"cheeses": {"inconnu": 100}}).status_code == 400


def test_provisions_replace_and_empty_provisions_are_dropped(alice, bob):
    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    path = f"/api/raclettes/{r['id']}/provisions"
    full = {"cheeses": {"nature": 300, "fumee": 0}, "potatoesGrams": 1200, "charcuterieGrams": 400,
            "vegetablesGrams": 0, "wineBottles": 2, "costCents": 4250}

    assert alice.put(path, json=full).json() == {alice.user["id"]: {**full, "cheeses": {"nature": 300}}}
    both = bob.put(path, json={"wineBottles": 1, "costCents": 500}).json()  # renvoie le tableau partagé
    assert set(both) == {alice.user["id"], bob.user["id"]}

    updated = alice.put(path, json={"cheeses": {"fumee": 100}}).json()[alice.user["id"]]
    assert updated["cheeses"] == {"fumee": 100} and updated["potatoesGrams"] == 0
    assert set(alice.put(path, json={}).json()) == {bob.user["id"]}  # plus rien apporté : ligne supprimée


def test_custom_cheese_and_cheesemonger(alice, bob, carol):
    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    base = f"/api/raclettes/{r['id']}"

    cheeses = bob.post(f"{base}/cheeses", json={"label": "  Morbier "}).json()
    assert [c["label"] for c in cheeses] == ["Morbier"]
    for duplicate in ("morbier", "NATURE", "piment d'espelette", "   "):
        assert bob.post(f"{base}/cheeses", json={"label": duplicate}).status_code == 400
    assert carol.post(f"{base}/cheeses", json={"label": "Brie"}).status_code == 404

    assert alice.put(f"{base}/cheesemonger", json={"name": "  La  Fromagerie "}).json() == {"cheesemonger": "La Fromagerie"}
    assert alice.put(f"{base}/cheesemonger", json={"name": " "}).json() == {}
    # une variété ajoutée devient utilisable
    assert bob.put(f"{base}/consumption", json={"potatoes": 1, "cheeses": {cheeses[0]["id"]: 2}}).status_code == 200


# ------------------------------------------------------------------ suppression


def test_delete_is_organizer_only_and_cascades(alice, bob, app):
    from sqlalchemy import func, select

    from app.models import Consumption, Invitation, Notification

    r = create_raclette(alice, invitees=[bob])
    accept(bob, r["id"])
    base = f"/api/raclettes/{r['id']}"
    bob.put(f"{base}/consumption", json={"potatoes": 2, "cheeses": {"nature": 2}})
    bob.put(f"{base}/provisions", json={"cheeses": {"nature": 100}, "wineBottles": 1})
    alice.patch(base, json={"place": "Ailleurs"})

    assert bob.delete(base).status_code == 403
    assert alice.delete(base).status_code == 204
    assert alice.get(base).status_code == 404 and bob.get(base).status_code == 404

    with app.state.session_factory() as db:
        for model in (Invitation, Consumption, Notification):
            assert db.scalar(select(func.count()).select_from(model)) == 0
