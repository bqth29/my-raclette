import { ASSUMED_STOMACH_SIZE, QUANTITIES_PER_PERSON } from '../constants/quantities';
import type { PerPersonQuantities } from '../constants/quantities';
import type { FoodCategory } from '../constants/diets';
import type { StomachSize } from '../constants/stomach';
import type { Provisions, User } from '../types';
import { excludedCategories } from './diets';

export interface QuantityEstimate {
  /** Taille retenue pour chaque participant (`assumed` si non renseignée) et ce que son régime exclut */
  people: { user: User; size: StomachSize; assumed: boolean; excludes: FoodCategory[] }[];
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
  wineBottles: list.reduce((t, q) => t + q.wineBottles, 0),
});

/** Quantités d'une personne : celles de sa taille d'estomac, moins ce que son régime exclut. */
const forPerson = (size: StomachSize, excludes: FoodCategory[]): PerPersonQuantities => {
  const base = QUANTITIES_PER_PERSON[size];
  return {
    ...base,
    cheeseGrams: excludes.includes('cheese') ? 0 : base.cheeseGrams,
    charcuterieGrams: excludes.includes('charcuterie') ? 0 : base.charcuterieGrams,
    wineBottles: excludes.includes('alcohol') ? 0 : base.wineBottles,
  };
};

/** Estime les quantités pour `participants` et les compare à ce qui est déjà prévu dans `provisions`. */
export function estimateQuantities(participants: User[], provisions: Record<string, Provisions>): QuantityEstimate {
  const people = participants.map((user) => ({
    user,
    size: user.stomachSize ?? ASSUMED_STOMACH_SIZE,
    assumed: !user.stomachSize,
    excludes: excludedCategories(user.diets),
  }));
  const planned = sum(
    participants.map((u) => {
      const p = provisions[u.id];
      return {
        cheeseGrams: p ? Object.values(p.cheeses).reduce((t, g) => t + g, 0) : 0,
        potatoesGrams: p?.potatoesGrams ?? 0,
        charcuterieGrams: p?.charcuterieGrams ?? 0,
        vegetablesGrams: p?.vegetablesGrams ?? 0,
        wineBottles: p?.wineBottles ?? 0,
      };
    }),
  );
  const needed = sum(people.map((p) => forPerson(p.size, p.excludes)));
  // On n'achète pas une fraction de bouteille.
  needed.wineBottles = Math.ceil(needed.wineBottles - 1e-9);
  return { people, needed, planned };
}

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** 450 -> « 450 g », 2400 -> « 2,4 kg ». */
export const formatQuantity = (grams: number) =>
  grams >= 1000 ? `${numberFormat.format(grams / 1000)} kg` : `${numberFormat.format(grams)} g`;
