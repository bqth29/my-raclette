import type { FriendRequest, FriendshipStatus } from '../types';

/** L'autre utilisateur d'une relation, du point de vue de `me` */
export const otherParty = (r: FriendRequest, me: string) => (r.fromId === me ? r.toId : r.fromId);

export function getFriendshipStatus(requests: FriendRequest[], me: string, other: string): FriendshipStatus {
  if (me === other) return 'self';
  const r = requests.find((x) => otherParty(x, me) === other);
  if (!r) return 'none';
  if (r.status === 'accepted') return 'friend';
  return r.fromId === me ? 'sent' : 'received';
}
