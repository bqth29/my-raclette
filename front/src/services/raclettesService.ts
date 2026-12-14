import { DEFAULT_CHEESES } from '../constants/cheeses';
import type { CheeseType } from '../constants/cheeses';
import type { Consumption, NewRacletteInput, Provisions, Raclette, RacletteUpdate } from '../types';
import { cleanText, hasProvisions, invitationOf, isUpcoming, normalizeLabel, participantIds, racletteCheeses } from '../utils/raclette';
import { db, respond } from './db';
import { notifyParticipants } from './notificationsService';

/** Crée une variété ajoutée, ou renvoie null si le nom est vide ou déjà présent. */
const buildCustomCheese = (label: string, existing: readonly CheeseType[], salt = 0): CheeseType | null => {
  const clean = cleanText(label);
  if (!clean || existing.some((c) => normalizeLabel(c.label) === normalizeLabel(clean))) return null;
  return { id: `custom-${Date.now().toString(36)}${salt}`, label: clean };
};

export class InvitationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvitationError';
  }
}

/** Ids valides à inviter : sans doublon, sans l'organisateur, et qui existent. */
const validInviteeIds = (ids: string[], organizerId: string) =>
  [...new Set(ids)].filter((id) => id !== organizerId && db.users.some((u) => u.id === id));

/** Une personne qui n'est plus participante ne doit plus compter dans les totaux ni les remboursements. */
const pruneNonParticipants = (raclette: Raclette) => {
  const ids = participantIds(raclette);
  for (const record of [raclette.consumptions, raclette.provisions, raclette.ratings ?? {}, raclette.appliances ?? {}]) {
    for (const id of Object.keys(record)) if (!ids.includes(id)) delete record[id];
  }
};

