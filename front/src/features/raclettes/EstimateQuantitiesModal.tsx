import { Box, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { AppModal } from '../../components/common';
import { ASSUMED_STOMACH_SIZE, CHEESE_SLICE_GRAMS, POTATO_AVERAGE_GRAMS } from '../../constants/quantities';
import type { PerPersonQuantities } from '../../constants/quantities';
import { STOMACH_SIZES } from '../../constants/stomach';
import type { Provisions, User } from '../../types';
import { estimateQuantities, formatQuantity } from '../../utils/quantities';
import { pluralize } from '../../utils/raclette';

interface Props {
  open: boolean;
  participants: User[];
  provisions: Record<string, Provisions>;
  onClose: () => void;
}

const ROWS: { key: keyof PerPersonQuantities; label: string; hint?: (grams: number) => string }[] = [
  { key: 'cheeseGrams', label: 'Fromage', hint: (g) => `≈ ${pluralize(Math.ceil(g / CHEESE_SLICE_GRAMS), 'tranche')}` },
  {
    key: 'potatoesGrams',
    label: 'Pommes de terre',
    hint: (g) => `≈ ${pluralize(Math.ceil(g / POTATO_AVERAGE_GRAMS), 'pomme de terre', 'pommes de terre')}`,
  },
  { key: 'charcuterieGrams', label: 'Charcuterie' },
  { key: 'vegetablesGrams', label: 'Légumes' },
];

/** Estimation de ce qu'il faut apporter, d'après l'appétit des participants. */
export function EstimateQuantitiesModal({ open, participants, provisions, onClose }: Props) {
  const { people, needed, planned } = estimateQuantities(participants, provisions);
  const counts = STOMACH_SIZES.map((s) => ({ size: s.value, count: people.filter((p) => p.size === s.value).length })).filter((c) => c.count > 0);
  const assumed = people.filter((p) => p.assumed);

  return (
    <AppModal open={open} title="Estimer les quantités" onClose={onClose}>
      <Stack spacing={2.5} sx={{ pt: 1 }}>
        <Typography>
          Pour <strong>{pluralize(people.length, 'participant')}</strong>, d'après l'appétit de chacun :
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {counts.map(({ size, count }) => (
            <Chip key={size} size="small" variant="outlined" label={`${count} × ${size}`} />
          ))}
        </Stack>

        <TableContainer component={Paper}>
          <Table size="small" aria-label="Quantités estimées">
            <TableHead>
              <TableRow>
                <TableCell>Aliment</TableCell>
                <TableCell align="right">À prévoir</TableCell>
                <TableCell align="right">Déjà prévu</TableCell>
                <TableCell align="right">Reste à apporter</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ROWS.map(({ key, label, hint }) => {
                const missing = Math.max(0, needed[key] - planned[key]);
                return (
                  <TableRow key={key}>
                    <TableCell component="th" scope="row">
                      {label}
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ fontWeight: 600 }}>{formatQuantity(needed[key])}</Box>
                      {hint && (
                        <Typography variant="caption" color="text.secondary">
                          {hint(needed[key])}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">{planned[key] > 0 ? formatQuantity(planned[key]) : '–'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: missing === 0 ? 'success.main' : 'text.primary' }}>
                      {missing === 0 ? 'Couvert' : formatQuantity(missing)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {assumed.length > 0 && (
          <Typography variant="body2" color="text.secondary">
            Taille {ASSUMED_STOMACH_SIZE} supposée pour {assumed.map((p) => p.user.name).join(', ')} (non renseignée sur
            {assumed.length > 1 ? ' leurs profils' : ' son profil'}).
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          Estimation indicative, d'après les quantités par personne couramment conseillées pour une raclette.
        </Typography>
      </Stack>
    </AppModal>
  );
}
