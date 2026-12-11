import { DEFAULT_CHEESES } from '../constants/cheeses';
import type { CheeseType } from '../constants/cheeses';
import type { Consumption, NewRacletteInput, Provisions, Raclette } from '../types';
import { cleanText, hasProvisions, normalizeLabel, racletteCheeses } from '../utils/raclette';
import { db, respond } from './db';

/** Crée une variété ajoutée, ou renvoie null si le nom est vide ou déjà présent. */
const buildCustomCheese = (label: string, existing: readonly CheeseType[], salt = 0): CheeseType | null => {
  const clean = cleanText(label);
  if (!clean || existing.some((c) => normalizeLabel(c.label) === normalizeLabel(clean))) return null;
  return { id: `custom-${Date.now().toString(36)}${salt}`, label: clean };
};

export const raclettesService = {
  getAll: (): Promise<Raclette[]> => respond(db.raclettes),

  create: async (input: NewRacletteInput, organizerId: string): Promise<Raclette> => {
    // Les nouvelles variétés sont ajoutées à la raclette comme depuis la page "Ma raclette".
    const customCheeses: CheeseType[] = [];
    input.newCheeseLabels.forEach((label, i) => {
      const cheese = buildCustomCheese(label, [...DEFAULT_CHEESES, ...customCheeses], i);
      if (cheese) customCheeses.push(cheese);
    });
    const raclette: Raclette = {
      id: `r${Date.now()}`,
      date: input.date,
      place: input.place,
      organizerId,
      guestIds: input.guestIds,
      consumptions: {},
      provisions: {},
      customCheeses,
      plannedCheeseIds: [...input.plannedCheeseIds, ...customCheeses.map((c) => c.id)],
    };
    db.raclettes.push(raclette);
    return respond(raclette);
  },

  update: async (racletteId: string, patch: Partial<Raclette>): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    Object.assign(raclette, patch);
    // Un invité retiré ne doit plus compter dans les totaux ni les remboursements.
    const ids = [raclette.organizerId, ...raclette.guestIds];
    for (const record of [raclette.consumptions, raclette.provisions, raclette.ratings ?? {}, raclette.appliances ?? {}]) {
      for (const id of Object.keys(record)) if (!ids.includes(id)) delete record[id];
    }
    return respond(raclette, 60);
  },

  remove: async (racletteId: string): Promise<void> => {
    db.raclettes = db.raclettes.filter((r) => r.id !== racletteId);
    return respond(undefined, 60);
  },

  addCheese: async (racletteId: string, label: string): Promise<CheeseType[]> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const cheese = buildCustomCheese(label, racletteCheeses(raclette));
    if (!cheese) throw new Error('Fromage invalide ou déjà présent');
    raclette.customCheeses.push(cheese);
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

  setProvisions: async (
    racletteId: string,
    userId: string,
    provisions: Provisions,
  ): Promise<Record<string, Provisions>> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    const clean = (n: number) => Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
    const next: Provisions = {
      cheeses: Object.fromEntries(
        Object.entries(provisions.cheeses)
          .map(([id, grams]): [string, number] => [id, clean(grams)])
          .filter(([, grams]) => grams > 0),
      ),
      potatoesGrams: clean(provisions.potatoesGrams),
      charcuterieGrams: clean(provisions.charcuterieGrams),
      vegetablesGrams: clean(provisions.vegetablesGrams),
      wineBottles: clean(provisions.wineBottles),
      costCents: clean(provisions.costCents),
    };
    if (hasProvisions(next)) raclette.provisions[userId] = next;
    else delete raclette.provisions[userId];
    // On renvoie les provisions de tous les participants : le tableau est partagé.
    return respond(raclette.provisions, 60);
  },

  setConsumption: async (racletteId: string, userId: string, consumption: Consumption): Promise<Raclette> => {
    const raclette = db.raclettes.find((r) => r.id === racletteId);
    if (!raclette) throw new Error('Raclette introuvable');
    raclette.consumptions[userId] = consumption;
    return respond(raclette, 60);
  },
};
