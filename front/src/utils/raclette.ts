import { DEFAULT_CHEESES } from '../constants/cheeses';
import type { CheeseType } from '../constants/cheeses';
import type { Consumption, InvitationStatus, Provisions, Raclette, RacletteInvitation } from '../types';

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const formatDate = (iso: string) => dateFormatter.format(new Date(`${iso}T12:00:00`));

export const formatMonthYear = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(iso));

const euroFormat = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** Formate un montant en centimes : 4250 -> « 42,50 € ». */
export const formatEuros = (cents: number) => euroFormat.format(cents / 100);

export const isUpcoming = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${iso}T00:00:00`) >= today;
};

/** L'organisateur et les invités qui ont accepté (les invitations en attente ou refusées n'en font pas partie). */
export const participantIds = (r: Raclette) => [
  r.organizerId,
  ...r.invitations.filter((i) => i.status === 'accepted').map((i) => i.userId),
];

/** Itinéraire vers une adresse : s'ouvre dans Google Maps (ou l'application de cartes du téléphone). */
export const mapsDirectionsUrl = (address: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

/** Chemin (sans origine) du lien de partage : `/rejoindre/<jeton>`. */
export const JOIN_PATH = '/rejoindre';

export const inviteUrl = (r: Raclette) => `${window.location.origin}${JOIN_PATH}/${r.joinToken}`;

/** Lien WhatsApp (application ou WhatsApp Web) avec un message prêt à envoyer. */
export const whatsappShareUrl = (r: Raclette) =>
  `https://wa.me/?text=${encodeURIComponent(
    `Rejoins-nous pour une raclette ! ${r.place}, ${formatDate(r.date)}.\nVoici le lien d'invitation : ${inviteUrl(r)}`,
  )}`;

export const invitationOf = (r: Raclette, userId: string): RacletteInvitation | undefined =>
  r.invitations.find((i) => i.userId === userId);

export const countInvitations = (r: Raclette, status: InvitationStatus) =>
  r.invitations.filter((i) => i.status === status).length;

export const INVITATION_LABELS: Record<InvitationStatus, string> = {
  pending: 'En attente',
  to_validate: 'A valider',
  accepted: 'A accepté',
  declined: 'A refusé',
};

const INVITATION_ORDER: Record<InvitationStatus, number> = { accepted: 0, to_validate: 1, pending: 2, declined: 3 };

/** Invitations triées : acceptées, à valider, en attente, puis refusées. */
export const sortedInvitations = (r: Raclette) =>
  [...r.invitations].sort((a, b) => INVITATION_ORDER[a.status] - INVITATION_ORDER[b.status]);

export const emptyConsumption = (): Consumption => ({ potatoes: 0, cheeses: {} });

/** Nombre total de tranches de fromage, toutes variétés confondues. */
export const totalSlices = (c?: Consumption) =>
  c ? Object.values(c.cheeses).reduce<number>((sum, n) => sum + n, 0) : 0;

/** Liste complète des fromages d'une raclette : ceux qui sont prévus d'abord, puis les autres. */
export const racletteCheeses = (r: Raclette): CheeseType[] => {
  const all = [...DEFAULT_CHEESES, ...r.customCheeses];
  return [...all.filter((c) => r.plannedCheeseIds.includes(c.id)), ...all.filter((c) => !r.plannedCheeseIds.includes(c.id))];
};

export const emptyProvisions = (): Provisions => ({
  cheeses: {},
  potatoesGrams: 0,
  charcuterieGrams: 0,
  vegetablesGrams: 0,
  wineBottles: 0,
  costCents: 0,
});

export const hasProvisions = (p?: Provisions) =>
  !!p &&
  (Object.keys(p.cheeses).length > 0 ||
    p.potatoesGrams > 0 ||
    p.charcuterieGrams > 0 ||
    p.vegetablesGrams > 0 ||
    p.wineBottles > 0 ||
    p.costCents > 0);

/** Additionne les provisions de plusieurs participants. */
export const sumProvisions = (list: Provisions[]): Provisions =>
  list.reduce((total, p) => {
    const cheeses = { ...total.cheeses };
    for (const [id, grams] of Object.entries(p.cheeses)) cheeses[id] = (cheeses[id] ?? 0) + grams;
    return {
      cheeses,
      potatoesGrams: total.potatoesGrams + p.potatoesGrams,
      charcuterieGrams: total.charcuterieGrams + p.charcuterieGrams,
      vegetablesGrams: total.vegetablesGrams + p.vegetablesGrams,
      wineBottles: total.wineBottles + p.wineBottles,
      costCents: total.costCents + p.costCents,
    };
  }, emptyProvisions());

/** Supprime les espaces en début/fin et réduit les espaces multiples. */
export const cleanText = (text: string) => text.trim().replace(/\s+/g, ' ');

/** Compare des noms de fromage sans tenir compte de la casse, des accents ni des espaces superflus. */
export const normalizeLabel = (label: string) =>
  label.trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const racletteTotalSlices = (r: Raclette) =>
  Object.values(r.consumptions).reduce((sum, c) => sum + totalSlices(c), 0);

/** Accord en français : 0 et 1 restent au singulier. */
export const pluralize = (n: number, singular: string, plural = `${singular}s`) =>
  `${n} ${n > 1 ? plural : singular}`;
