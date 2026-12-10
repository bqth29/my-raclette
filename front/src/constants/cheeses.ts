export interface CheeseType {
  id: string;
  label: string;
}

/** Variétés proposées par défaut pour toutes les raclettes. */
export const DEFAULT_CHEESES: readonly CheeseType[] = [
  { id: 'nature', label: 'Nature' },
  { id: 'fumee', label: 'Fumée' },
  { id: 'poivre', label: 'Poivre' },
  { id: 'piment-espelette', label: "Piment d'Espelette" },
  { id: 'ail-des-ours', label: 'Ail des ours' },
];
