import { useState } from 'react';
import type { FormEvent } from 'react';
import { Autocomplete, Stack, TextField } from '@mui/material';
import { AppModal } from '../../components/common';
import { DEFAULT_CHEESES } from '../../constants/cheeses';
import type { CheeseType } from '../../constants/cheeses';
import type { NewRacletteInput, User } from '../../types';
import { cleanText, normalizeLabel } from '../../utils/raclette';

const isDefaultCheese = (id: string) => DEFAULT_CHEESES.some((c) => c.id === id);

/** Un texte saisi correspond à une variété par défaut si le nom est identique, sinon c'est une nouvelle variété. */
const cheeseFromText = (text: string): CheeseType | null => {
  const label = cleanText(text);
  if (!label) return null;
  return (
    DEFAULT_CHEESES.find((c) => normalizeLabel(c.label) === normalizeLabel(label)) ?? {
      id: `new:${normalizeLabel(label)}`,
      label,
    }
  );
};

/** Transforme la sélection de l'autocomplete (variétés ou texte saisi) en liste sans doublon. */
const toCheeseSelection = (values: (CheeseType | string)[]): CheeseType[] => {
  const result: CheeseType[] = [];
  for (const value of values) {
    const cheese = typeof value === 'string' ? cheeseFromText(value) : value;
    if (cheese && !result.some((c) => normalizeLabel(c.label) === normalizeLabel(cheese.label))) result.push(cheese);
  }
  return result;
};

interface Props {
  open: boolean;
  guestOptions: User[];
  onClose: () => void;
  onSubmit: (input: NewRacletteInput) => Promise<void>;
}

export function RacletteFormModal({ open, guestOptions, onClose, onSubmit }: Props) {
  const [date, setDate] = useState('');
  const [place, setPlace] = useState('');
  const [address, setAddress] = useState('');
  const [guests, setGuests] = useState<User[]>([]);
  const [cheeses, setCheeses] = useState<CheeseType[]>([]);
  const [errors, setErrors] = useState<{ date?: string; place?: string }>({});
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setDate('');
    setPlace('');
    setAddress('');
    setGuests([]);
    setCheeses([]);
    setErrors({});
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      date: date ? undefined : 'La date est obligatoire.',
      place: place.trim() ? undefined : 'Le lieu est obligatoire.',
    };
    setErrors(next);
    if (next.date || next.place) return;

    setLoading(true);
    await onSubmit({
      date,
      place: place.trim(),
      address: address.trim() || undefined,
      inviteeIds: guests.map((g) => g.id),
      plannedCheeseIds: cheeses.filter((c) => isDefaultCheese(c.id)).map((c) => c.id),
      newCheeseLabels: cheeses.filter((c) => !isDefaultCheese(c.id)).map((c) => c.label),
    });
    setLoading(false);
    reset();
  };

  return (
    <AppModal
      open={open}
      title="Ajouter une raclette"
      submitLabel="Créer la raclette"
      loading={loading}
      onClose={handleClose}
      onSubmit={handleSubmit}
    >
      <Stack spacing={3} sx={{ pt: 1 }}>
        <TextField
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={!!errors.date}
          helperText={errors.date}
          slotProps={{ inputLabel: { shrink: true } }}
          required
        />
        <TextField
          label="Lieu"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          error={!!errors.place}
          helperText={errors.place}
          required
        />
        <TextField
          label="Adresse"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="12 rue de la Paix, 69001 Lyon"
          autoComplete="street-address"
          helperText="Facultative. Les invités pourront ouvrir l'itinéraire dans leur application de cartes."
        />
        <Autocomplete
          multiple
          options={guestOptions}
          value={guests}
          onChange={(_, value) => setGuests(value)}
          getOptionLabel={(u) => u.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="Aucun ami trouvé"
          renderInput={(params) => (
            <TextField
              {...params}
              label="Amis à inviter"
              placeholder="Rechercher un ami"
              helperText="Pour inviter d'autres personnes, partagez le lien d'invitation une fois la raclette créée."
            />
          )}
        />
        <Autocomplete<CheeseType, true, false, true>
          multiple
          freeSolo
          filterSelectedOptions
          options={DEFAULT_CHEESES}
          value={cheeses}
          onChange={(_, value) => setCheeses(toCheeseSelection(value))}
          getOptionLabel={(c) => (typeof c === 'string' ? c : c.label)}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Fromages prévus"
              placeholder="Choisir ou saisir une variété"
              helperText="Absente de la liste ? Saisissez son nom puis appuyez sur Entrée pour l'ajouter."
            />
          )}
        />
      </Stack>
    </AppModal>
  );
}
