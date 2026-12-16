import type { CheeseType } from '../constants/cheeses';

import type { StomachSize } from '../constants/stomach';

export interface User {
  id: string;
  name: string;
  city: string;
  memberSince: string; // ISO date
  /** Préférences et contraintes alimentaires (régimes prédéfinis ou saisis librement) */
  diets?: string[];
  /** Appétit à table, de XS à XL */
  stomachSize?: StomachSize;
  appliance?: { brand: string; pans: number };
}

export interface Raclette {
  id: string;
  date: string; // ISO date (YYYY-MM-DD)
  place: string;
  /** Adresse postale (facultative), ouvrable dans une application de cartes */
  address?: string;
  organizerId: string;
  /**
   * Invitations envoyées par l'organisateur ou créées par le lien de partage. Seuls l'organisateur
   * et les invités acceptés sont des participants (voir `participantIds`).
   */
  invitations: RacletteInvitation[];
  /** Jeton unique du lien de partage (`/rejoindre/<jeton>`), réservé à l'organisateur */
  joinToken: string;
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

/**
 * `pending` : invité, n'a pas encore répondu. `to_validate` : a accepté en arrivant par le lien de partage,
 * l'organisateur doit encore valider sa venue. `accepted` : participant. `declined` : a refusé.
 */
export type InvitationStatus = 'pending' | 'to_validate' | 'accepted' | 'declined';

export interface RacletteInvitation {
  userId: string;
  status: InvitationStatus;
  /** Invitation créée par le lien de partage : accepter la place en `to_validate` au lieu de `accepted` */
  viaLink?: boolean;
}

/** Demande de participation à valider par l'organisateur */
export interface JoinRequestEntry {
  raclette: Raclette;
  user: User;
}

/** Ce qui s'est passé sur une raclette et mérite d'être signalé à ses participants. */
export type NotificationKind = 'date_changed' | 'place_changed' | 'address_changed' | 'provisions_updated' | 'appliance_updated';

/** Notification de l'application (nommée ainsi pour ne pas masquer le `Notification` du navigateur). */
export interface AppNotification {
  id: string;
  /** Destinataire */
  userId: string;
  racletteId: string;
  /** Personne à l'origine du changement */
  actorId: string;
  kind: NotificationKind;
  /** Précision : nouvelle date (ISO), nouveau lieu, ou nombre de poêlons (0 = appareil retiré) */
  detail?: string;
  createdAt: string; // ISO datetime
  read: boolean;
}

/**
 * Champs modifiables d'une raclette par `PATCH /raclettes/:id` (le reste a ses propres routes : invitations,
 * fromage, fromager, provisions, consommation). Date, lieu, adresse et fromages prévus : organisateur uniquement.
 * Pour `ratings` et `appliances`, le serveur ne retient que l'entrée de l'utilisateur connecté ; pour
 * `comments`, il ajoute les commentaires nouveaux (l'auteur est toujours l'utilisateur connecté).
 */
export type RacletteUpdate = Partial<
  Pick<Raclette, 'date' | 'place' | 'address' | 'plannedCheeseIds' | 'photo' | 'ratings' | 'comments' | 'appliances'>
>;

export interface Consumption {
  potatoes: number;
  /** Nombre de tranches par variété (clé : id d'une variété par défaut ou ajoutée) */
  cheeses: Record<string, number>;
}

export interface NewRacletteInput {
  date: string;
  place: string;
  address?: string;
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

export interface LoginInput {
  email: string;
  password: string;
}

export interface GoogleLoginInput {
  /** Jeton d'identité remis par Google */
  credential: string;
  city?: string;
  password?: string;
}

/** Google a authentifié la personne, mais l'API a besoin d'une information de plus. */
export interface GooglePending {
  status: 'city_required' | 'password_required';
  email: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  city: string;
}
