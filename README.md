# my-raclette
Une petite app fort peu piquée des hanetons pour des soirées raclettes inoubliables

- `front/` : application React + TypeScript + Vite + MUI
- `back/` : API Python (FastAPI + SQLAlchemy), base SQLite par défaut, PostgreSQL & co. via `DATABASE_URL`

## Démarrage rapide

```bash
# terminal 1 – API (http://localhost:8000)
cd back && python -m venv .venv && source .venv/bin/activate && pip install -e ".[dev]"
alembic upgrade head && python -m app.seed
uvicorn app.main:create_app --factory --reload

# terminal 2 – front (http://localhost:5173)
cd front && npm install && npm run dev
```

Compte de démo : `camille.durand@example.com` / `12345!`. Détails : [back/README.md](back/README.md).