export const raclettesService = {
  getAll: (): Promise<Raclette[]> => respond(db.raclettes),

  create: async (input: NewRacletteInput, organizerId: string): Promise<Raclette> => {
    // Les nouvelles variétés sont ajoutées à la raclette comme depuis la page "Ma raclette".
    const customCheeses: CheeseType[] = [];
    input.newCheeseLabels.forEach((label, i) => {
      const cheese = buildCustomCheese(label, [...DEFAULT_CHEESES, ...customCheeses], i);
      if (cheese) customCheeses.push(cheese);
    });
    const raclette: Raclette = {
      id: `r${Date.now()}`,
      date: input.date,
      place: input.place,
      ...(cleanText(input.address ?? '') ? { address: cleanText(input.address ?? '') } : {}),
      organizerId,
      joinToken: crypto.randomUUID().replace(/-/g, ''),
      invitations: validInviteeIds(input.inviteeIds, organizerId).map((userId) => ({ userId, status: 'pending' })),
      consumptions: {},
      provisions: {},
      customCheeses,
      plannedCheeseIds: [...input.plannedCheeseIds, ...customCheeses.map((c) => c.id)],
    };
    db.raclettes.push(raclette);
    return respond(raclette);
  },

  update: async (actorId: string, racletteId: string, patch: RacletteUpdate): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const before = { date: raclette.date, place: raclette.place, address: raclette.address ?? '', appliances: JSON.stringify(raclette.appliances ?? {}) };
    Object.assign(raclette, patch);
    if ('address' in patch) {
      const address = cleanText(patch.address ?? '');
      if (address) raclette.address = address;
      else delete raclette.address;
    }
    // Les participants sont prévenus de ce qui change leur soirée (pas des photos ni des commentaires).
    if (patch.date && patch.date !== before.date) notifyParticipants(raclette, actorId, 'date_changed', patch.date);
    if (patch.place && patch.place !== before.place) notifyParticipants(raclette, actorId, 'place_changed', patch.place);
    if ('address' in patch && (raclette.address ?? '') !== before.address) {
      notifyParticipants(raclette, actorId, 'address_changed', raclette.address ?? '');
    }
    if (patch.appliances && JSON.stringify(patch.appliances) !== before.appliances) {
      notifyParticipants(raclette, actorId, 'appliance_updated', String(patch.appliances[actorId] ?? 0));
    }
    return respond(raclette, 60);
  },

  /**
   * Remplace la liste des invités (organisateur uniquement). Les personnes déjà invitées gardent leur
   * réponse, les nouvelles reçoivent une invitation en attente, les retirées perdent leur invitation.
   */
  setInvitees: async (actorId: string, racletteId: string, userIds: string[]): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    if (raclette.organizerId !== actorId) throw new InvitationError("Seul l'organisateur peut modifier les invités.");
    raclette.invitations = validInviteeIds(userIds, raclette.organizerId).map(
      (userId) => raclette.invitations.find((i) => i.userId === userId) ?? { userId, status: 'pending' },
    );
    pruneNonParticipants(raclette);
    return respond(raclette, 60);
  },

  /** Réponse de l'invité (`actorId`) à sa propre invitation. Possible une seule fois, avant la raclette. */
  respondToInvitation: async (actorId: string, racletteId: string, accept: boolean): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const invitation = raclette.invitations.find((i) => i.userId === actorId);
    if (!invitation || invitation.status !== 'pending') throw new InvitationError("Cette invitation n'est plus en attente.");
    if (!isUpcoming(raclette.date)) throw new InvitationError('Cette raclette a déjà eu lieu.');
    // Arrivé par le lien de partage : l'organisateur doit encore valider avant qu'il devienne participant.
    invitation.status = !accept ? 'declined' : invitation.viaLink ? 'to_validate' : 'accepted';
    return respond(raclette, 60);
  },

  /**
   * Ouverture du lien de partage par `actorId` : la personne est invitée (en attente de réponse).
   * Sans effet si elle est déjà l'organisateur ou déjà invitée, quelle que soit sa réponse.
   */
  joinViaLink: async (actorId: string, token: string): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.joinToken === token);
    if (!raclette) throw new InvitationError("Ce lien d'invitation n'est pas valide.");
    if (raclette.organizerId === actorId || invitationOf(raclette, actorId)) return respond(raclette, 60);
    if (!isUpcoming(raclette.date)) throw new InvitationError('Cette raclette a déjà eu lieu.');
    raclette.invitations.push({ userId: actorId, status: 'pending', viaLink: true });
    return respond(raclette, 60);
  },

  /** Organisateur : valide (la personne devient participante) ou refuse (la demande disparaît) une venue à valider. */
  reviewJoinRequest: async (actorId: string, racletteId: string, userId: string, approve: boolean): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    if (raclette.organizerId !== actorId) throw new InvitationError("Seul l'organisateur peut valider une venue.");
    const invitation = invitationOf(raclette, userId);
    if (!invitation || invitation.status !== 'to_validate') throw new InvitationError("Cette demande n'est plus à valider.");
    if (approve) invitation.status = 'accepted';
    else raclette.invitations = raclette.invitations.filter((i) => i.userId !== userId);
    return respond(raclette, 60);
  },

  remove: async (racletteId: string): Promise<void> => {
    db.raclettes = db.raclettes.filter((r) => r.id !== racletteId);
    db.notifications = db.notifications.filter((n) => n.racletteId !== racletteId);
    return respond(undefined, 60);
  },

  addCheese: async (racletteId: string, label: string): Promise<CheeseType[]> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const cheese = buildCustomCheese(label, racletteCheeses(raclette));
    if (!cheese) throw new Error('Fromage invalide ou déjà présent');
    raclette.customCheeses.push(cheese);
    return respond(raclette.customCheeses, 60);
  },

  setCheesemonger: async (racletteId: string, name: string): Promise<string | undefined> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const clean = cleanText(name);
    if (clean) raclette.cheesemonger = clean;
    else delete raclette.cheesemonger;
    return respond(raclette.cheesemonger, 60);
  },

  setProvisions: async (
    racletteId: string,
    userId: string,
    provisions: Provisions,
  ): Promise<Record<string, Provisions>> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const clean = (n: number) => Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
    const next: Provisions = {
      cheeses: Object.fromEntries(
        Object.entries(provisions.cheeses)
          .map(([id, grams]): [string, number] => [id, clean(grams)])
          .filter(([, grams]) => grams > 0),
      ),
      potatoesGrams: clean(provisions.potatoesGrams),
      charcuterieGrams: clean(provisions.charcuterieGrams),
      vegetablesGrams: clean(provisions.vegetablesGrams),
      wineBottles: clean(provisions.wineBottles),
      costCents: clean(provisions.costCents),
    };
    const changed = JSON.stringify(raclette.provisions[userId] ?? null) !== JSON.stringify(hasProvisions(next) ? next : null);
    if (hasProvisions(next)) raclette.provisions[userId] = next;
    else delete raclette.provisions[userId];
    if (changed) notifyParticipants(raclette, userId, 'provisions_updated');
    // On renvoie les provisions de tous les participants : le tableau est partagé.
    return respond(raclette.provisions, 60);
  },

  setConsumption: async (racletteId: string, userId: string, consumption: Consumption): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    raclette.consumptions[userId] = consumption;
    return respond(raclette, 60);
  },
};
