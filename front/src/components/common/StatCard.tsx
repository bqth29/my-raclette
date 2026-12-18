import { Paper, Typography } from '@mui/material';

export function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <Paper sx={{ p: { xs: 2.5, sm: 3 } }}>
      <Typography variant="h1" component="p" sx={{ fontSize: { xs: '2rem', sm: '2.5rem' } }}>
        {value}
      </Typography>
      <Typography color="text.secondary">{label}</Typography>
    </Paper>
  );
}
