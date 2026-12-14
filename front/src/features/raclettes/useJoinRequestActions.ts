import { useState } from 'react';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { InvitationError } from '../../services/raclettesService';
import type { JoinRequestEntry } from '../../types';

/** Validation (ou refus) par l'organisateur d'une venue demandée via le lien de partage. */
export function useJoinRequestActions(notify: Notify) {
  const { reviewJoinRequest } = useApp();
  const [busy, setBusy] = useState(false);

  const run = async ({ raclette, user }: JoinRequestEntry, approve: boolean) => {
    setBusy(true);
    try {
      await reviewJoinRequest(raclette.id, user.id, approve);
      notify(approve ? `${user.name} participe à « ${raclette.place} ».` : `La demande de ${user.name} a été refusée.`);
    } catch (e) {
      notify(e instanceof InvitationError ? e.message : 'Une erreur est survenue, réessayez.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    approve: (entry: JoinRequestEntry) => run(entry, true),
    refuse: (entry: JoinRequestEntry) => run(entry, false),
  };
}
