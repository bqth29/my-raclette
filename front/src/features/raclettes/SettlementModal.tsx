import { Box, List, ListItem, ListItemText, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { AppModal } from '../../components/common';
import type { Provisions, User } from '../../types';
import { formatEuros } from '../../utils/raclette';
import { computeSettlement } from '../../utils/settlement';

interface Props {
  open: boolean;
  participants: User[];
  /** Provisions par id d'utilisateur (le coût payé sert de base au calcul) */
  provisions: Record<string, Provisions>;
  onClose: () => void;
}

export function SettlementModal({ open, participants, provisions, onClose }: Props) {
  const names = Object.fromEntries(participants.map((u) => [u.id, u.name]));
  const paid = Object.fromEntries(participants.map((u) => [u.id, provisions[u.id]?.costCents ?? 0]));
  const { totalCents, balances, transfers } = computeSettlement(
    participants.map((u) => u.id),
    paid,
  );
  const share = participants.length > 0 ? Math.round(totalCents / participants.length) : 0;

  return (
    <AppModal open={open} title="Remboursements" onClose={onClose}>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Les dépenses sont réparties à parts égales entre les {participants.length} participants.
      </Typography>

      <Stack direction="row" flexWrap="wrap" useFlexGap spacing={{ xs: 3, sm: 5 }} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h2" component="p">
            {formatEuros(totalCents)}
          </Typography>
          <Typography color="text.secondary">Total des dépenses</Typography>
        </Box>
        <Box>
          <Typography variant="h2" component="p">
            {formatEuros(share)}
          </Typography>
          <Typography color="text.secondary">Part par personne</Typography>
        </Box>
      </Stack>

      <Typography variant="h3" component="h3">
        Virements proposés
      </Typography>
      {transfers.length > 0 ? (
        <List disablePadding sx={{ mb: 3 }}>
          {transfers.map((t) => (
            <ListItem
              key={`${t.fromId}-${t.toId}`}
              divider
              disableGutters
              // Pas de `secondaryAction` : il recouvrait le texte quand les noms sont longs
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}
            >
              <ListItemText primary={`${names[t.fromId]} rembourse ${names[t.toId]}`} sx={{ minWidth: 0, overflowWrap: 'anywhere' }} />
              <Typography sx={{ fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' }}>{formatEuros(t.amountCents)}</Typography>
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
          {totalCents === 0
            ? 'Aucune dépense saisie, il n\'y a rien à rembourser. Chaque participant peut indiquer ce qu\'il a payé dans « Ajouter des provisions ».'
            : 'Les comptes sont équilibrés, personne ne doit rien.'}
        </Typography>
      )}

      <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
        Détail par participant
      </Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" aria-label="Détail par participant">
          <TableHead>
            <TableRow>
              <TableCell>Participant</TableCell>
              <TableCell align="right">A payé</TableCell>
              <TableCell align="right">Sa part</TableCell>
              <TableCell align="right">Solde</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {balances.map((b) => (
              <TableRow key={b.userId}>
                <TableCell component="th" scope="row">
                  {names[b.userId]}
                </TableCell>
                <TableCell align="right">{formatEuros(b.paidCents)}</TableCell>
                <TableCell align="right">{formatEuros(b.shareCents)}</TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 600,
                    color: b.balanceCents > 0 ? 'success.main' : b.balanceCents < 0 ? 'error.main' : 'text.secondary',
                  }}
                >
                  {b.balanceCents > 0 ? '+' : ''}
                  {formatEuros(b.balanceCents)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </AppModal>
  );
}
