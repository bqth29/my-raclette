import { useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { connectEvents } from '../services/eventsService';
import type { ServerChange } from '../services/eventsService';
import { friendsService } from '../services/friendsService';
import { ApiError, writeState } from '../services/http';
import { notificationsService } from '../services/notificationsService';
import { raclettesService } from '../services/raclettesService';
import { usersService } from '../services/usersService';
import type { AppNotification, FriendRequest, Raclette, User } from '../types';

interface Options {
  /** Actif une fois le chargement initial terminé. */
  enabled: boolean;
  setUsers: Dispatch<SetStateAction<User[]>>;
  setRaclettes: Dispatch<SetStateAction<Raclette[]>>;
  setFriendRequests: Dispatch<SetStateAction<FriendRequest[]>>;
  setNotifications: Dispatch<SetStateAction<AppNotification[]>>;
}

/** Au-delà, relire la liste entière coûte moins cher que N requêtes. */
const MAX_INDIVIDUAL_FETCHES = 8;
const SETTLE_DELAY_MS = 150; // regroupe les rafales de messages en un seul rechargement
const BUSY_RETRY_MS = 300; // une écriture locale est en cours : on réessaie juste après
const ERROR_RETRY_MS = 3_000;
const MAX_ERROR_RETRIES = 5;
const MIN_RESYNC_GAP_MS = 10_000;

type Batch = ServerChange & { all?: boolean };

const isEmpty = (b: Batch) => !(b.all || b.notifications || b.friends || b.users || b.raclettes?.length);

function merge(into: Batch, from: Batch): Batch {
  return {
    all: into.all || from.all || undefined,
    notifications: into.notifications || from.notifications,
    friends: into.friends || from.friends,
    users: into.users || from.users,
    raclettes: [...new Set([...(into.raclettes ?? []), ...(from.raclettes ?? [])])],
  };
}

/**
 * Garde l'état de l'application à jour quand les données changent côté serveur (autre utilisateur, autre
 * onglet) : le serveur pousse *ce qui a changé*, on relit uniquement cela par les routes habituelles.
 */
export function useRealtimeSync({ enabled, setUsers, setRaclettes, setFriendRequests, setNotifications }: Options) {
  useEffect(() => {
    if (!enabled) return;

    let disposed = false;
    let pending: Batch = {};
    let timer: number | undefined;
    let errorRetries = 0;
    let lastFullSync = 0;

    const schedule = (delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void run(), delay);
    };

    const enqueue = (batch: Batch) => {
      pending = merge(pending, batch);
      schedule(SETTLE_DELAY_MS);
    };

    const fullSync = () => {
      lastFullSync = Date.now();
      enqueue({ all: true });
    };

    /** Lit ce qui a changé et renvoie la fonction qui l'applique (appliquer = après la vérification des écritures). */
    async function fetchBatch(batch: Batch): Promise<() => void> {
      const ids = batch.raclettes ?? [];
      const wholeList = batch.all || ids.length > MAX_INDIVIDUAL_FETCHES;
      const [users, friends, notifications, list, single] = await Promise.all([
        batch.all || batch.users ? usersService.getAll() : undefined,
        batch.all || batch.friends ? friendsService.getForUser() : undefined,
        batch.all || batch.notifications ? notificationsService.getForUser() : undefined,
        wholeList ? raclettesService.getAll() : undefined,
        !wholeList && ids.length
          ? Promise.all(
              ids.map(async (id) => {
                try {
                  return [id, await raclettesService.get(id)] as const;
                } catch (e) {
                  if (e instanceof ApiError && e.status === 404) return [id, null] as const; // disparue ou plus visible
                  throw e;
                }
              }),
            )
          : undefined,
      ]);

      return () => {
        if (users) setUsers(users);
        if (friends) setFriendRequests(friends);
        if (notifications) setNotifications(notifications);
        if (list) setRaclettes(list);
        if (single) {
          const updates = new Map(single);
          setRaclettes((prev) => {
            const next = prev.flatMap((r) => (updates.has(r.id) ? (updates.get(r.id) ? [updates.get(r.id)!] : []) : [r]));
            const known = new Set(prev.map((r) => r.id));
            for (const [id, raclette] of updates) if (raclette && !known.has(id)) next.push(raclette);
            return next;
          });
        }
      };
    }

    async function run() {
      const batch = pending;
      pending = {};
      if (isEmpty(batch) || disposed) return;

      const before = writeState();
      try {
        const apply = await fetchBatch(batch);
        const after = writeState();
        // Une écriture locale a démarré, est en cours ou s'est terminée pendant la lecture : ce qu'on a lu peut
        // être plus ancien que l'état de l'écran. On jette et on relit une fois l'écriture terminée.
        if (before.inFlight > 0 || after.inFlight > 0 || after.epoch !== before.epoch) {
          pending = merge(pending, batch);
          schedule(BUSY_RETRY_MS);
          return;
        }
        if (!disposed) apply();
        errorRetries = 0;
      } catch {
        if (errorRetries++ < MAX_ERROR_RETRIES) {
          pending = merge(pending, batch);
          schedule(ERROR_RETRY_MS);
        }
      }
    }

    const disconnect = connectEvents({ onReady: fullSync, onChange: enqueue });

    // Ordinateur sorti de veille, réseau revenu : la connexion a pu mourir sans qu'on le sache.
    const resyncIfStale = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFullSync > MIN_RESYNC_GAP_MS) fullSync();
    };
    document.addEventListener('visibilitychange', resyncIfStale);
    window.addEventListener('online', resyncIfStale);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      disconnect();
      document.removeEventListener('visibilitychange', resyncIfStale);
      window.removeEventListener('online', resyncIfStale);
    };
  }, [enabled, setUsers, setRaclettes, setFriendRequests, setNotifications]);
}
