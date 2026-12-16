import type { CheeseType } from '../constants/cheeses';
import type { Consumption, NewRacletteInput, Provisions, Raclette, RacletteUpdate } from '../types';
import { request } from './http';

export class InvitationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvitationError';
  }
}

const invitation = { errorClass: InvitationError };
const path = (racletteId: string, suffix = '') => `/raclettes/${encodeURIComponent(racletteId)}${suffix}`;

// Les changements de consommation partent en rafale (clics rapides sur +/−). Envoyés en parallèle, ils
// pourraient arriver dans le désordre et laisser l'ancienne valeur en base : on les envoie l'un après l'autre.
let consumptionQueue: Promise<unknown> = Promise.resolve();

/**
 * Raclettes, via l'API. L'utilisateur qui agit est déduit de la session par le serveur, qui contrôle aussi
 * les droits (organisateur, participant…) : ce service ne fait que transporter les demandes.
 */
export const raclettesService = {
  /** Raclettes organisées par l'utilisateur ou auxquelles il est invité. */
  getAll: (): Promise<Raclette[]> => request<Raclette[]>('GET', '/raclettes'),

  /** Une raclette, ou une erreur 404 si elle n'existe plus ou n'est plus visible de l'utilisateur. */
  get: (racletteId: string): Promise<Raclette> => request<Raclette>('GET', path(racletteId)),

  create: (input: NewRacletteInput): Promise<Raclette> => request<Raclette>('POST', '/raclettes', { body: input }),

  update: (racletteId: string, patch: RacletteUpdate): Promise<Raclette> =>
    request<Raclette>('PATCH', path(racletteId), { body: patch }),

  /** Remplace la liste des invités (organisateur uniquement). */
  setInvitees: (racletteId: string, userIds: string[]): Promise<Raclette> =>
    request<Raclette>('PUT', path(racletteId, '/invitees'), { ...invitation, body: { userIds } }),

  /** Réponse de l'invité à sa propre invitation. Possible une seule fois, avant la raclette. */
  respondToInvitation: (racletteId: string, accept: boolean): Promise<Raclette> =>
    request<Raclette>('POST', path(racletteId, '/invitation/respond'), { ...invitation, body: { accept } }),

  /** Ouverture du lien de partage : la personne est invitée (en attente de réponse). */
  joinViaLink: (token: string): Promise<Raclette> =>
    request<Raclette>('POST', '/raclettes/join', { ...invitation, body: { token } }),

  /** Organisateur : valide ou refuse une venue arrivée par le lien de partage. */
  reviewJoinRequest: (racletteId: string, userId: string, approve: boolean): Promise<Raclette> =>
    request<Raclette>('POST', path(racletteId, `/join-requests/${encodeURIComponent(userId)}/review`), {
      ...invitation,
      body: { approve },
    }),

  remove: (racletteId: string): Promise<void> => request<void>('DELETE', path(racletteId)),

  addCheese: (racletteId: string, label: string): Promise<CheeseType[]> =>
    request<CheeseType[]>('POST', path(racletteId, '/cheeses'), { body: { label } }),

  setCheesemonger: async (racletteId: string, name: string): Promise<string | undefined> => {
    const result = await request<{ cheesemonger?: string }>('PUT', path(racletteId, '/cheesemonger'), { body: { name } });
    return result.cheesemonger;
  },

  /** Enregistre ce que l'utilisateur apporte et renvoie les provisions de tous les participants. */
  setProvisions: (racletteId: string, provisions: Provisions): Promise<Record<string, Provisions>> =>
    request<Record<string, Provisions>>('PUT', path(racletteId, '/provisions'), { body: provisions }),

  setConsumption: (racletteId: string, consumption: Consumption): Promise<Consumption> => {
    const run = consumptionQueue.then(() =>
      request<Consumption>('PUT', path(racletteId, '/consumption'), { body: consumption }),
    );
    consumptionQueue = run.catch(() => undefined); // une erreur ne bloque pas les envois suivants
    return run;
  },
};
