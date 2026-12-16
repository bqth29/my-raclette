/**
 * Client HTTP minimal de l'API (`back/`). En développement, Vite redirige `/api` vers le serveur Python
 * (voir vite.config.ts) : front et API partagent la même origine, et le cookie de session reste simple.
 * Pour une API sur un autre domaine : `VITE_API_URL=https://api.example.com/api` (et CORS_ORIGINS côté API).
 */
export const API_URL = import.meta.env.VITE_API_URL ?? '/api';

/**
 * Identifiant de cet onglet. Envoyé avec chaque requête (`X-Client-Id`) et à l'ouverture du flux temps réel :
 * le serveur ne renvoie pas à un onglet l'écho de ses propres changements, déjà visibles dans sa réponse.
 */
export const CLIENT_ID: string =
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

// Écritures en cours. Un rechargement poussé par le serveur ne doit jamais écraser une écriture plus récente
// (mise à jour optimiste, réponse d'un PATCH…) : le temps réel compare ces compteurs avant d'appliquer.
const writes = { inFlight: 0, epoch: 0 };
export const writeState = () => ({ ...writes });

export const GENERIC_ERROR = 'Une erreur est survenue, réessayez.';

/** Réponse d'erreur de l'API, ou serveur injoignable (`status` = 0). */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type ErrorClass = new (message: string) => Error;

interface RequestOptions {
  body?: unknown;
  /**
   * Erreur « métier » levée pour les refus attendus (4xx avec un message destiné à l'utilisateur),
   * afin que l'interface puisse afficher ce message tel quel.
   */
  errorClass?: ErrorClass;
}

let onUnauthorized: (() => void) | null = null;

/** Appelé quand l'API répond 401 hors des routes `/auth` : la session a expiré ou a été révoquée. */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

// `undefined` devient `null` : une propriété « effacée » côté interface (ex. `stomachSize: undefined`) doit
// atteindre l'API, alors que JSON.stringify la supprimerait. L'API lit `null` comme « effacer ».
const serialize = (body: unknown) => JSON.stringify(body, (_key, value) => (value === undefined ? null : value));

export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const isWrite = method !== 'GET';
  if (isWrite) {
    writes.inFlight++;
    writes.epoch++;
  }
  try {
    return await send<T>(method, path, options);
  } finally {
    if (isWrite) {
      writes.inFlight--;
      writes.epoch++;
    }
  }
}

async function send<T>(method: string, path: string, { body, errorClass }: RequestOptions): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: { 'X-Client-Id': CLIENT_ID, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : serialize(body),
    });
  } catch {
    throw new ApiError('Serveur injoignable, réessayez dans un instant.', 0);
  }

  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = (payload as { detail?: unknown } | null)?.detail;
    // Les erreurs de validation (422) renvoient une liste : on n'affiche pas ce jargon à l'utilisateur.
    const message = typeof detail === 'string' ? detail : GENERIC_ERROR;
    if (response.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
    if (errorClass && response.status >= 400 && response.status < 500 && typeof detail === 'string') {
      throw new errorClass(message);
    }
    throw new ApiError(message, response.status);
  }
  return payload as T;
}
