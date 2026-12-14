import { ASSUMED_STOMACH_SIZE, QUANTITIES_PER_PERSON } from '../constants/quantities';
import type { PerPersonQuantities } from '../constants/quantities';
import type { StomachSize } from '../constants/stomach';
import type { Provisions, User } from '../types';

export interface QuantityEstimate {
  /** Taille retenue pour chaque participant, `assumed` si elle n'est pas renseignée */
  people: { user: User; size: StomachSize; assumed: boolean }[];
  /** Ce qu'il faut prévoir pour toute la tablée */
  needed: PerPersonQuantities;
  /** Ce que les participants ont déjà indiqué apporter */
  planned: PerPersonQuantities;
}

const sum = (list: PerPersonQuantities[]): PerPersonQuantities => ({
  cheeseGrams: list.reduce((t, q) => t + q.cheeseGrams, 0),
  potatoesGrams: list.reduce((t, q) => t + q.potatoesGrams, 0),
  charcuterieGrams: list.reduce((t, q) => t + q.charcuterieGrams, 0),
  vegetablesGrams: list.reduce((t, q) => t + q.vegetablesGrams, 0),
});

/** Estime les quantités pour `participants` et les compare à ce qui est déjà prévu dans `provisions`. */
export function estimateQuantities(participants: User[], provisions: Record<string, Provisions>): QuantityEstimate {
  const people = participants.map((user) => ({
    user,
    size: user.stomachSize ?? ASSUMED_STOMACH_SIZE,
    assumed: !user.stomachSize,
  }));
  const planned = sum(
    participants.map((u) => {
      const p = provisions[u.id];
      return {
        cheeseGrams: p ? Object.values(p.cheeses).reduce((t, g) => t + g, 0) : 0,
        potatoesGrams: p?.potatoesGrams ?? 0,
        charcuterieGrams: p?.charcuterieGrams ?? 0,
        vegetablesGrams: p?.vegetablesGrams ?? 0,
      };
    }),
  );
  return { people, needed: sum(people.map((p) => QUANTITIES_PER_PERSON[p.size])), planned };
}

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** 450 -> « 450 g », 2400 -> « 2,4 kg ». */
export const formatQuantity = (grams: number) =>
  grams >= 1000 ? `${numberFormat.format(grams / 1000)} kg` : `${numberFormat.format(grams)} g`;
