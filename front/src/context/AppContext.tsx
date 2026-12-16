import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { FullScreenLoader } from '../components/common';
import { raclettesService } from '../services/raclettesService';
import { friendsService } from '../services/friendsService';
import { usersService } from '../services/usersService';
import { notificationsService } from '../services/notificationsService';
import { useRealtimeSync } from './useRealtimeSync';
import { GENERIC_ERROR } from '../services/http';
import { getFriendshipStatus, otherParty } from '../utils/friends';
import { invitationOf, isUpcoming } from '../utils/raclette';
import type { AppNotification, Consumption, FriendRequest, FriendRequestEntry, FriendshipStatus, JoinRequestEntry, NewRacletteInput, Provisions, Raclette, RacletteUpdate, User } from '../types';

interface AppContextValue {
  currentUser: User;
  users: User[];
  raclettes: Raclette[];
  /** Raclettes à venir auxquelles l'utilisateur connecté est invité et n'a pas encore répondu */
  pendingInvitations: Raclette[];
  /** Personnes arrivées par le lien de partage d'une de mes raclettes à venir, que je dois valider */
  pendingJoinRequests: JoinRequestEntry[];
  getUser: (id: string) => User | undefined;
  getRaclette: (id: string) => Raclette | undefined;
  /** Amis de l'utilisateur connecté, par ordre alphabétique */
  friends: User[];
  /** Demandes d'amitié que l'utilisateur connecté doit accepter ou refuser */
  receivedRequests: FriendRequestEntry[];
  /** Demandes envoyées par l'utilisateur connecté, en attente de réponse */
  sentRequests: FriendRequestEntry[];
  getFriendshipStatus: (userId: string) => FriendshipStatus;
  /** Notifications de l'utilisateur connecté, les plus récentes d'abord */
  notifications: AppNotification[];
  /** Recharge les notifications à la demande (elles arrivent déjà en direct, voir `useRealtimeSync`) */
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addRaclette: (input: NewRacletteInput) => Promise<Raclette>;
  setConsumption: (racletteId: string, consumption: Consumption) => Promise<void>;
  addCheese: (racletteId: string, label: string) => Promise<void>;
  setCheesemonger: (racletteId: string, name: string) => Promise<void>;
  setProvisions: (racletteId: string, provisions: Provisions) => Promise<void>;
  sendFriendRequest: (userId: string) => Promise<void>;
  acceptFriendRequest: (fromUserId: string) => Promise<void>;
  declineFriendRequest: (fromUserId: string) => Promise<void>;
  updateRaclette: (racletteId: string, patch: RacletteUpdate) => Promise<void>;
  respondToInvitation: (racletteId: string, accept: boolean) => Promise<void>;
  /** Ouverture d'un lien de partage : invite l'utilisateur connecté et renvoie la raclette */
  joinViaLink: (token: string) => Promise<Raclette>;
  /** Organisateur : valide ou refuse la venue d'une personne arrivée par le lien */
  reviewJoinRequest: (racletteId: string, userId: string, approve: boolean) => Promise<void>;
  /** Organisateur : remplace la liste des invités (les nouveaux reçoivent une invitation) */
  setInvitees: (racletteId: string, userIds: string[]) => Promise<void>;
  removeRaclette: (racletteId: string) => Promise<void>;
  updateProfile: (patch: Partial<User>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [raclettes, setRaclettes] = useState<Raclette[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      usersService.getAll(),
      raclettesService.getAll(),
      friendsService.getForUser(),
      notificationsService.getForUser(),
    ]).then(
      ([u, r, f, n]) => {
        setUsers(u);
        setRaclettes(r);
        setFriendRequests(f);
        setNotifications(n);
        setReady(true);
      },
      (e: unknown) => setLoadError(e instanceof Error ? e.message : GENERIC_ERROR),
    );
  }, [userId]);

  // Les changements faits ailleurs (autres utilisateurs, autres onglets) arrivent sans recharger la page.
  useRealtimeSync({ enabled: ready, setUsers, setRaclettes, setFriendRequests, setNotifications });

  const currentUser = users.find((u) => u.id === userId);

  const addRaclette = useCallback(async (input: NewRacletteInput) => {
    const created = await raclettesService.create(input);
    setRaclettes((prev) => [...prev, created]);
    return created;
  }, []);

  const setConsumption = useCallback(async (racletteId: string, consumption: Consumption) => {
    // Mise à jour optimiste : l'interface réagit tout de suite, même en cas de clics rapides.
    setRaclettes((prev) =>
      prev.map((r) =>
        r.id === racletteId ? { ...r, consumptions: { ...r.consumptions, [userId]: consumption } } : r,
      ),
    );
    try {
      await raclettesService.setConsumption(racletteId, consumption);
    } catch (e) {
      // L'enregistrement a échoué : on ré-affiche ce que le serveur a réellement, puis on signale l'erreur.
      await raclettesService.getAll().then(setRaclettes, () => undefined);
      throw e;
    }
  }, [userId]);

  const addCheese = useCallback(async (racletteId: string, label: string) => {
    const customCheeses = await raclettesService.addCheese(racletteId, label);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? { ...r, customCheeses } : r)));
  }, []);

  const setCheesemonger = useCallback(async (racletteId: string, name: string) => {
    const cheesemonger = await raclettesService.setCheesemonger(racletteId, name);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? { ...r, cheesemonger } : r)));
  }, []);

  const setProvisions = useCallback(async (racletteId: string, provisions: Provisions) => {
    const all = await raclettesService.setProvisions(racletteId, provisions);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? { ...r, provisions: all } : r)));
  }, []);

  const updateRaclette = useCallback(async (racletteId: string, patch: RacletteUpdate) => {
    const updated = await raclettesService.update(racletteId, patch);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? updated : r)));
  }, []);

  const respondToInvitation = useCallback(
    async (racletteId: string, accept: boolean) => {
      const updated = await raclettesService.respondToInvitation(racletteId, accept);
      setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? updated : r)));
    },
    [],
  );

  const joinViaLink = useCallback(
    async (token: string) => {
      const updated = await raclettesService.joinViaLink(token);
      setRaclettes((prev) => (prev.some((r) => r.id === updated.id) ? prev.map((r) => (r.id === updated.id ? updated : r)) : [...prev, updated]));
      return updated;
    },
    [],
  );

  const reviewJoinRequest = useCallback(
    async (racletteId: string, requesterId: string, approve: boolean) => {
      const updated = await raclettesService.reviewJoinRequest(racletteId, requesterId, approve);
      setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? updated : r)));
    },
    [],
  );

  const setInvitees = useCallback(
    async (racletteId: string, userIds: string[]) => {
      const updated = await raclettesService.setInvitees(racletteId, userIds);
      setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? updated : r)));
    },
    [],
  );

  const removeRaclette = useCallback(async (racletteId: string) => {
    await raclettesService.remove(racletteId);
    setRaclettes((prev) => prev.filter((r) => r.id !== racletteId));
  }, []);

  const updateProfile = useCallback(async (patch: Partial<User>) => {
    const updated = await usersService.update(patch);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  }, []);

  const refreshNotifications = useCallback(
    async () => setNotifications(await notificationsService.getForUser()),
    [],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => setNotifications(await notificationsService.markRead(notificationId)),
    [],
  );

  const markAllNotificationsRead = useCallback(
    async () => setNotifications(await notificationsService.markAllRead()),
    [],
  );

  const sendFriendRequest = useCallback(
    async (toUserId: string) => setFriendRequests(await friendsService.send(toUserId)),
    [],
  );

  const acceptFriendRequest = useCallback(
    async (fromUserId: string) => setFriendRequests(await friendsService.accept(fromUserId)),
    [],
  );

  const declineFriendRequest = useCallback(
    async (fromUserId: string) => setFriendRequests(await friendsService.decline(fromUserId)),
    [],
  );

  const value = useMemo<AppContextValue | null>(() => {
    if (!currentUser) return null;

    const entries = (status: 'accepted' | 'pending', direction?: 'from' | 'to'): FriendRequestEntry[] =>
      friendRequests.flatMap((request) => {
        if (request.status !== status) return [];
        if (direction === 'from' && request.fromId !== userId) return [];
        if (direction === 'to' && request.toId !== userId) return [];
        const user = users.find((u) => u.id === otherParty(request, userId));
        return user ? [{ request, user }] : [];
      });

    return {
      currentUser,
      users,
      raclettes,
      pendingInvitations: raclettes
        .filter((r) => isUpcoming(r.date) && invitationOf(r, userId)?.status === 'pending')
        .sort((a, b) => a.date.localeCompare(b.date)),
      pendingJoinRequests: raclettes
        .filter((r) => r.organizerId === userId && isUpcoming(r.date))
        .sort((a, b) => a.date.localeCompare(b.date))
        .flatMap((raclette) =>
          raclette.invitations
            .filter((i) => i.status === 'to_validate')
            .flatMap((i) => {
              const user = users.find((u) => u.id === i.userId);
              return user ? [{ raclette, user }] : [];
            }),
        ),
      getUser: (id) => users.find((u) => u.id === id),
      getRaclette: (id) => raclettes.find((r) => r.id === id),
      friends: entries('accepted')
        .map((e) => e.user)
        .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
      receivedRequests: entries('pending', 'to'),
      sentRequests: entries('pending', 'from'),
      getFriendshipStatus: (id) => getFriendshipStatus(friendRequests, userId, id),
      notifications,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      addRaclette,
      setConsumption,
      addCheese,
      setCheesemonger,
      setProvisions,
      sendFriendRequest,
      acceptFriendRequest,
      declineFriendRequest,
      updateRaclette,
      respondToInvitation,
      joinViaLink,
      reviewJoinRequest,
      setInvitees,
      removeRaclette,
      updateProfile,
    };
  }, [userId, currentUser, users, raclettes, friendRequests, notifications, refreshNotifications, markNotificationRead, markAllNotificationsRead, addRaclette, setConsumption, addCheese, setCheesemonger, setProvisions, sendFriendRequest, acceptFriendRequest, declineFriendRequest, updateRaclette, respondToInvitation, joinViaLink, reviewJoinRequest, setInvitees, removeRaclette, updateProfile]);

  if (loadError) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', gap: 2, minHeight: '100vh', p: 3, alignContent: 'center' }}>
        <Alert severity="error">{loadError}</Alert>
        <Button variant="contained" onClick={() => window.location.reload()}>
          Réessayer
        </Button>
      </Box>
    );
  }

  if (!ready || !value) return <FullScreenLoader />;

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return ctx;
}
