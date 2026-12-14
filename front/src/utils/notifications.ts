import type { AppNotification, Raclette } from '../types';
import { formatDate, pluralize } from './raclette';

/** Phrase affichée pour une notification. `raclette` est absente si elle a été supprimée depuis. */
export function describeNotification(n: AppNotification, actorName: string, raclette?: Raclette): string {
  const place = raclette ? `« ${raclette.place} »` : 'une raclette supprimée';
  switch (n.kind) {
    case 'date_changed':
      return `${actorName} a déplacé la raclette ${place} au ${n.detail ? formatDate(n.detail) : 'une nouvelle date'}.`;
    case 'place_changed':
      return `${actorName} a changé le lieu de la raclette du ${raclette ? formatDate(raclette.date) : 'jour'} : ${n.detail}.`;
    case 'address_changed':
      return n.detail
        ? `${actorName} a changé l'adresse de ${place} : ${n.detail}.`
        : `${actorName} a retiré l'adresse de ${place}.`;
    case 'provisions_updated':
      return `${actorName} a mis à jour ses provisions pour ${place}.`;
    case 'appliance_updated': {
      const pans = Number(n.detail);
      return pans > 0
        ? `${actorName} apporte un appareil de ${pluralize(pans, 'poêlon')} pour ${place}.`
        : `${actorName} a retiré son appareil de ${place}.`;
    }
  }
}

const relativeFormat = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

/** « à l'instant », « il y a 5 minutes », « hier »… */
export function formatRelativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "à l'instant";
  if (abs < 3600) return relativeFormat.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return relativeFormat.format(Math.round(seconds / 3600), 'hour');
  return relativeFormat.format(Math.round(seconds / 86400), 'day');
}
