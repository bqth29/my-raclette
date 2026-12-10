import type { Consumption, NewRacletteInput, Raclette } from '../types';
import { db, respond } from './db';

export const raclettesService = {
  getAll: (): Promise<Raclette[]> => respond(db.raclettes),

  create: async (input: NewRacletteInput, organizerId: string): Promise<Raclette> => {
    const raclette: Raclette = {
      id: `r${Date.now()}`,
      organizerId,
      consumptions: {},
      ...input,
    };
    db.raclettes.push(raclette);
    return respond(raclette);
  },

  setConsumption: async (racletteId: string, userId: string, consumption: Consumption): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    raclette.consumptions[userId] = consumption;
    return respond(raclette, 60);
  },
};
