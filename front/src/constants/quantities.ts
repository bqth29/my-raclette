import { DEFAULT_STOMACH_SIZE } from './stomach';
import type { StomachSize } from './stomach';

/** Ce qu'une personne mange, en grammes, pour chaque catégorie suivie dans « Qui amène quoi ? ». */
export interface PerPersonQuantities {
  cheeseGrams: number;
  potatoesGrams: number;
  charcuterieGrams: number;
  vegetablesGrams: number;
}

/**
 * Quantités par personne selon la taille d'estomac. À modifier ici pour ajuster les estimations.
 *
 * Repères trouvés sur des guides de courses pour raclette (Bonial, Fnac, Darty, Le Tribunal du Net,
 * L'Avenir, Croq'Kilos, Du Boc à l'Assiette…) pour un adulte :
 *  - fromage : 200 g en moyenne (fourchette 200–250 g, jusqu'à 300 g pour les gros appétits ;
 *    100–150 g pour une raclette légère ou un enfant) ;
 *  - pommes de terre : 250–400 g, la plupart des guides tournant autour de 300–350 g ;
 *  - charcuterie : 80 g à 200 g, le plus souvent 100–150 g ;
 *  - légumes : pas de repère unanime. Les sources donnent 200–250 g quand ils remplacent la charcuterie
 *    (raclette végétarienne) ; ici ils sont servis en accompagnement, d'où des valeurs plus basses
 *    (estimation, à ajuster à vos habitudes).
 * La taille M correspond à l'adulte « standard » des guides.
 */
export const QUANTITIES_PER_PERSON: Record<StomachSize, PerPersonQuantities> = {
  XS: { cheeseGrams: 120, potatoesGrams: 200, charcuterieGrams: 80, vegetablesGrams: 100 },
  S: { cheeseGrams: 160, potatoesGrams: 250, charcuterieGrams: 100, vegetablesGrams: 125 },
  M: { cheeseGrams: 200, potatoesGrams: 300, charcuterieGrams: 120, vegetablesGrams: 150 },
  L: { cheeseGrams: 250, potatoesGrams: 350, charcuterieGrams: 150, vegetablesGrams: 200 },
  XL: { cheeseGrams: 300, potatoesGrams: 450, charcuterieGrams: 200, vegetablesGrams: 250 },
};

/** Taille supposée pour un participant qui n'a pas renseigné la sienne. */
export const ASSUMED_STOMACH_SIZE: StomachSize = DEFAULT_STOMACH_SIZE;

/** Poids d'une tranche de fromage à raclette (les guides donnent 25 à 30 g). */
export const CHEESE_SLICE_GRAMS = 30;

/** Poids d'une pomme de terre moyenne, pour convertir les grammes en nombre de pommes de terre. */
export const POTATO_AVERAGE_GRAMS = 100;
