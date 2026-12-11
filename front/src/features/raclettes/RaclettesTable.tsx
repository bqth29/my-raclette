import { Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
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
