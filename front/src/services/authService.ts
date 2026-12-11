import type { LoginInput, RegisterInput } from '../types';
import { db, respond } from './db';

const SESSION_KEY = 'raclette.session';

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

// Le stockage peut être indisponible (navigation privée, quota…) : on ne plante jamais.
const readSession = (): string | null => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};
const writeSession = (userId: string | null) => {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignoré */
  }
};

/**
 * Service d'authentification factice.
 * À remplacer par l'API : POST /auth/login, /auth/register, /auth/logout, GET /auth/me,
 * avec un cookie de session httpOnly plutôt qu'un identifiant stocké dans localStorage.
 */
export const authService = {
  /** Session restaurée au démarrage (synchrone, pour éviter tout flash d'écran). */
  getSessionUserId: (): string | null => {
    const id = readSession();
    if (id && db.users.some((u) => u.id === id)) return id;
    writeSession(null);
    return null;
  },

  login: async ({ email, password }: LoginInput): Promise<string> => {
    await respond(null, 400);
    const account = db.credentials.find((c) => c.email === normalizeEmail(email));
    // Message volontairement unique : ne révèle pas si l'email existe.
    if (!account || account.password !== password) throw new AuthError('Email ou mot de passe incorrect.');
    writeSession(account.userId);
    return account.userId;
  },

  register: async ({ name, city, email, password }: RegisterInput): Promise<string> => {
    await respond(null, 400);
    const normalized = normalizeEmail(email);
    if (db.credentials.some((c) => c.email === normalized)) {
      throw new AuthError('Un compte existe déjà avec cet email.');
    }
    const user = {
      id: crypto.randomUUID(),
      name: name.trim(),
      city: city.trim(),
      memberSince: new Date().toISOString().slice(0, 10),
    };
    db.users.push(user);
    db.credentials.push({ userId: user.id, email: normalized, password });
    writeSession(user.id);
    return user.id;
  },

  logout: (): void => writeSession(null),
};
