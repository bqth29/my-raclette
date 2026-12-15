import type { FriendRequest } from '../types';
import { request } from './http';

export class FriendError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FriendError';
  }
}

const opts = { errorClass: FriendError };

/** Amis de l'utilisateur connecté (déduit de la session par l'API). Chaque méthode renvoie ses relations à jour. */
export const friendsService = {
  getForUser: (): Promise<FriendRequest[]> => request<FriendRequest[]>('GET', '/friends'),

  /** Envoie une demande. Idempotent : sans effet si une demande ou une amitié existe déjà. */
  send: (toId: string): Promise<FriendRequest[]> => request('POST', '/friends/requests', { ...opts, body: { toId } }),

  /** Accepte la demande envoyée par `fromId` à l'utilisateur connecté. */
  accept: (fromId: string): Promise<FriendRequest[]> =>
    request('POST', `/friends/requests/${encodeURIComponent(fromId)}/accept`, opts),

  /** Refuse la demande envoyée par `fromId` : elle est supprimée (l'expéditeur pourra la renouveler). */
  decline: (fromId: string): Promise<FriendRequest[]> =>
    request('POST', `/friends/requests/${encodeURIComponent(fromId)}/decline`, opts),
};
