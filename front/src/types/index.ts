import type { CheeseType } from '../constants/cheeses';

export interface User {
  id: string;
  name: string;
  city: string;
  memberSince: string; // ISO date
  preferences?: string;
  constraints?: string;
  appliance?: { brand: string; pans: number };
}

export interface Raclette {
  id: string;
  date: string; // ISO date (YYYY-MM-DD)
  place: string;
  organizerId: string;
  /**
   * Invitations envoyées par l'organisateur. Seuls l'organisateur et les invités qui ont accepté
   * sont des participants (voir `participantIds`).
   */
  invitations: RacletteInvitation[];
  /** Ce que chaque participant a mangé, par id d'utilisateur */
  consumptions: Record<string, Consumption>;
  /** Variétés ajoutées par les participants, visibles par tous pour cette raclette */
  customCheeses: CheeseType[];
  /** Ids des fromages prévus pour la soirée (variétés par défaut ou ajoutées) */
  plannedCheeseIds: string[];
  /** Fromager où le fromage a été acheté (facultatif) */
  cheesemonger?: string;
  /** Ce que chaque participant apporte, par id d'utilisateur */
  provisions: Record<string, Provisions>;
  /** Notes sur 5, par id d'utilisateur */
  ratings?: Record<string, { cheese?: number; mood?: number }>;
  comments?: { id: string; authorId: string; text: string }[];
  /** Photo de groupe (data URL) */
  photo?: string;
  /** Nombre de poêlons de l'appareil apporté, par id d'utilisateur */
  appliances?: Record<string, number>;
}

export type InvitationStatus = 'pending' | 'accepted' | 'declined';

export interface RacletteInvitation {
  userId: string;
  status: InvitationStatus;
}

/** Champs modifiables d'une raclette. Les invitations passent par leurs propres actions (envoi, réponse). */
export type RacletteUpdate = Partial<Omit<Raclette, 'id' | 'organizerId' | 'invitations'>>;

export interface Consumption {
  potatoes: number;
  /** Nombre de tranches par variété (clé : id d'une variété par défaut ou ajoutée) */
  cheeses: Record<string, number>;
}

export interface NewRacletteInput {
  date: string;
  place: string;
  /** Personnes à inviter : elles recevront une invitation à accepter ou refuser */
  inviteeIds: string[];
  /** Ids des variétés par défaut prévues */
  plannedCheeseIds: string[];
  /** Noms de nouvelles variétés, absentes de la liste par défaut (ajoutées à la raclette) */
  newCheeseLabels: string[];
}

/** Ce qu'un participant apporte pour la soirée (quantités à 0 = rien) */
export interface Provisions {
  /** Grammes par variété de fromage (clé : id de la variété) */
  cheeses: Record<string, number>;
  potatoesGrams: number;
  charcuterieGrams: number;
  vegetablesGrams: number;
  wineBottles: number;
  /** Coût total payé par le participant, en centimes d'euro */
  costCents: number;
}

/**
 * Relation entre l'utilisateur connecté et un autre utilisateur :
 * `sent` = demande envoyée par moi, `received` = demande qu'il/elle m'a envoyée.
 */
export type FriendshipStatus = 'self' | 'friend' | 'sent' | 'received' | 'none';

export type FriendRequestStatus = 'pending' | 'accepted';

/** Une relation entre deux utilisateurs (au plus une par paire). Un refus supprime la demande. */
export interface FriendRequest {
  id: string;
  fromId: string;
  toId: string;
  status: FriendRequestStatus;
  createdAt: string; // ISO date
}

/** Une demande avec l'autre utilisateur concerné, déjà résolu */
export interface FriendRequestEntry {
  request: FriendRequest;
  user: User;
}

/** Identifiants d'un compte (mock : dans une vraie API, le mot de passe n'est jamais stocké ni renvoyé en clair). */
export interface AccountCredentials {
  userId: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  city: string;
}
