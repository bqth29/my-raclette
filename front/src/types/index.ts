export interface User {
  id: string;
  name: string;
  city: string;
  memberSince: string; // ISO date
}

export interface Raclette {
  id: string;
  date: string; // ISO date (YYYY-MM-DD)
  place: string;
  organizerId: string;
  guestIds: string[];
  /** Nombre de tranches mangées, par id d'utilisateur */
  slices: Record<string, number>;
}

export interface NewRacletteInput {
  date: string;
  place: string;
  guestIds: string[];
}

export type FriendshipStatus = 'self' | 'friend' | 'pending' | 'none';
