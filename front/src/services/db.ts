import { credentials, friendRequests, raclettes, users } from '../data/mockData';
import type { AppNotification } from '../types';

/** Base de données en mémoire (remplacée par une vraie API plus tard). */
export const db = {
  users: structuredClone(users),
  credentials: structuredClone(credentials),
  raclettes: structuredClone(raclettes),
  friendRequests: structuredClone(friendRequests),
  notifications: [] as AppNotification[],
};

/** Simule la latence réseau et renvoie toujours une copie. */
export const respond = <T,>(value: T, ms = 150): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
