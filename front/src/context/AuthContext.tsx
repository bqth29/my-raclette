import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/authService';
import type { LoginInput, RegisterInput } from '../types';

interface AuthContextValue {
  /** Id de l'utilisateur connecté, `null` si déconnecté */
  userId: string | null;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(() => authService.getSessionUserId());

  const login = useCallback(async (input: LoginInput) => {
    setUserId(await authService.login(input));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setUserId(await authService.register(input));
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUserId(null);
  }, []);

  const value = useMemo(
    () => ({ userId, isAuthenticated: userId !== null, login, register, logout }),
    [userId, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
