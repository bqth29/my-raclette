import type { Consumption, Raclette, User } from '../types';

const eat = (potatoes: number, cheeses: Consumption['cheeses']): Consumption => ({ potatoes, cheeses });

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
    cheesemonger: 'La Fromagerie des Brotteaux, Lyon',
    organizerId: 'u1',
    guestIds: ['u2', 'u3'],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'fumee', 'poivre'],
    consumptions: {
      u1: eat(5, { nature: 3, fumee: 2, poivre: 1 }),
      u2: eat(7, { nature: 4, fumee: 3, 'piment-espelette': 2 }),
      u3: eat(4, { nature: 2, 'ail-des-ours': 3 }),
    },
  },
  {
    id: 'r2',
    date: '2026-11-14',
    place: 'Chalet des Aravis',
    cheesemonger: 'Fromagerie Les Aravis, La Clusaz',
    organizerId: 'u3',
    guestIds: ['u1', 'u4', 'u5'],
    customCheeses: [{ id: 'morbier', label: 'Morbier' }],
    plannedCheeseIds: ['nature', 'poivre', 'ail-des-ours', 'morbier'],
    consumptions: {
      u1: eat(6, { nature: 3, poivre: 2, 'ail-des-ours': 3 }),
      u3: eat(5, { nature: 3, fumee: 4 }),
      u4: eat(9, { nature: 4, fumee: 3, 'piment-espelette': 3, morbier: 2 }),
      u5: eat(3, { nature: 2, poivre: 2 }),
    },
  },
  {
    id: 'r3',
    date: '2026-12-20',
    place: 'Bureau – open space (raclette de Noël)',
    organizerId: 'u1',
    guestIds: ['u2', 'u4', 'u6'],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'fumee'],
    consumptions: {},
  },
  {
    id: 'r4',
    date: '2027-01-10',
    place: 'Chez Julien, Grenoble',
    organizerId: 'u2',
    guestIds: ['u1', 'u5'],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'piment-espelette'],
    consumptions: {},
  },
  {
    id: 'r5',
    date: '2026-10-03',
    place: 'Chez Léa, Chambéry',
    organizerId: 'u5',
    guestIds: ['u3', 'u6'],
    customCheeses: [],
    plannedCheeseIds: [],
    consumptions: {
      u3: eat(5, { nature: 3, fumee: 3 }),
      u5: eat(6, { nature: 4, 'piment-espelette': 3 }),
      u6: eat(7, { nature: 3, poivre: 2, 'ail-des-ours': 3 }),
    },
  },
];

/** Amis du user courant et demandes déjà envoyées */
export const friendIds: string[] = ['u2', 'u3'];
export const sentRequestIds: string[] = ['u5'];
