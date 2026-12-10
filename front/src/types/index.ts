import type { CheeseTypeId } from '../constants/cheeses';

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
  /** Ce que chaque participant a mangé, par id d'utilisateur */
  consumptions: Record<string, Consumption>;
}

export interface Consumption {
  potatoes: number;
  /** Nombre de tranches par variété de fromage */
  cheeses: Partial<Record<CheeseTypeId, number>>;
}

export interface NewRacletteInput {
  date: string;
  place: string;
  guestIds: string[];
}

export type FriendshipStatus = 'self' | 'friend' | 'pending' | 'none';
