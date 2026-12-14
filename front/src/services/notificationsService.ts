import type { AppNotification, NotificationKind, Raclette } from '../types';
import { participantIds } from '../utils/raclette';
import { db, respond } from './db';

const newestFirst = (list: AppNotification[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const forUser = (userId: string) => newestFirst(db.notifications.filter((n) => n.userId === userId));

/**
 * Prévient les participants d'une raclette (organisateur et invités acceptés), sauf `actorId` qui vient
 * de faire le changement. Une notification non lue du même auteur, du même type et sur la même raclette
 * est mise à jour plutôt que dupliquée : trois modifications de provisions de suite n'en font qu'une.
 */
export function notifyParticipants(raclette: Raclette, actorId: string, kind: NotificationKind, detail?: string) {
  const createdAt = new Date().toISOString();
  for (const userId of participantIds(raclette)) {
    if (userId === actorId) continue;
    const existing = db.notifications.find(
      (n) => !n.read && n.userId === userId && n.racletteId === raclette.id && n.actorId === actorId && n.kind === kind,
    );
    if (existing) {
      existing.detail = detail;
      existing.createdAt = createdAt;
    } else {
      db.notifications.push({ id: crypto.randomUUID(), userId, racletteId: raclette.id, actorId, kind, detail, createdAt, read: false });
    }
  }
}

/** Notifications factices, en mémoire. À remplacer par l'API (GET /notifications, PATCH /notifications/:id/read…). */
export const notificationsService = {
  getForUser: (userId: string): Promise<AppNotification[]> => respond(forUser(userId)),

  markRead: async (userId: string, notificationId: string): Promise<AppNotification[]> => {
    const notification = db.notifications.find((n) => n.id === notificationId && n.userId === userId);
    if (notification) notification.read = true;
    return respond(forUser(userId), 60);
  },

  markAllRead: async (userId: string): Promise<AppNotification[]> => {
    db.notifications.filter((n) => n.userId === userId).forEach((n) => (n.read = true));
    return respond(forUser(userId), 60);
  },
};
