/** Taille d'estomac : de l'appétit d'oiseau au ventre sans fond. */
export const STOMACH_SIZES = [
  { value: 'XS', label: "Appétit d'oiseau", description: 'Quelques tranches et le tour est joué.' },
  { value: 'S', label: 'Petit appétit', description: 'Mange léger, laisse volontiers la dernière tranche.' },
  { value: 'M', label: 'Appétit moyen', description: 'Dans la moyenne de la tablée.' },
  { value: 'L', label: 'Bon coup de fourchette', description: 'Se ressert sans hésiter.' },
  { value: 'XL', label: 'Ventre sans fond', description: 'Prévoyez du fromage en plus.' },
] as const;

export type StomachSize = (typeof STOMACH_SIZES)[number]['value'];

export const stomachInfo = (size: StomachSize) => STOMACH_SIZES.find((s) => s.value === size)!;

/** Taille supposée quand elle n'est pas renseignée. */
export const DEFAULT_STOMACH_SIZE: StomachSize = 'M';
