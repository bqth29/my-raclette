import { useState } from 'react';
import type { FormEvent } from 'react';
import { Autocomplete, Button, Chip, Stack, TextField } from '@mui/material';
import { AppModal } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { Raclette, User } from '../../types';
import { InviteLink } from './InviteLink';
import { INVITATION_LABELS, invitationOf, isUpcoming } from '../../utils/raclette';

interface Props {
  raclette: Raclette;
  guestOptions: User[];
  onClose: () => void;
  onDone: (message: string) => void;
}

export function EditRacletteModal({ raclette, guestOptions, onClose, onDone }: Props) {
  const { updateRaclette, setInvitees, removeRaclette } = useApp();
  const [date, setDate] = useState(raclette.date);
  const [place, setPlace] = useState(raclette.place);
  const [address, setAddress] = useState(raclette.address ?? '');
  const [guests, setGuests] = useState(() => guestOptions.filter((u) => invitationOf(raclette, u.id)));
  const [confirming, setConfirming] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!date || !place.trim()) return;
    await updateRaclette(raclette.id, { date, place: place.trim(), address: address.trim() });
    await setInvitees(raclette.id, guests.map((g) => g.id));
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
          renderTags={(value, getTagProps) =>
            value.map((user, index) => {
              const { key, ...tagProps } = getTagProps({ index });
              const status = invitationOf(raclette, user.id)?.status;
              const label = status ? `${user.name} – ${INVITATION_LABELS[status].toLowerCase()}` : `${user.name} – à inviter`;
              return <Chip key={key} size="small" label={label} {...tagProps} />;
            })
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Personnes invitées"
              helperText={
                isUpcoming(raclette.date)
                  ? "Seuls vos amis peuvent être ajoutés ici, les autres passent par le lien ci-dessous. Retirer quelqu'un annule son invitation."
                  : "Seuls vos amis peuvent être ajoutés. Retirer quelqu'un annule son invitation."
              }
            />
          )}
        />
        {isUpcoming(raclette.date) && <InviteLink raclette={raclette} variant="field" />}
        {isUpcoming(raclette.date) && (
          <Button color="error" variant={confirming ? 'contained' : 'text'} onClick={handleCancel}>
            {confirming ? 'Confirmer l’annulation (définitive)' : 'Annuler la raclette'}
          </Button>
        )}
      </Stack>
    </AppModal>
  );
}
