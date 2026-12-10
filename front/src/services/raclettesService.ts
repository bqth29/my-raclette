import type { NewRacletteInput, Raclette } from '../types';
import { db, respond } from './db';

export const raclettesService = {
  getAll: (): Promise<Raclette[]> => respond(db.raclettes),

  create: async (input: NewRacletteInput, organizerId: string): Promise<Raclette> => {
    const raclette: Raclette = {
      id: `r${Date.now()}`,
      organizerId,
      slices: {},
      ...input,
    };
    db.raclettes.push(raclette);
    return respond(raclette);
  },

  setSlices: async (racletteId: string, userId: string, count: number): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    raclette.slices[userId] = Math.max(0, count);
    return respond(raclette, 60);
  },
};
