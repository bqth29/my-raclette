import { Chip } from '@mui/material';

export function StatusChip({ upcoming }: { upcoming: boolean }) {
  return upcoming ? (
    <Chip size="small" color="secondary" label="À venir" />
  ) : (
    <Chip size="small" variant="outlined" label="Passée" />
  );
}
