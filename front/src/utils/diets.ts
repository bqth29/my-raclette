import { DIETS } from '../constants/diets';
import type { Diet, FoodCategory } from '../constants/diets';
import { cleanText, normalizeLabel } from './raclette';

/** Clé de comparaison : sans casse, accents, espaces superflus, et avec une seule sorte d'apostrophe. */
const dietKey = (text: string) => normalizeLabel(text).replace(/[’‘]/g, "'");

/** Régime prédéfini correspondant à un texte (libellé ou variante reconnue), s'il y en a un. */
export const findDiet = (text: string): Diet | undefined => {
  const key = dietKey(text);
  return DIETS.find((d) => [d.label, ...d.aliases].some((a) => dietKey(a) === key));
};

/** Nettoie une liste de régimes : espaces, doublons, et libellé canonique pour les régimes prédéfinis. */
export const normalizeDiets = (diets: string[]): string[] => {
  const seen = new Set<string>();
  return diets
    .map((d) => findDiet(d)?.label ?? cleanText(d))
    .filter((d) => {
      const key = dietKey(d);
      if (!d || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

/** Catégories d'aliments exclues par l'ensemble des régimes d'une personne. */
export const excludedCategories = (diets: string[] | undefined): FoodCategory[] => [
  ...new Set((diets ?? []).flatMap((d) => findDiet(d)?.excludes ?? [])),
];
