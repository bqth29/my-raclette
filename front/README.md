# Ça fond ! – carnet de raclettes

Frontend React 18 + TypeScript + Vite + MUI. Les données viennent de l'API Python (`../back`).

## Lancer
    npm install
    npm run dev      # http://localhost:5173 (l'API doit tourner sur le port 8000, voir ../back/README.md)
    npm run build

Vite redirige `/api` vers `http://localhost:8000` : front et API partagent une origine, ce qui permet au
cookie de session httpOnly de fonctionner sans CORS. Pour une API ailleurs : `VITE_API_URL=https://…/api`
(et `CORS_ORIGINS` côté API).

Compte de démo (après `python -m app.seed`) : Camille Durand, `camille.durand@example.com` / `12345!`.

## Données

Tout passe par `src/services/*`, qui appellent l'API via `src/services/http.ts`. L'utilisateur qui agit et ses droits
sont déterminés par le serveur à partir de la session : les services ne reçoivent plus d'identifiant d'acteur.
