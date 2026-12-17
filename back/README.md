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

## Connexion avec Google (facultatif)

1. [Google Cloud Console](https://console.cloud.google.com/) → *Google Auth Platform* : configurer l'écran de
   consentement, puis créer un client OAuth de type **Application Web**.
2. *Origines JavaScript autorisées* : `http://localhost` et `http://localhost:5173` (plus l'URL de production).
   Aucun URI de redirection n'est nécessaire.
3. Renseigner `GOOGLE_CLIENT_ID=…` dans `back/.env`, lancer `alembic upgrade head`, redémarrer l'API.

Le navigateur reçoit un jeton d'identité signé par Google ; l'API le vérifie puis ouvre la session habituelle.
Un compte existant avec le même email n'est lié qu'après saisie de son mot de passe (les emails saisis à
l'inscription ne sont pas vérifiés). Les comptes créés avec Google n'ont pas de mot de passe.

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
  realtime/        temps réel : suivi des changements (évènements de session SQLAlchemy) + courtier SSE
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
- **Invitations** : seuls les amis de l'organisateur (demande acceptée) peuvent être invités directement (403 sinon).
  Toute autre personne passe par le lien de partage, puis attend la validation de sa venue.
- **À prévoir avant une mise en production** : limitation du nombre de tentatives de connexion, vérification de
  l'email, réinitialisation du mot de passe, taille maximale des requêtes au niveau du reverse proxy.

## Routes (préfixe `/api`)

| Route | Rôle |
| --- | --- |
| `POST /auth/register` · `/auth/login` · `/auth/logout` · `GET /auth/me` | session |
| `GET /auth/config` · `POST /auth/google` | connexion avec Google |
| `GET /users` · `PATCH /users/me` | profils publics · mon profil (`null` = effacer) |
| `GET /friends` · `POST /friends/requests` · `/requests/{fromId}/accept` · `/decline` | amis |
| `GET /notifications` · `POST /notifications/{id}/read` · `/read-all` | notifications |
| `GET/POST /raclettes` · `GET/PATCH/DELETE /raclettes/{id}` | raclettes |
| `PUT /raclettes/{id}/invitees` · `POST …/invitation/respond` · `POST /raclettes/join` · `POST …/join-requests/{userId}/review` | invitations |
| `POST …/cheeses` · `PUT …/cheesemonger` · `PUT …/consumption` · `PUT …/provisions` | contenu de la soirée |
| `GET /events?clientId=…` | flux temps réel (Server-Sent Events), voir ci-dessous |

Les notifications sont créées par l'API quand la date, le lieu, l'adresse, l'appareil ou les provisions changent.

## Temps réel

`GET /api/events` est un flux SSE (cookie de session, comme le reste de l'API). Dès qu'une transaction est
**validée**, les évènements de session SQLAlchemy (`app/realtime/tracking.py`) déterminent qui est concerné
(organisateur et invités d'une raclette, destinataire d'une notification, parties d'une demande d'amitié ;
les profils sont publics donc tout le monde) et le courtier (`app/realtime/broker.py`) pousse un message :

```
event: change
data: {"notifications":true,"raclettes":["<id>"]}
```

Le message dit *ce qui a changé*, jamais les données : le front relit alors les routes habituelles, qui
appliquent déjà les droits d'accès (une raclette devenue invisible répond 404 et disparaît de l'écran).
Toute écriture est couverte, y compris celles qu'on ajoutera plus tard, sans appel « publier » dans les routes.

- `X-Client-Id` (identifiant d'onglet, envoyé par le front) : l'onglet à l'origine d'un changement ne reçoit pas
  son propre écho. Les autres onglets du même utilisateur, si.
- Les messages sont fusionnés par abonné (une rafale d'écritures = un message).
- `SSE_HEARTBEAT_SECONDS` (15) : commentaire de maintien de connexion. `SSE_MAX_LIFETIME_SECONDS` (600) : le flux
  est refermé et le navigateur se reconnecte, ce qui revalide la session.
- Derrière nginx : `proxy_buffering off` pour `/api/events` (l'en-tête `X-Accel-Buffering: no` suffit en général).
- **Un seul processus** : le courtier est en mémoire. Avec plusieurs workers uvicorn, remplacer
  `EventBroker.publish` par un bus partagé (PostgreSQL `LISTEN/NOTIFY`, Redis…) ; le reste ne change pas.
- Les écritures hors API (`python -m app.seed`, `psql`, Alembic) n'émettent rien : elles passent par un autre processus.

## Limites connues

- Les photos sont stockées en base (data URL, 4 Mo maximum) : à déplacer vers un stockage d'objets si elles se multiplient.
- Les commentaires ne peuvent qu'être ajoutés (pas de modification ni de suppression) : le front n'en propose pas.
- `GET /users` renvoie tous les profils (nom, ville, régimes…), comme le front le suppose pour chercher des amis et afficher les participants ;
  à restreindre aux amis / relations si la confidentialité l'exige.
