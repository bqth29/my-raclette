import type { GoogleLoginInput, GooglePending, LoginInput, RegisterInput, User } from '../types';
import { ApiError, request } from './http';

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Authentification par cookie de session httpOnly, posé par l'API : le navigateur le renvoie tout seul
 * et le JavaScript de la page ne peut ni le lire ni le voler (rien n'est gardé dans localStorage).
 */
export const authService = {
  /** Utilisateur de la session en cours, ou `null` si personne n'est connecté. */
  me: async (): Promise<User | null> => {
    try {
      return await request<User>('GET', '/auth/me');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null;
      throw e;
    }
  },

  login: (input: LoginInput): Promise<User> => request<User>('POST', '/auth/login', { body: input, errorClass: AuthError }),

  register: (input: RegisterInput): Promise<User> =>
    request<User>('POST', '/auth/register', { body: input, errorClass: AuthError }),

  config: (): Promise<{ googleClientId?: string }> => request('GET', '/auth/config'),

  google: (input: GoogleLoginInput): Promise<User | GooglePending> =>
    request<User | GooglePending>('POST', '/auth/google', { body: input, errorClass: AuthError }),

  logout: (): Promise<void> => request<void>('POST', '/auth/logout'),
};
