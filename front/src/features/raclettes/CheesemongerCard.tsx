import { useState } from 'react';
import type { FormEvent } from 'react';
import { Box, Button, Paper, TextField, Typography } from '@mui/material';
import { cleanText } from '../../utils/raclette';

const MAX_LENGTH = 80;

interface Props {
  /** Fromager enregistré pour cette raclette (facultatif) */
  value?: string;
  /** Seuls les participants peuvent modifier le fromager */
  editable: boolean;
  onSave: (name: string) => Promise<void>;
}

export function CheesemongerCard({ value, editable, onSave }: Props) {
  const [draft, setDraft] = useState(value ?? '');
  const [loading, setLoading] = useState(false);
  const dirty = cleanText(draft) !== (value ?? '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = cleanText(draft);
    setLoading(true);
    await onSave(name);
    setLoading(false);
    setDraft(name);
  };

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h2" component="h2" gutterBottom>
        Fromager
      </Typography>
      {editable ? (
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1, alignItems: { xs: 'stretch', sm: 'flex-start' } }}>
          <TextField
            size="small"
            fullWidth
            label="Fromager (facultatif)"
            placeholder="Ex. : Fromagerie du Marché, Lyon"
            helperText="Où le fromage a-t-il été acheté ?"
            value={draft}
            slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button type="submit" variant="outlined" disabled={!dirty || loading} sx={{ height: 40, flexShrink: 0 }}>
            Enregistrer
          </Button>
        </Box>
      ) : (
        <Typography color={value ? 'text.primary' : 'text.secondary'}>{value ?? 'Non renseigné'}</Typography>
      )}
    </Paper>
  );
}
