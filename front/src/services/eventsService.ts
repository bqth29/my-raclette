import { API_URL, CLIENT_ID } from './http';

/** Ce que le serveur dit avoir changé pour l'utilisateur (jamais les données elles-mêmes). */
export interface ServerChange {
  notifications?: true;
  friends?: true;
  users?: true;
  /** Ids des raclettes à relire (une 404 signifie qu'elle a disparu pour cet utilisateur). */
  raclettes?: string[];
}

interface Handlers {
  /** Flux (re)connecté et abonnement actif : les changements survenus pendant une coupure sont perdus, on recharge tout. */
  onReady: () => void;
  onChange: (change: ServerChange) => void;
}

/**
 * Flux Server-Sent Events de l'API (`back/app/routers/events.py`). Renvoie la fonction qui le ferme.
 *
 * Le navigateur se reconnecte seul après une coupure. Si le serveur refuse la connexion (session expirée,
 * erreur 5xx), `EventSource` abandonne : on réessaie alors nous-mêmes avec un délai croissant.
 */
export function connectEvents({ onReady, onChange }: Handlers): () => void {
  let source: EventSource | null = null;
  let timer: number | undefined;
  let attempts = 0;
  let closed = false;

  const open = () => {
    const es = new EventSource(`${API_URL}/events?clientId=${encodeURIComponent(CLIENT_ID)}`, { withCredentials: true });
    source = es;
    es.addEventListener('ready', () => {
      attempts = 0;
      onReady();
    });
    es.addEventListener('change', (event) => {
      try {
        onChange(JSON.parse((event as MessageEvent<string>).data) as ServerChange);
      } catch {
        // message illisible : le prochain rechargement complet rattrapera
      }
    });
    es.onerror = () => {
      if (closed || es.readyState !== EventSource.CLOSED) return; // CONNECTING : le navigateur réessaie
      es.close();
      timer = window.setTimeout(open, Math.min(30_000, 1_000 * 2 ** attempts++));
    };
  };

  open();
  return () => {
    closed = true;
    window.clearTimeout(timer);
    source?.close();
  };
}
