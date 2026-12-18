import { Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import { AvatarStack, StatusChip } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { Raclette, User } from '../../types';
import { countInvitations, formatDate, isUpcoming, participantIds } from '../../utils/raclette';

interface Props {
  raclettes: Raclette[];
  currentUserId: string;
  onEdit: (raclette: Raclette) => void;
}

export function RaclettesTable({ raclettes, currentUserId, onEdit }: Props) {
  const { getUser } = useApp();
  const compact = useMediaQuery(useTheme().breakpoints.down('sm'));

  // Sur smartphone, un tableau à cinq colonnes déborde : on affiche une carte par raclette.
  if (compact) {
    return (
      <Stack component="ul" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label="Mes raclettes">
        {raclettes.map((r) => {
          const pending = countInvitations(r, 'pending');
          return (
            <Paper component="li" key={r.id} sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{r.place}</Typography>
                  <Typography color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                    {formatDate(r.date)}
                  </Typography>
                </Box>
                <StatusChip upcoming={isUpcoming(r.date)} />
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }}>
                <AvatarStack users={participantIds(r).map(getUser).filter((u): u is User => !!u)} />
                <Box component="span">{participantIds(r).length}</Box>
                {pending > 0 && (
                  <Typography variant="caption" color="text.secondary">
                    + {pending} en attente
                  </Typography>
                )}
              </Stack>
              <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                <Button component={RouterLink} to={`/raclette/${r.id}`} variant="outlined" sx={{ flex: 1 }}>
                  Voir ma raclette
                </Button>
                {r.organizerId === currentUserId && (
                  <Button onClick={() => onEdit(r)} sx={{ flexShrink: 0 }}>
                    Modifier
                  </Button>
                )}
              </Stack>
            </Paper>
          );
        })}
      </Stack>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table aria-label="Mes raclettes">
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Lieu</TableCell>
            <TableCell align="right">Participants</TableCell>
            <TableCell>Statut</TableCell>
            <TableCell align="right">
              <span style={{ position: 'absolute', left: -9999 }}>Actions</span>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {raclettes.map((r) => (
            <TableRow key={r.id} hover>
              <TableCell sx={{ textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{formatDate(r.date)}</TableCell>
              <TableCell>{r.place}</TableCell>
              <TableCell align="right">
                <Stack alignItems="flex-end">
                  <Stack direction="row" spacing={1} alignItems="center">
                    <AvatarStack users={participantIds(r).map(getUser).filter((u): u is User => !!u)} />
                    <Box component="span">{participantIds(r).length}</Box>
                  </Stack>
                  {countInvitations(r, 'pending') > 0 && (
                    <Typography variant="caption" color="text.secondary">
                      + {countInvitations(r, 'pending')} en attente
                    </Typography>
                  )}
                </Stack>
              </TableCell>
              <TableCell>
                <StatusChip upcoming={isUpcoming(r.date)} />
              </TableCell>
              <TableCell align="right">
                {r.organizerId === currentUserId && (
                  <Button size="small" onClick={() => onEdit(r)} sx={{ mr: 1 }}>
                    Modifier
                  </Button>
                )}
                <Button component={RouterLink} to={`/raclette/${r.id}`} size="small" variant="outlined">
                  Voir ma raclette
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
