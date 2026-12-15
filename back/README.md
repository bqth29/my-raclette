# API – Ça fond !

API REST de l'application : **FastAPI** + **SQLAlchemy 2.0** + **Alembic**. Python ≥ 3.11.

## Lancer

```bash
cd back
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"

alembic upgrade head          # crée le schéma (fichier SQLite ./raclette.db par défaut)
python -m app.seed            # (facultatif) données de démo – camille.durand@example.com / 12345!
uvicorn app.main:create_app --factory --reload      # http://localhost:8000  (docs : /docs)
```

Puis, dans `front/` : `npm install && npm run dev` (http://localhost:5173). Vite redirige `/api` vers le port 8000,
donc front et API partagent une origine et le cookie de session fonctionne sans CORS.

Tests : `pytest` · Lint : `ruff check .`

## Passer à une base serveur

Seule la variable `DATABASE_URL` change (voir `.env.example`) — aucun code à modifier :

```bash
pip install -e ".[postgres]"
export DATABASE_URL=postgresql+psycopg://raclette:secret@localhost:5432/raclette
alembic upgrade head
```

Le schéma n'utilise que des types génériques SQLAlchemy, des clés étrangères `ON DELETE CASCADE` et des contraintes
`CHECK` nommées ; les migrations utilisent le mode « batch » (nécessaire à SQLite, sans effet ailleurs).
La suite de tests peut viser une base serveur : `TEST_DATABASE_URL=postgresql+psycopg://… pytest`
(elle passe à l'identique sur SQLite et PostgreSQL 16, migration comprise).

> Les bases PostgreSQL doivent être créées en **UTF-8**.

Après toute modification de `app/models.py` : `alembic revision --autogenerate -m "…"`, relire la migration, puis
`pytest` (un test échoue si modèles et migrations divergent).

## Architecture

```
app/
  main.py          fabrique de l'application (create_app), CORS, en-têtes
  config.py        réglages lus dans l'environnement / .env
  db.py            moteur + sessions : seul endroit qui dépend du type de base
  models.py        schéma relationnel
  schemas.py       contrat JSON (camelCase) = front/src/types
  routers/         HTTP uniquement : valider l'entrée, appeler un service, valider la transaction
  services/        règles métier et droits ; ne connaissent ni HTTP ni le moteur de base
  serializers.py   ORM → schémas de réponse
  seed.py          données de démo (portées de l'ancien mockData.ts)
migrations/        Alembic
tests/             pytest (API de bout en bout sur base en mémoire)
```

Chaque route qui écrit appelle `db.commit()` ; une erreur métier (`DomainError`) annule la transaction.

## Sécurité

- **Session** : cookie `httpOnly`, `SameSite=Lax` (mettre `COOKIE_SECURE=true` derrière HTTPS). Le jeton est aléatoire ;
  seule son empreinte SHA-256 est stockée. Rien n'est gardé dans `localStorage`.
- **Mots de passe** : scrypt (bibliothèque standard), sel aléatoire. L'email inconnu et le mauvais mot de passe
  donnent la même réponse, avec le même temps de calcul.
- **Droits** : l'utilisateur qui agit vient toujours de la session, jamais d'un paramètre. Organisateur : date, lieu,
  adresse, invités, suppression. Participants : consommation, provisions, notes, commentaires, photo, appareil.
  Une raclette n'est visible que de son organisateur et de ses invités (404 sinon) ; le jeton du lien de partage
  n'est renvoyé qu'à l'organisateur.
- **À prévoir avant une mise en production** : limitation du nombre de tentatives de connexion, vérification de
  l'email, réinitialisation du mot de passe, taille maximale des requêtes au niveau du reverse proxy.

## Routes (préfixe `/api`)

| Route | Rôle |
| --- | --- |
| `POST /auth/register` · `/auth/login` · `/auth/logout` · `GET /auth/me` | session |
| `GET /users` · `PATCH /users/me` | profils publics · mon profil (`null` = effacer) |
| `GET /friends` · `POST /friends/requests` · `/requests/{fromId}/accept` · `/decline` | amis |
| `GET /notifications` · `POST /notifications/{id}/read` · `/read-all` | notifications |
| `GET/POST /raclettes` · `GET/PATCH/DELETE /raclettes/{id}` | raclettes |
| `PUT /raclettes/{id}/invitees` · `POST …/invitation/respond` · `POST /raclettes/join` · `POST …/join-requests/{userId}/review` | invitations |
| `POST …/cheeses` · `PUT …/cheesemonger` · `PUT …/consumption` · `PUT …/provisions` | contenu de la soirée |

Les notifications sont créées par l'API quand la date, le lieu, l'adresse, l'appareil ou les provisions changent.

## Limites connues

- Les photos sont stockées en base (data URL, 4 Mo maximum) : à déplacer vers un stockage d'objets si elles se multiplient.
- Les commentaires ne peuvent qu'être ajoutés (pas de modification ni de suppression) : le front n'en propose pas.
- `GET /users` renvoie tous les profils (nom, ville, régimes…), comme le front le suppose pour inviter des gens ;
  à restreindre aux amis / relations si la confidentialité l'exige.
