import { Box, Divider, Paper, Stack, Typography } from '@mui/material';
import { CounterField } from '../../components/common';
import type { CheeseType } from '../../constants/cheeses';
import type { Consumption } from '../../types';
import { pluralize, totalSlices } from '../../utils/raclette';
import { AddCheeseForm } from './AddCheeseForm';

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
  consumption: Consumption;
  /** Liste complète : variétés par défaut + variétés ajoutées pour cette raclette */
  cheeses: CheeseType[];
  disabled?: boolean;
  onChange: (next: Consumption) => void;
  onAddCheese: (label: string) => Promise<void>;
}

export function ConsumptionTracker({ consumption, cheeses, disabled, onChange, onAddCheese }: Props) {
  const slices = totalSlices(consumption);

  const setPotatoes = (potatoes: number) => onChange({ ...consumption, potatoes });
  const setCheese = (id: string, count: number) =>
    onChange({ ...consumption, cheeses: { ...consumption.cheeses, [id]: count } });

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h2" component="h2" gutterBottom>
        Ce que j'ai mangé
      </Typography>

      <Stack spacing={2} sx={{ mt: 2 }}>
        <CounterField label="Pommes de terre" value={consumption.potatoes} disabled={disabled} onChange={setPotatoes} />

        <Divider />

        <Typography variant="h3" component="h3">
          Fromage : {pluralize(slices, 'tranche')}
        </Typography>
        {cheeses.map(({ id, label }) => (
          <CounterField
            key={id}
            label={label}
            value={consumption.cheeses[id] ?? 0}
            disabled={disabled}
            onChange={(n) => setCheese(id, n)}
          />
        ))}

        <AddCheeseForm existingLabels={cheeses.map((c) => c.label)} disabled={disabled} onAdd={onAddCheese} />
      </Stack>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 3, minHeight: 32 }} aria-hidden="true">
        {Array.from({ length: Math.min(slices, MAX_SHOWN) }).map((_, i) => (
          <Slice key={i} />
        ))}
        {slices > MAX_SHOWN && <Typography color="text.secondary">+{slices - MAX_SHOWN}</Typography>}
      </Box>
    </Paper>
  );
}
