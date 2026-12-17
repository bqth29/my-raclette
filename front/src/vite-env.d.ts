/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Racine de l'API (défaut : `/api`, redirigé par Vite vers le serveur Python en développement). */
  readonly VITE_API_URL?: string;
}

/** Sous-ensemble utilisé de Google Identity Services (script chargé par GoogleButton). */
interface Window {
  google?: {
    accounts: {
      id: {
        initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
        renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
      };
    };
  };
}
