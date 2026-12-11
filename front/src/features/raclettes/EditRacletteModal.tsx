import { useState } from 'react';
import type { FormEvent } from 'react';
import { Autocomplete, Button, Stack, TextField } from '@mui/material';
import { AppModal } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { Raclette, User } from '../../types';
import { isUpcoming } from '../../utils/raclette';

interface Props {
  raclette: Raclette;
  guestOptions: User[];
  onClose: () => void;
  onDone: (message: string) => void;
}

export function EditRacletteModal({ raclette, guestOptions, onClose, onDone }: Props) {
  const { updateRaclette, removeRaclette } = useApp();
  const [date, setDate] = useState(raclette.date);
  const [place, setPlace] = useState(raclette.place);
  const [guests, setGuests] = useState(guestOptions.filter((u) => raclette.guestIds.includes(u.id)));
  const [confirming, setConfirming] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!date || !place.trim()) return;
    await updateRaclette(raclette.id, { date, place: place.trim(), guestIds: guests.map((g) => g.id) });
    onDone('Raclette modifiée.');
  };

  const handleCancel = async () => {
    if (!confirming) return setConfirming(true);
    await removeRaclette(raclette.id);
    onDone('Raclette annulée.');
  };

  return (
    <AppModal open title="Modifier la raclette" submitLabel="Enregistrer" onClose={onClose} onSubmit={handleSubmit}>
      <Stack spacing={3} sx={{ pt: 1 }}>
        <TextField label="Date" type="date" value={date} error={!date} onChange={(e) => setDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} required />
        <TextField label="Lieu" value={place} error={!place.trim()} onChange={(e) => setPlace(e.target.value)} required />
        <Autocomplete
          multiple
          options={guestOptions}
          value={guests}
          onChange={(_, value) => setGuests(value)}
          getOptionLabel={(u) => u.name}
          renderInput={(params) => <TextField {...params} label="Personnes invitées" />}
        />
        {isUpcoming(raclette.date) && (
          <Button color="error" variant={confirming ? 'contained' : 'text'} onClick={handleCancel}>
            {confirming ? 'Confirmer l’annulation (définitive)' : 'Annuler la raclette'}
          </Button>
        )}
      </Stack>
    </AppModal>
  );
}
