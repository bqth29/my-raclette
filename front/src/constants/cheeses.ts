/** Variétés de fromage à raclette proposées dans le suivi de consommation. */
export const CHEESE_TYPES = [
  { id: 'nature', label: 'Nature' },
  { id: 'fumee', label: 'Fumée' },
  { id: 'poivre', label: 'Poivre' },
  { id: 'piment-espelette', label: "Piment d'Espelette" },
  { id: 'ail-des-ours', label: 'Ail des ours' },
] as const;

export type CheeseTypeId = (typeof CHEESE_TYPES)[number]['id'];
