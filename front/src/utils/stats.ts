import { DEFAULT_CHEESES } from '../constants/cheeses';
import type { Raclette } from '../types';
import { isUpcoming, normalizeLabel, participantIds, racletteCheeses, totalSlices } from './raclette';

/** Poids moyens, à ajuster selon vos habitudes. */
export const SLICE_GRAMS = 25;
export const POTATO_GRAMS = 100;

const OBJECTS = [
  { kg: 0.25, label: 'baguettes' },
  { kg: 1, label: 'briques de lait' },
  { kg: 4.5, label: 'chats bien portants' },
  { kg: 12, label: 'pneus de voiture' },
  { kg: 70, label: 'machines à laver' },
];

export const formatNumber = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Compare un poids à l'objet le plus lourd qu'il dépasse (ou aux baguettes). */
export const compareWeight = (kg: number) => {
  const object = [...OBJECTS].reverse().find((o) => kg >= o.kg) ?? OBJECTS[0];
  return `l'équivalent de ${formatNumber(kg / object.kg)} × ${object.label}`;
};

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export function userStats(raclettes: Raclette[], userId: string) {
  const past = raclettes.filter((r) => participantIds(r).includes(userId) && !isUpcoming(r.date));

  let slices = 0;
  let potatoes = 0;
  let tracked = 0; // raclettes où la consommation a été saisie
  const cheeses = new Map(DEFAULT_CHEESES.map((c) => [normalizeLabel(c.label), { label: c.label, slices: 0 }]));
  const months = new Map<string, number>();
  const buddies = new Map<string, number>();

  for (const r of past) {
    for (const id of participantIds(r)) {
      if (id !== userId) buddies.set(id, (buddies.get(id) ?? 0) + 1);
    }

    const c = r.consumptions[userId];
    if (!c || (totalSlices(c) === 0 && c.potatoes === 0)) continue;
    tracked++;
    slices += totalSlices(c);
    potatoes += c.potatoes;
    const month = r.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + totalSlices(c));

    // Regroupement par nom : un même fromage ajouté à deux soirées a deux ids différents.
    for (const { id, label } of racletteCheeses(r)) {
      const count = c.cheeses[id] ?? 0;
      if (!count) continue;
      const key = normalizeLabel(label);
      const entry = cheeses.get(key) ?? { label, slices: 0 };
      cheeses.set(key, { ...entry, slices: entry.slices + count });
    }
  }

  // Les 12 derniers mois au maximum, à partir de la première saisie, mois vides compris.
  const first = [...months.keys()].sort()[0];
  const now = new Date();
  const history = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1))
    .filter((d) => first !== undefined && monthKey(d) >= first)
    .map((date) => ({ date, slices: months.get(monthKey(date)) ?? 0 }));

  return {
    slices,
    potatoes,
    tracked,
    history,
    cheeses: [...cheeses.values()].sort((a, b) => b.slices - a.slices),
    buddies: [...buddies].sort((a, b) => b[1] - a[1]).slice(0, 3),
  };
}
