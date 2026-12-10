import { Box, IconButton, Paper, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

const MAX_SHOWN = 14;

function Slice() {
  return (
    <svg viewBox="0 0 64 40" width="44" height="28" aria-hidden="true">
      <polygon points="4,32 60,32 60,10" fill="#F2B52E" />
      <rect x="4" y="32" width="56" height="6" rx="2" fill="#D99A12" />
      <circle cx="40" cy="26" r="2.4" fill="#D99A12" />
      <circle cx="52" cy="20" r="1.8" fill="#D99A12" />
      <circle cx="26" cy="29" r="1.6" fill="#D99A12" />
    </svg>
  );
}

interface Props {
  count: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

export function CheeseCounter({ count, disabled, onChange }: Props) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h2" component="h2" gutterBottom>
        Mes tranches de fromage
      </Typography>
      <Stack direction="row" alignItems="center" spacing={3} sx={{ my: 2 }}>
        <IconButton
          aria-label="Retirer une tranche"
          onClick={() => onChange(count - 1)}
          disabled={disabled || count === 0}
          color="primary"
          sx={{ border: 1, borderColor: 'divider' }}
        >
          <RemoveIcon />
        </IconButton>
        <Typography variant="h1" component="p" aria-live="polite" sx={{ minWidth: '2ch', textAlign: 'center' }}>
          {count}
        </Typography>
        <IconButton
          aria-label="Ajouter une tranche"
          onClick={() => onChange(count + 1)}
          disabled={disabled}
          color="primary"
          sx={{ border: 1, borderColor: 'divider' }}
        >
          <AddIcon />
        </IconButton>
      </Stack>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, minHeight: 32 }} aria-hidden="true">
        {Array.from({ length: Math.min(count, MAX_SHOWN) }).map((_, i) => (
          <Slice key={i} />
        ))}
        {count > MAX_SHOWN && <Typography color="text.secondary">+{count - MAX_SHOWN}</Typography>}
      </Box>
    </Paper>
  );
}
