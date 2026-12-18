import { useOutletContext } from 'react-router-dom';

/** Actions exposées par `AppLayout` aux pages qu'il affiche (via `<Outlet context />`). */
export interface LayoutContext {
  /** Ouvre la modale « Ajouter une raclette » (partagée avec le bouton « + » de la barre mobile). */
  openCreateRaclette: () => void;
}

export const useLayoutContext = () => useOutletContext<LayoutContext>();
