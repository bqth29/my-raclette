import { useState } from 'react';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { FriendError } from '../../services/friendsService';
import type { User } from '../../types';

/** Actions d'amitié avec état « en cours » (anti double-clic) et retour utilisateur via `notify`. */
export function useFriendActions(notify: Notify) {
  const { sendFriendRequest, acceptFriendRequest, declineFriendRequest } = useApp();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    try {
      await action();
      notify(successMessage);
    } catch (e) {
      notify(e instanceof FriendError ? e.message : 'Une erreur est survenue, réessayez.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    send: (user: User) => run(() => sendFriendRequest(user.id), `Demande d'amitié envoyée à ${user.name}.`),
    accept: (user: User) => run(() => acceptFriendRequest(user.id), `Vous êtes maintenant amis avec ${user.name}.`),
    decline: (user: User) => run(() => declineFriendRequest(user.id), `Demande de ${user.name} refusée.`),
  };
}
