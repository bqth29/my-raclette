import type { FriendRequest } from '../types';
import { db, respond } from './db';

export class FriendError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FriendError';
  }
}

const between = (r: FriendRequest, a: string, b: string) =>
  (r.fromId === a && r.toId === b) || (r.fromId === b && r.toId === a);

/** Toutes les relations (amitiés et demandes en attente) qui concernent un utilisateur */
const forUser = (userId: string) => db.friendRequests.filter((r) => r.fromId === userId || r.toId === userId);

const findPending = (fromId: string, toId: string) =>
  db.friendRequests.find((r) => r.fromId === fromId && r.toId === toId && r.status === 'pending');

/**
 * Service d'amis factice. Chaque méthode reçoit l'utilisateur qui agit (`actorId`) et vérifie
 * qu'il en a le droit : une vraie API le déduirait de la session, jamais du client.
 */
export const friendsService = {
  getForUser: (userId: string): Promise<FriendRequest[]> => respond(forUser(userId)),

  /** Envoie une demande. Idempotent : sans effet si une demande ou une amitié existe déjà. */
  send: async (actorId: string, toId: string): Promise<FriendRequest[]> => {
    if (actorId === toId) throw new FriendError('Vous ne pouvez pas vous ajouter vous-même.');
    if (!db.users.some((u) => u.id === toId)) throw new FriendError('Utilisateur introuvable.');

    const existing = db.friendRequests.find((r) => between(r, actorId, toId));
    if (!existing) {
      db.friendRequests.push({
        id: crypto.randomUUID(),
        fromId: actorId,
        toId,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      });
    } else if (existing.status === 'pending' && existing.toId === actorId) {
      // Demandes croisées : l'autre personne nous avait déjà écrit, on accepte directement.
      existing.status = 'accepted';
    }
    return respond(forUser(actorId), 120);
  },

  /** Accepte la demande envoyée par `fromId` à l'utilisateur courant. */
  accept: async (actorId: string, fromId: string): Promise<FriendRequest[]> => {
    const request = findPending(fromId, actorId);
    if (!request) throw new FriendError("Cette demande n'existe plus.");
    request.status = 'accepted';
    return respond(forUser(actorId), 120);
  },

  /** Refuse la demande envoyée par `fromId` : elle est supprimée (l'expéditeur pourra la renouveler). */
  decline: async (actorId: string, fromId: string): Promise<FriendRequest[]> => {
    const request = findPending(fromId, actorId);
    if (!request) throw new FriendError("Cette demande n'existe plus.");
    db.friendRequests.splice(db.friendRequests.indexOf(request), 1);
    return respond(forUser(actorId), 120);
  },
};
