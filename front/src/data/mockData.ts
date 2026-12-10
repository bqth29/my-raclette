import type { Raclette, User } from '../types';

export const CURRENT_USER_ID = 'u1';

export const users: User[] = [
  { id: 'u1', name: 'Camille Durand', city: 'Lyon', memberSince: '2025-09-01' },
  { id: 'u2', name: 'Julien Moreau', city: 'Grenoble', memberSince: '2025-10-12' },
  { id: 'u3', name: 'Sophie Martin', city: 'Annecy', memberSince: '2025-11-03' },
  { id: 'u4', name: 'Thomas Bernard', city: 'Paris', memberSince: '2026-01-20' },
  { id: 'u5', name: 'Léa Petit', city: 'Chambéry', memberSince: '2026-02-14' },
  { id: 'u6', name: 'Hugo Lefèvre', city: 'Lyon', memberSince: '2026-03-08' },
];

export const raclettes: Raclette[] = [
  {
    id: 'r1',
    date: '2026-09-12',
    place: 'Chez Camille, Lyon',
    organizerId: 'u1',
    guestIds: ['u2', 'u3'],
    slices: { u1: 6, u2: 9, u3: 5 },
  },
  {
    id: 'r2',
    date: '2026-11-14',
    place: 'Chalet des Aravis',
    organizerId: 'u3',
    guestIds: ['u1', 'u4', 'u5'],
    slices: { u1: 8, u3: 7, u4: 10, u5: 4 },
  },
  {
    id: 'r3',
    date: '2026-12-20',
    place: 'Bureau – open space (raclette de Noël)',
    organizerId: 'u1',
    guestIds: ['u2', 'u4', 'u6'],
    slices: {},
  },
  {
    id: 'r4',
    date: '2027-01-10',
    place: 'Chez Julien, Grenoble',
    organizerId: 'u2',
    guestIds: ['u1', 'u5'],
    slices: {},
  },
  {
    id: 'r5',
    date: '2026-10-03',
    place: 'Chez Léa, Chambéry',
    organizerId: 'u5',
    guestIds: ['u3', 'u6'],
    slices: { u3: 6, u5: 7, u6: 8 },
  },
];

/** Amis du user courant et demandes déjà envoyées */
export const friendIds: string[] = ['u2', 'u3'];
export const sentRequestIds: string[] = ['u5'];
