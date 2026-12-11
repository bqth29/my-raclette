import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { raclettesService } from '../services/raclettesService';
import { usersService } from '../services/usersService';
import type { Consumption, FriendshipStatus, NewRacletteInput, Provisions, Raclette, User } from '../types';

interface AppContextValue {
  currentUser: User;
  users: User[];
  raclettes: Raclette[];
  getUser: (id: string) => User | undefined;
  getRaclette: (id: string) => Raclette | undefined;
  getFriendshipStatus: (userId: string) => FriendshipStatus;
  addRaclette: (input: NewRacletteInput) => Promise<Raclette>;
  setConsumption: (racletteId: string, consumption: Consumption) => Promise<void>;
  addCheese: (racletteId: string, label: string) => Promise<void>;
  setCheesemonger: (racletteId: string, name: string) => Promise<void>;
  setProvisions: (racletteId: string, provisions: Provisions) => Promise<void>;
  sendFriendRequest: (userId: string) => Promise<void>;
  updateRaclette: (racletteId: string, patch: Partial<Raclette>) => Promise<void>;
  removeRaclette: (racletteId: string) => Promise<void>;
  updateProfile: (patch: Partial<User>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [raclettes, setRaclettes] = useState<Raclette[]>([]);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [sentRequestIds, setSentRequestIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([usersService.getAll(), raclettesService.getAll(), usersService.getFriendship()]).then(
      ([u, r, f]) => {
        setUsers(u);
        setRaclettes(r);
        setFriendIds(f.friendIds);
        setSentRequestIds(f.sentRequestIds);
        setReady(true);
      },
    );
  }, []);

  const currentUser = users.find((u) => u.id === userId);

  const addRaclette = useCallback(async (input: NewRacletteInput) => {
    const created = await raclettesService.create(input, userId);
    setRaclettes((prev) => [...prev, created]);
    return created;
  }, [userId]);

  const setConsumption = useCallback(async (racletteId: string, consumption: Consumption) => {
    // Mise à jour optimiste : l'interface réagit tout de suite, même en cas de clics rapides.
    setRaclettes((prev) =>
      prev.map((r) =>
        r.id === racletteId ? { ...r, consumptions: { ...r.consumptions, [userId]: consumption } } : r,
      ),
    );
    await raclettesService.setConsumption(racletteId, userId, consumption);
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
    const all = await raclettesService.setProvisions(racletteId, userId, provisions);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? { ...r, provisions: all } : r)));
  }, [userId]);

  const updateRaclette = useCallback(async (racletteId: string, patch: Partial<Raclette>) => {
    const updated = await raclettesService.update(racletteId, patch);
    setRaclettes((prev) => prev.map((r) => (r.id === racletteId ? updated : r)));
  }, []);

  const removeRaclette = useCallback(async (racletteId: string) => {
    await raclettesService.remove(racletteId);
    setRaclettes((prev) => prev.filter((r) => r.id !== racletteId));
  }, []);

  const updateProfile = useCallback(async (patch: Partial<User>) => {
    const updated = await usersService.update(userId, patch);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  }, [userId]);

  const sendFriendRequest = useCallback(async (userId: string) => {
    setSentRequestIds(await usersService.sendFriendRequest(userId));
  }, []);

  const value = useMemo<AppContextValue | null>(() => {
    if (!currentUser) return null;
    return {
      currentUser,
      users,
      raclettes,
      getUser: (id) => users.find((u) => u.id === id),
      getRaclette: (id) => raclettes.find((r) => r.id === id),
      getFriendshipStatus: (id) =>
        id === userId
          ? 'self'
          : friendIds.includes(id)
            ? 'friend'
            : sentRequestIds.includes(id)
              ? 'pending'
              : 'none',
      addRaclette,
      setConsumption,
      addCheese,
      setCheesemonger,
      setProvisions,
      sendFriendRequest,
      updateRaclette,
      removeRaclette,
      updateProfile,
    };
  }, [userId, currentUser, users, raclettes, friendIds, sentRequestIds, addRaclette, setConsumption, addCheese, setCheesemonger, setProvisions, sendFriendRequest, updateRaclette, removeRaclette, updateProfile]);

  if (!ready || !value) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress aria-label="Chargement" />
      </Box>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return ctx;
}
