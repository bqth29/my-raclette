import type { AccountCredentials, Consumption, FriendRequest, InvitationStatus, Provisions, Raclette, RacletteInvitation, User } from '../types';

const eat = (potatoes: number, cheeses: Consumption['cheeses']): Consumption => ({ potatoes, cheeses });

const guest = (userId: string, status: InvitationStatus = 'accepted'): RacletteInvitation => ({ userId, status });

const bring = (p: Partial<Provisions>): Provisions => ({
  cheeses: {},
  potatoesGrams: 0,
  charcuterieGrams: 0,
  vegetablesGrams: 0,
  wineBottles: 0,
  costCents: 0,
  ...p,
});

export const users: User[] = [
  { id: 'u1', name: 'Camille Durand', city: 'Lyon', memberSince: '2025-09-01', stomachSize: 'L' },
  { id: 'u2', name: 'Julien Moreau', city: 'Grenoble', memberSince: '2025-10-12', stomachSize: 'XL' },
  { id: 'u3', name: 'Sophie Martin', city: 'Annecy', memberSince: '2025-11-03', stomachSize: 'M', diets: ['Végétarien.ne'] },
  { id: 'u4', name: 'Thomas Bernard', city: 'Paris', memberSince: '2026-01-20', diets: ['Pas de porc', 'Sans noix'] },
  { id: 'u5', name: 'Léa Petit', city: 'Chambéry', memberSince: '2026-02-14', stomachSize: 'S', diets: ["Pas d'alcool"] },
  { id: 'u6', name: 'Hugo Lefèvre', city: 'Lyon', memberSince: '2026-03-08' },
];

/** Comptes de démonstration (seule Camille peut se connecter par défaut). */
export const credentials: AccountCredentials[] = [
  { userId: 'u1', email: 'camille.durand@example.com', password: '12345!' },
];

export const raclettes: Raclette[] = [
  {
    id: 'r1',
    joinToken: 'dab00a8e9d9561beb5f485ea',
    date: '2026-09-12',
    place: 'Chez Camille, Lyon',
    address: '12 rue de la République, 69002 Lyon',
    cheesemonger: 'La Fromagerie des Brotteaux, Lyon',
    organizerId: 'u1',
    invitations: [guest('u2'), guest('u3')],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'fumee', 'poivre'],
    provisions: {
      u1: bring({ cheeses: { nature: 300, fumee: 300, poivre: 200 }, potatoesGrams: 1200, charcuterieGrams: 400, costCents: 4250 }),
      u2: bring({ wineBottles: 2, costCents: 2400 }),
    },
    consumptions: {
      u1: eat(5, { nature: 3, fumee: 2, poivre: 1 }),
      u2: eat(7, { nature: 4, fumee: 3, 'piment-espelette': 2 }),
      u3: eat(4, { nature: 2, 'ail-des-ours': 3 }),
    },
  },
  {
    id: 'r2',
    joinToken: 'b09b28f736390495448b070f',
    date: '2026-11-14',
    place: 'Chalet des Aravis',
    address: 'Route des Confins, 74220 La Clusaz',
    cheesemonger: 'Fromagerie Les Aravis, La Clusaz',
    organizerId: 'u3',
    invitations: [guest('u1'), guest('u4'), guest('u5')],
    customCheeses: [{ id: 'morbier', label: 'Morbier' }],
    plannedCheeseIds: ['nature', 'poivre', 'ail-des-ours', 'morbier'],
    provisions: {},
    consumptions: {
      u1: eat(6, { nature: 3, poivre: 2, 'ail-des-ours': 3 }),
      u3: eat(5, { nature: 3, fumee: 4 }),
      u4: eat(9, { nature: 4, fumee: 3, 'piment-espelette': 3, morbier: 2 }),
      u5: eat(3, { nature: 2, poivre: 2 }),
    },
  },
  {
    id: 'r3',
    joinToken: 'df03a38d3133374d5c7b81d8',
    date: '2026-12-20',
    place: 'Bureau – open space (raclette de Noël)',
    organizerId: 'u1',
    invitations: [guest('u2'), guest('u4'), guest('u6', 'pending'), guest('u5', 'declined')],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'fumee'],
    provisions: {
      u1: bring({ cheeses: { nature: 400, fumee: 300 }, potatoesGrams: 1500, wineBottles: 2, costCents: 5890 }),
      u2: bring({ charcuterieGrams: 500, wineBottles: 1, costCents: 4120 }),
      u4: bring({ cheeses: { poivre: 300 }, vegetablesGrams: 600, costCents: 2750 }),
    },
    consumptions: {},
  },
  {
    id: 'r4',
    joinToken: 'a8a0994dbde33f5a8a791323',
    date: '2027-01-10',
    place: 'Chez Julien, Grenoble',
    address: '5 place Grenette, 38000 Grenoble',
    organizerId: 'u2',
    invitations: [guest('u1'), guest('u5')],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'piment-espelette'],
    provisions: {
      u2: bring({ cheeses: { nature: 500, 'piment-espelette': 300 }, potatoesGrams: 2000, costCents: 6500 }),
      u1: bring({ charcuterieGrams: 400, wineBottles: 2, costCents: 3980 }),
    },
    consumptions: {},
  },
  {
    id: 'r5',
    joinToken: '3425c3b5b0c40b2473cfe037',
    date: '2026-10-03',
    place: 'Chez Léa, Chambéry',
    organizerId: 'u5',
    invitations: [guest('u3'), guest('u6')],
    customCheeses: [],
    plannedCheeseIds: [],
    provisions: {},
    consumptions: {
      u3: eat(5, { nature: 3, fumee: 3 }),
      u5: eat(6, { nature: 4, 'piment-espelette': 3 }),
      u6: eat(7, { nature: 3, poivre: 2, 'ail-des-ours': 3 }),
    },
  },
  {
    id: 'r6',
    joinToken: 'ef54115ad4354e185cf302ba',
    date: '2027-02-06',
    place: 'Chez Thomas, Paris',
    organizerId: 'u4',
    invitations: [guest('u1', 'pending'), guest('u3'), guest('u5', 'pending')],
    customCheeses: [],
    plannedCheeseIds: ['nature', 'poivre'],
    provisions: {},
    consumptions: {},
  },
];

/** Amitiés et demandes en attente (Camille = u1) */
export const friendRequests: FriendRequest[] = [
  { id: 'f1', fromId: 'u1', toId: 'u2', status: 'accepted', createdAt: '2025-10-15' },
  { id: 'f2', fromId: 'u3', toId: 'u1', status: 'accepted', createdAt: '2025-11-05' },
  { id: 'f3', fromId: 'u2', toId: 'u3', status: 'accepted', createdAt: '2025-11-20' },
  { id: 'f4', fromId: 'u1', toId: 'u5', status: 'pending', createdAt: '2026-03-01' }, // envoyée par Camille
  { id: 'f5', fromId: 'u4', toId: 'u1', status: 'pending', createdAt: '2026-03-10' }, // reçue par Camille
  { id: 'f6', fromId: 'u6', toId: 'u1', status: 'pending', createdAt: '2026-03-12' }, // reçue par Camille
];
