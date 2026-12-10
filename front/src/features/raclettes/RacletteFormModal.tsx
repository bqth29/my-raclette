import { useState } from 'react';
import type { FormEvent } from 'react';
import { Autocomplete, Stack, TextField } from '@mui/material';
import { AppModal } from '../../components/common';
import type { NewRacletteInput, User } from '../../types';

interface Props {
  open: boolean;
  guestOptions: User[];
  onClose: () => void;
  onSubmit: (input: NewRacletteInput) => Promise<void>;
}

export function RacletteFormModal({ open, guestOptions, onClose, onSubmit }: Props) {
  const [date, setDate] = useState('');
  const [place, setPlace] = useState('');
  const [guests, setGuests] = useState<User[]>([]);
  const [errors, setErrors] = useState<{ date?: string; place?: string }>({});
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setDate('');
    setPlace('');
    setGuests([]);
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
    await onSubmit({ date, place: place.trim(), guestIds: guests.map((g) => g.id) });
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
        <Autocomplete
          multiple
          options={guestOptions}
          value={guests}
          onChange={(_, value) => setGuests(value)}
          getOptionLabel={(u) => u.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="Aucune personne trouvée"
          renderInput={(params) => <TextField {...params} label="Personnes à inviter" placeholder="Rechercher un nom" />}
        />
      </Stack>
    </AppModal>
  );
}
