import { useState } from 'react';
import { Box, Button, TextField } from '@mui/material';
import { normalizeLabel } from '../../utils/raclette';

const MAX_LENGTH = 40;

interface Props {
  /** Noms déjà présents dans la liste (variétés par défaut + ajoutées) */
  existingLabels: string[];
  disabled?: boolean;
  onAdd: (label: string) => Promise<void>;
}

/**
 * Champ d'ajout d'une variété de fromage.
 * Volontairement sans balise <form> : il peut être placé dans un autre formulaire (ex. modale des provisions).
 */
export function AddCheeseForm({ existingLabels, disabled, onAdd }: Props) {
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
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
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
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
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault(); // n'envoie pas le formulaire parent
            void submit();
          }
        }}
      />
      <Button type="button" variant="outlined" onClick={submit} disabled={disabled || loading} sx={{ height: 40, flexShrink: 0 }}>
        Ajouter
      </Button>
    </Box>
  );
}
