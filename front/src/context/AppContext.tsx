import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { CURRENT_USER_ID } from '../data/mockData';
import { raclettesService } from '../services/raclettesService';
import { usersService } from '../services/usersService';
import type { FriendshipStatus, NewRacletteInput, Raclette, User } from '../types';

interface AppContextValue {
  currentUser: User;
  users: User[];
  raclettes: Raclette[];
  getUser: (id: string) => User | undefined;
  getRaclette: (id: string) => Raclette | undefined;
  getFriendshipStatus: (userId: string) => FriendshipStatus;
  addRaclette: (input: NewRacletteInput) => Promise<Raclette>;
  setSlices: (racletteId: string, count: number) => Promise<void>;
  sendFriendRequest: (userId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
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

  const currentUser = users.find((u) => u.id === CURRENT_USER_ID);

  const addRaclette = useCallback(async (input: NewRacletteInput) => {
    const created = await raclettesService.create(input, CURRENT_USER_ID);
    setRaclettes((prev) => [...prev, created]);
    return created;
  }, []);

  const setSlices = useCallback(async (racletteId: string, count: number) => {
    const updated = await raclettesService.setSlices(racletteId, CURRENT_USER_ID, count);
    setRaclettes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }, []);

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
        id === CURRENT_USER_ID
          ? 'self'
          : friendIds.includes(id)
            ? 'friend'
            : sentRequestIds.includes(id)
              ? 'pending'
              : 'none',
      addRaclette,
      setSlices,
      sendFriendRequest,
    };
  }, [currentUser, users, raclettes, friendIds, sentRequestIds, addRaclette, setSlices, sendFriendRequest]);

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
