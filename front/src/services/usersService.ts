import type { User } from '../types';
import { db, respond } from './db';

export const usersService = {
  getAll: (): Promise<User[]> => respond(db.users),

  getFriendship: () =>
    respond({ friendIds: db.friendIds, sentRequestIds: db.sentRequestIds }),

  sendFriendRequest: async (toUserId: string): Promise<string[]> => {
    if (!db.sentRequestIds.includes(toUserId)) db.sentRequestIds.push(toUserId);
    return respond(db.sentRequestIds);
  },
};
