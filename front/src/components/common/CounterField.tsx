import { IconButton, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

interface Props {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

/** Ligne "libellé + compteur −/+" réutilisable (valeur minimale : 0). */
export function CounterField({ label, value, disabled, onChange }: Props) {
  const buttonSx = {
    border: 1,
    borderColor: 'divider',
    // Cible tactile de 44 px sur les écrans tactiles
    '@media (pointer: coarse)': { width: 44, height: 44 },
  };

  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} role="group" aria-label={label}>
      <Typography sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{label}</Typography>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexShrink: 0 }}>
        <IconButton
          size="small"
          color="primary"
          sx={buttonSx}
          aria-label={`Retirer : ${label}`}
          disabled={disabled || value === 0}
          onClick={() => onChange(value - 1)}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography component="output" aria-live="polite" sx={{ minWidth: '2ch', textAlign: 'center', fontWeight: 600 }}>
          {value}
        </Typography>
        <IconButton
          size="small"
          color="primary"
          sx={buttonSx}
          aria-label={`Ajouter : ${label}`}
          disabled={disabled}
          onClick={() => onChange(value + 1)}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Stack>
  );
}
