import type { CheeseType } from '../constants/cheeses';
import type { Consumption, NewRacletteInput, Raclette } from '../types';
import { cleanText, normalizeLabel, racletteCheeses } from '../utils/raclette';
import { db, respond } from './db';

export const raclettesService = {
  getAll: (): Promise<Raclette[]> => respond(db.raclettes),

  create: async (input: NewRacletteInput, organizerId: string): Promise<Raclette> => {
    const raclette: Raclette = {
      id: `r${Date.now()}`,
      organizerId,
      consumptions: {},
      customCheeses: [],
      ...input,
    };
    db.raclettes.push(raclette);
    return respond(raclette);
  },

  addCheese: async (racletteId: string, label: string): Promise<CheeseType[]> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const clean = label.trim().replace(/\s+/g, ' ');
    const exists = racletteCheeses(raclette).some((c) => normalizeLabel(c.label) === normalizeLabel(clean));
    if (!clean || exists) throw new Error('Fromage invalide ou déjà présent');
    raclette.customCheeses.push({ id: `custom-${Date.now().toString(36)}`, label: clean });
    return respond(raclette.customCheeses, 60);
  },

  setCheesemonger: async (racletteId: string, name: string): Promise<string | undefined> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const clean = cleanText(name);
    if (clean) raclette.cheesemonger = clean;
    else delete raclette.cheesemonger;
    return respond(raclette.cheesemonger, 60);
  },

  setConsumption: async (racletteId: string, userId: string, consumption: Consumption): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    raclette.consumptions[userId] = consumption;
    return respond(raclette, 60);
  },
};
