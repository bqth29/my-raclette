import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { AppModal } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { User } from '../../types';
import { cleanText, isUpcoming, pluralize } from '../../utils/raclette';

interface Props {
  user: User;
  editable: boolean;
  onSaved: () => void;
}

export function ProfileDetails({ user, editable, onSaved }: Props) {
  const { raclettes, updateProfile } = useApp();
  const [draft, setDraft] = useState<Record<'name' | 'city' | 'preferences' | 'constraints' | 'brand' | 'pans', string> | null>(null);
  const uses = raclettes.filter((r) => !isUpcoming(r.date) && r.appliances?.[user.id]).length;
  const { appliance } = user;

  const open = () =>
    setDraft({
      name: user.name,
      city: user.city,
      preferences: user.preferences ?? '',
      constraints: user.constraints ?? '',
      brand: appliance?.brand ?? '',
      pans: String(appliance?.pans ?? ''),
    });

  const field = (key: keyof NonNullable<typeof draft>, label: string, type = 'text') => (
    <TextField
      label={label}
      type={type}
      value={draft?.[key] ?? ''}
      onChange={(e) => draft && setDraft({ ...draft, [key]: e.target.value })}
    />
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft || !cleanText(draft.name)) return;
    const pans = Math.floor(Number(draft.pans));
    await updateProfile({
      name: cleanText(draft.name),
      city: cleanText(draft.city),
      preferences: cleanText(draft.preferences),
      constraints: cleanText(draft.constraints),
      appliance: pans > 0 ? { brand: cleanText(draft.brand), pans } : undefined,
    });
    setDraft(null);
    onSaved();
  };

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Stack spacing={1} alignItems="flex-start">
        <Typography variant="h2" component="h2">
          À table
        </Typography>
        <Typography>Préférences : {user.preferences || 'non renseignées'}</Typography>
        <Typography>Contraintes alimentaires : {user.constraints || 'aucune renseignée'}</Typography>
        <Typography>
          Appareil :{' '}
          {appliance
            ? `${appliance.brand || 'marque non précisée'}, ${pluralize(appliance.pans, 'poêlon')}, ${pluralize(uses, 'raclette faite', 'raclettes faites')} avec`
            : 'aucun'}
        </Typography>
        {editable && (
          <Button variant="outlined" onClick={open}>
            Modifier mon profil
          </Button>
        )}
      </Stack>
      <AppModal open={!!draft} title="Modifier mon profil" submitLabel="Enregistrer" onClose={() => setDraft(null)} onSubmit={handleSubmit}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {field('name', 'Nom')}
          {field('city', 'Ville')}
          {field('preferences', 'Préférences alimentaires')}
          {field('constraints', 'Contraintes (allergies, régime…)')}
          {field('brand', 'Marque de l’appareil')}
          {field('pans', 'Nombre de poêlons', 'number')}
        </Stack>
      </AppModal>
    </Paper>
  );
}
