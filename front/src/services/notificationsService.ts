import type { AppNotification } from '../types';
import { request } from './http';

/**
 * Notifications de l'utilisateur connecté. Elles sont créées par l'API quand une raclette change
 * (voir `back/app/services/notifications.py`) ; le client ne fait que les lire et les marquer comme lues.
 */
export const notificationsService = {
  getForUser: (): Promise<AppNotification[]> => request<AppNotification[]>('GET', '/notifications'),

  markRead: (notificationId: string): Promise<AppNotification[]> =>
    request<AppNotification[]>('POST', `/notifications/${encodeURIComponent(notificationId)}/read`),

  markAllRead: (): Promise<AppNotification[]> => request<AppNotification[]>('POST', '/notifications/read-all'),
};
