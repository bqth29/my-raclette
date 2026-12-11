import type { User } from '../types';
import { db, respond } from './db';

export const usersService = {
  getAll: (): Promise<User[]> => respond(db.users),

  update: async (userId: string, patch: Partial<User>): Promise<User> => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('Utilisateur introuvable');
    Object.assign(user, patch);
    return respond(user, 60);
  },

  getFriendship: () =>
    respond({ friendIds: db.friendIds, sentRequestIds: db.sentRequestIds }),

  sendFriendRequest: async (toUserId: string): Promise<string[]> => {
    if (!db.sentRequestIds.includes(toUserId)) db.sentRequestIds.push(toUserId);
    return respond(db.sentRequestIds);
  },
};
