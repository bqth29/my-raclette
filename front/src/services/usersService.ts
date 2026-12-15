import type { User } from '../types';
import { request } from './http';

export const usersService = {
  getAll: (): Promise<User[]> => request<User[]>('GET', '/users'),

  /** Met à jour le profil de l'utilisateur connecté (une valeur `undefined` efface le champ). */
  update: (patch: Partial<Pick<User, 'name' | 'city' | 'diets' | 'stomachSize' | 'appliance'>>): Promise<User> =>
    request<User>('PATCH', '/users/me', { body: patch }),
};
