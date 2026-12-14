import { useState } from 'react';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { InvitationError } from '../../services/raclettesService';
import type { Raclette } from '../../types';
import { formatDate, invitationOf } from '../../utils/raclette';

/** Réponse à une invitation, avec état « en cours » (anti double-clic) et retour utilisateur via `notify`. */
export function useInvitationActions(notify: Notify) {
  const { respondToInvitation, currentUser, getUser } = useApp();
  const [busy, setBusy] = useState(false);

  const run = async (raclette: Raclette, accept: boolean) => {
    setBusy(true);
    try {
      const needsApproval = accept && invitationOf(raclette, currentUser.id)?.viaLink;
      await respondToInvitation(raclette.id, accept);
      if (needsApproval) {
        const organizer = getUser(raclette.organizerId);
        notify(`Demande envoyée : ${organizer ? organizer.name : "l'organisateur"} doit valider votre venue.`);
      } else {
        notify(
          accept
            ? `Invitation acceptée : ${raclette.place}, ${formatDate(raclette.date)}.`
            : `Invitation refusée : ${raclette.place}.`,
        );
      }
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
