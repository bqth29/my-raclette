/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Racine de l'API (défaut : `/api`, redirigé par Vite vers le serveur Python en développement). */
  readonly VITE_API_URL?: string;
}
