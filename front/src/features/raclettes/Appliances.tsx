import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { AppModal } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { Raclette, User } from '../../types';
import { pluralize } from '../../utils/raclette';

export function Appliances({ raclette, participants }: { raclette: Raclette; participants: User[] }) {
  const { currentUser, updateRaclette } = useApp();
  const [pans, setPans] = useState<string | null>(null);
  const appliances = raclette.appliances ?? {};
  const mine = appliances[currentUser.id];
  const rows = participants.filter((u) => appliances[u.id]);
  const total = rows.reduce((sum, u) => sum + appliances[u.id], 0);
  const missing = participants.length - total;
  const valid = Number.isInteger(Number(pans)) && Number(pans) > 0;

  const save = (value: number | undefined) => {
    const next = { ...appliances };
    if (value) next[currentUser.id] = value;
    else delete next[currentUser.id];
    return updateRaclette(raclette.id, { appliances: next });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    await save(Number(pans));
    setPans(null);
  };

  return (
    <Box component="section" sx={{ mt: 5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 2, mb: 2 }}>
        <Typography variant="h2" component="h2">
          Les appareils
        </Typography>
        {participants.some((u) => u.id === currentUser.id) && (
          <Box>
            {mine && <Button onClick={() => save(undefined)}>Retirer le mien</Button>}
            <Button variant="contained" onClick={() => setPans(String(mine ?? currentUser.appliance?.pans ?? ''))}>
              {mine ? 'Modifier mon appareil' : 'Ajouter un appareil'}
            </Button>
          </Box>
        )}
      </Box>
      {missing > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Il manque {pluralize(missing, 'poêlon')} pour {participants.length} personnes à table.
        </Alert>
      )}
      <Paper sx={{ overflowX: 'auto' }}>
        <Table aria-label="Appareils à raclette">
          <TableHead>
            <TableRow>
              <TableCell>Personne</TableCell>
              <TableCell>Marque</TableCell>
              <TableCell align="right">Poêlons</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((u) => (
              <TableRow key={u.id}>
                <TableCell>{u.name}</TableCell>
                <TableCell>{u.appliance?.brand || '–'}</TableCell>
                <TableCell align="right">{appliances[u.id]}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={2} sx={{ fontWeight: 600 }}>Total</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>{total}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Paper>
      <AppModal open={pans !== null} title="Mon appareil" submitLabel="Enregistrer" onClose={() => setPans(null)} onSubmit={handleSubmit}>
        <TextField
          fullWidth
          autoFocus
          type="number"
          label="Nombre de poêlons"
          value={pans ?? ''}
          onChange={(e) => setPans(e.target.value)}
          error={!!pans && !valid}
          helperText="Un nombre entier, au moins 1."
          sx={{ mt: 1 }}
        />
      </AppModal>
    </Box>
  );
}
