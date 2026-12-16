import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/authService';
import { setUnauthorizedHandler } from '../services/http';
import type { GoogleLoginInput, GooglePending, LoginInput, RegisterInput } from '../types';

interface AuthContextValue {
  /** Id de l'utilisateur connecté, `null` si déconnecté (ou si la session n'est pas encore connue) */
  userId: string | null;
  isAuthenticated: boolean;
  /** `true` tant que l'API n'a pas dit si une session existe (au chargement de la page) */
  isLoading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  /** Renvoie ce qu'il reste à demander, ou `null` si la session est ouverte. */
  loginWithGoogle: (input: GoogleLoginInput) => Promise<GooglePending | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // La session vit dans un cookie httpOnly : seule l'API peut dire si elle est encore valable.
    authService
      .me()
      .then((user) => !cancelled && setUserId(user?.id ?? null))
      .catch(() => !cancelled && setUserId(null))
      .finally(() => !cancelled && setIsLoading(false));
    // Session expirée en cours d'utilisation : retour à la page de bienvenue.
    setUnauthorizedHandler(() => setUserId(null));
    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    setUserId((await authService.login(input)).id);
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setUserId((await authService.register(input)).id);
  }, []);

  const loginWithGoogle = useCallback(async (input: GoogleLoginInput) => {
    const result = await authService.google(input);
    if ('status' in result) return result;
    setUserId(result.id);
    return null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUserId(null); // même si l'API est injoignable, on quitte l'espace privé
    }
  }, []);

  const value = useMemo(
    () => ({ userId, isAuthenticated: userId !== null, isLoading, login, register, loginWithGoogle, logout }),
    [userId, isLoading, login, register, loginWithGoogle, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
