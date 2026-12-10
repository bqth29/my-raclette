import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import { AppModal } from '../../components/common';
import type { CheeseType } from '../../constants/cheeses';
import type { Provisions } from '../../types';
import { AddCheeseForm } from './AddCheeseForm';

interface FormValues {
  cheeses: Record<string, string>;
  potatoes: string;
  charcuterie: string;
  vegetables: string;
  wine: string;
  cost: string;
}

const str = (n: number) => (n > 0 ? String(n) : '');
const toNumber = (value: string) => Math.max(0, Math.round(Number(value)) || 0);

/** Montant saisi en euros (virgule ou point) converti en centimes : 0 si vide, null si invalide. */
const parseCostCents = (value: string): number | null => {
  const text = value.trim().replace(',', '.');
  if (!text) return 0;
  const euros = Number(text);
  return Number.isFinite(euros) && euros >= 0 ? Math.round(euros * 100) : null;
};

const costToInput = (cents: number) => (cents > 0 ? String(cents / 100).replace('.', ',') : '');

const toForm = (p: Provisions): FormValues => ({
  cheeses: Object.fromEntries(Object.entries(p.cheeses).map(([id, g]): [string, string] => [id, str(g)])),
  potatoes: str(p.potatoesGrams),
  charcuterie: str(p.charcuterieGrams),
  vegetables: str(p.vegetablesGrams),
  wine: str(p.wineBottles),
  cost: costToInput(p.costCents),
});

const gridSx = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } };

interface FieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
}

function QuantityField({ label, unit, value, onChange }: FieldProps) {
  return (
    <TextField
      size="small"
      type="number"
      label={label}
      placeholder="0"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{
        htmlInput: { min: 0, step: unit === 'g' ? 50 : 1 },
        input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
      }}
    />
  );
}

interface Props {
  open: boolean;
  /** Provisions déjà enregistrées par l'utilisateur (pré-remplissage) */
  initial: Provisions;
  cheeses: CheeseType[];
  onClose: () => void;
  onSubmit: (provisions: Provisions) => Promise<void>;
  /** Ajoute une variété à la raclette (partagée avec la liste « Ce que j'ai mangé ») */
  onAddCheese: (label: string) => Promise<void>;
}

export function ProvisionsFormModal({ open, initial, cheeses, onClose, onSubmit, onAddCheese }: Props) {
  const [values, setValues] = useState<FormValues>(() => toForm(initial));
  const [loading, setLoading] = useState(false);
  const [costError, setCostError] = useState(false);

  // Recharge les provisions enregistrées à chaque ouverture de la modale.
  useEffect(() => {
    if (open) {
      setValues(toForm(initial));
      setCostError(false);
    }
  }, [open]);

  const set = (key: Exclude<keyof FormValues, 'cheeses'>) => (value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const costCents = parseCostCents(values.cost);
    if (costCents === null) {
      setCostError(true);
      return;
    }
    const provisions: Provisions = {
      cheeses: Object.fromEntries(
        cheeses
          .map((c): [string, number] => [c.id, toNumber(values.cheeses[c.id] ?? '')])
          .filter(([, grams]) => grams > 0),
      ),
      potatoesGrams: toNumber(values.potatoes),
      charcuterieGrams: toNumber(values.charcuterie),
      vegetablesGrams: toNumber(values.vegetables),
      wineBottles: toNumber(values.wine),
      costCents,
    };
    setLoading(true);
    await onSubmit(provisions);
    setLoading(false);
  };

  return (
    <AppModal
      open={open}
      title="Ajouter des provisions"
      submitLabel="Enregistrer"
      loading={loading}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <Box sx={{ pt: 1 }}>
        <Typography variant="h3" component="h3" sx={{ mb: 1.5 }}>
          Fromages
        </Typography>
        <Box sx={gridSx}>
          {cheeses.map((c) => (
            <QuantityField
              key={c.id}
              label={c.label}
              unit="g"
              value={values.cheeses[c.id] ?? ''}
              onChange={(v) => setValues((prev) => ({ ...prev, cheeses: { ...prev.cheeses, [c.id]: v } }))}
            />
          ))}
        </Box>
        <Box sx={{ mt: 2 }}>
          <AddCheeseForm existingLabels={cheeses.map((c) => c.label)} onAdd={onAddCheese} />
        </Box>

        <Typography variant="h3" component="h3" sx={{ mt: 3, mb: 1.5 }}>
          Autres provisions
        </Typography>
        <Box sx={gridSx}>
          <QuantityField label="Pommes de terre" unit="g" value={values.potatoes} onChange={set('potatoes')} />
          <QuantityField label="Charcuterie" unit="g" value={values.charcuterie} onChange={set('charcuterie')} />
          <QuantityField label="Légumes" unit="g" value={values.vegetables} onChange={set('vegetables')} />
          <QuantityField label="Vin" unit="bouteilles" value={values.wine} onChange={set('wine')} />
        </Box>

        <Typography variant="h3" component="h3" sx={{ mt: 3, mb: 1.5 }}>
          Coût
        </Typography>
        <TextField
          size="small"
          fullWidth
          label="Total payé"
          placeholder="0,00"
          value={values.cost}
          error={costError}
          helperText={
            costError ? 'Saisissez un montant valide, par exemple 12,50.' : 'Ce que vous avez payé pour tout ce que vous apportez.'
          }
          onChange={(e) => {
            set('cost')(e.target.value);
            setCostError(false);
          }}
          slotProps={{
            htmlInput: { inputMode: 'decimal' },
            input: { endAdornment: <InputAdornment position="end">€</InputAdornment> },
          }}
        />
      </Box>
    </AppModal>
  );
}
