/** Catégories d'aliments qu'un régime peut exclure de l'estimation des quantités. */
export type FoodCategory = 'cheese' | 'charcuterie' | 'alcohol';

export interface Diet {
  /** Libellé affiché et enregistré sur le profil */
  label: string;
  /** Autres écritures reconnues quand quelqu'un saisit son régime à la main */
  aliases: readonly string[];
  /** Ce que ce régime retire de l'estimation des quantités */
  excludes: readonly FoodCategory[];
}

/** Régimes proposés par défaut. Pour en ajouter un, ou changer ce qu'il exclut, c'est ici. */
export const DIETS: readonly Diet[] = [
  { label: 'Végétarien.ne', aliases: ['végétarien', 'végétarienne', 'végétarien(ne)', 'vegetarian'], excludes: ['charcuterie'] },
  { label: 'Végan.e', aliases: ['végan', 'végane', 'vegan', 'végétalien', 'végétalienne'], excludes: ['charcuterie', 'cheese'] },
  { label: 'Pas de porc', aliases: ['sans porc'], excludes: ['charcuterie'] },
  { label: "Pas d'alcool", aliases: ['sans alcool'], excludes: ['alcohol'] },
];
