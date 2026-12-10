import type { Raclette } from '../types';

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

export const totalSlices = (r: Raclette) =>
  Object.values(r.slices).reduce((sum, n) => sum + n, 0);
