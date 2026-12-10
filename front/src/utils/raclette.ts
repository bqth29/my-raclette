import type { Consumption, Raclette } from '../types';

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const formatDate = (iso: string) => dateFormatter.format(new Date(`${iso}T12:00:00`));

export const formatMonthYear = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(iso));

export const isUpcoming = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${iso}T00:00:00`) >= today;
};

export const participantIds = (r: Raclette) => [r.organizerId, ...r.guestIds];

export const emptyConsumption = (): Consumption => ({ potatoes: 0, cheeses: {} });

/** Nombre total de tranches de fromage, toutes variétés confondues. */
export const totalSlices = (c?: Consumption) =>
  c ? Object.values(c.cheeses).reduce<number>((sum, n) => sum + (n ?? 0), 0) : 0;

export const racletteTotalSlices = (r: Raclette) =>
  Object.values(r.consumptions).reduce((sum, c) => sum + totalSlices(c), 0);

/** Accord en français : 0 et 1 restent au singulier. */
export const pluralize = (n: number, singular: string, plural = `${singular}s`) =>
  `${n} ${n > 1 ? plural : singular}`;
