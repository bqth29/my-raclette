import type { CheeseType } from '../constants/cheeses';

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
  /** Variétés ajoutées par les participants, visibles par tous pour cette raclette */
  customCheeses: CheeseType[];
  /** Ids des fromages prévus pour la soirée (variétés par défaut ou ajoutées) */
  plannedCheeseIds: string[];
  /** Fromager où le fromage a été acheté (facultatif) */
  cheesemonger?: string;
}

export interface Consumption {
  potatoes: number;
  /** Nombre de tranches par variété (clé : id d'une variété par défaut ou ajoutée) */
  cheeses: Record<string, number>;
}

export interface NewRacletteInput {
  date: string;
  place: string;
  guestIds: string[];
  /** Ids des variétés par défaut prévues */
  plannedCheeseIds: string[];
  /** Noms de nouvelles variétés, absentes de la liste par défaut (ajoutées à la raclette) */
  newCheeseLabels: string[];
}

export type FriendshipStatus = 'self' | 'friend' | 'pending' | 'none';
