import { useState } from 'react';
import type { FormEvent } from 'react';
import { Box, Button, TextField } from '@mui/material';
import { normalizeLabel } from '../../utils/raclette';

const MAX_LENGTH = 40;

interface Props {
  /** Noms déjà présents dans la liste (variétés par défaut + ajoutées) */
  existingLabels: string[];
  disabled?: boolean;
  onAdd: (label: string) => Promise<void>;
}

export function AddCheeseForm({ existingLabels, disabled, onAdd }: Props) {
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = label.trim();
    if (!clean) {
      setError('Saisissez le nom du fromage.');
      return;
    }
    if (existingLabels.some((l) => normalizeLabel(l) === normalizeLabel(clean))) {
      setError('Ce fromage est déjà dans la liste.');
      return;
    }
    setLoading(true);
    await onAdd(clean);
    setLoading(false);
    setLabel('');
    setError(undefined);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <TextField
        size="small"
        fullWidth
        label="Ajouter un fromage"
        placeholder="Ex. : Morbier"
        value={label}
        disabled={disabled}
        error={!!error}
        helperText={error}
        slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
        onChange={(e) => {
          setLabel(e.target.value);
          setError(undefined);
        }}
      />
      <Button type="submit" variant="outlined" disabled={disabled || loading} sx={{ height: 40, flexShrink: 0 }}>
        Ajouter
      </Button>
    </Box>
  );
}
