import { useState } from 'react';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { InvitationError } from '../../services/raclettesService';
import type { Raclette } from '../../types';
import { formatDate } from '../../utils/raclette';

/** Réponse à une invitation, avec état « en cours » (anti double-clic) et retour utilisateur via `notify`. */
export function useInvitationActions(notify: Notify) {
  const { respondToInvitation } = useApp();
  const [busy, setBusy] = useState(false);

  const run = async (raclette: Raclette, accept: boolean) => {
    setBusy(true);
    try {
      await respondToInvitation(raclette.id, accept);
      notify(
        accept
          ? `Invitation acceptée : ${raclette.place}, ${formatDate(raclette.date)}.`
          : `Invitation refusée : ${raclette.place}.`,
      );
    } catch (e) {
      notify(e instanceof InvitationError ? e.message : 'Une erreur est survenue, réessayez.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    accept: (raclette: Raclette) => run(raclette, true),
    decline: (raclette: Raclette) => run(raclette, false),
  };
}
