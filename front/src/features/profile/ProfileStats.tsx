import { Box, List, ListItemAvatar, ListItemButton, ListItemText, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { StatCard, UserAvatar } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { pluralize } from '../../utils/raclette';
import { compareWeight, formatNumber, POTATO_GRAMS, SLICE_GRAMS, userStats } from '../../utils/stats';

const twoColumns = { display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' };

export function ProfileStats({ userId }: { userId: string }) {
  const { raclettes, getUser } = useApp();
  const stats = userStats(raclettes, userId);
  const average = (n: number) => formatNumber(stats.tracked ? n / stats.tracked : 0);
  const cheeseKg = (stats.slices * SLICE_GRAMS) / 1000;
  const potatoKg = (stats.potatoes * POTATO_GRAMS) / 1000;
  const max = Math.max(1, ...stats.history.map((m) => m.slices));

  const rows = [
    { label: 'Fromage, toutes variétés (tranches)', total: stats.slices, bold: true },
    ...stats.cheeses.map((c) => ({ label: c.label, total: c.slices, bold: false })),
    { label: 'Pommes de terre', total: stats.potatoes, bold: true },
  ];

  return (
    <Box component="section" aria-labelledby="stats-title" sx={{ display: 'grid', gap: 3, mt: 3 }}>
      <Typography id="stats-title" variant="h2" component="h2">
        Mes statistiques
      </Typography>
      <Box sx={twoColumns}>
        {[
          { label: 'de fromage', kg: cheeseKg },
          { label: 'de pommes de terre', kg: potatoKg },
        ].map(({ label, kg }) => (
          <StatCard
            key={label}
            value={`${formatNumber(kg)} kg`}
            label={`${label}${kg > 0 ? `, ${compareWeight(kg)}` : ''}`}
          />
        ))}
      </Box>

      <Box sx={twoColumns}>
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Dans l'assiette
          </Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Aliment</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Moyenne par raclette</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell sx={{ fontWeight: row.bold ? 600 : 400, pl: row.bold ? 2 : 4 }}>{row.label}</TableCell>
                    <TableCell align="right">{row.total}</TableCell>
                    <TableCell align="right">{average(row.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Sur {pluralize(stats.tracked, 'raclette renseignée', 'raclettes renseignées')}. Estimation : {SLICE_GRAMS} g
            par tranche, {POTATO_GRAMS} g par pomme de terre.
          </Typography>
        </Paper>

        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Meilleurs copains de raclette
          </Typography>
          {stats.buddies.length === 0 && <Typography color="text.secondary">Pas encore de soirée partagée.</Typography>}
          <List>
            {stats.buddies.map(([id, count]) => {
              const buddy = getUser(id);
              if (!buddy) return null;
              return (
                <ListItemButton key={id} component={RouterLink} to={`/profil/${id}`}>
                  <ListItemAvatar>
                    <UserAvatar name={buddy.name} />
                  </ListItemAvatar>
                  <ListItemText primary={buddy.name} secondary={`${pluralize(count, 'raclette')} ensemble`} />
                </ListItemButton>
              );
            })}
          </List>
        </Paper>
      </Box>

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h2" component="h2" gutterBottom>
          Fromage mangé par mois (tranches)
        </Typography>
        {stats.history.length === 0 ? (
          <Typography color="text.secondary">Aucune tranche enregistrée sur les 12 derniers mois.</Typography>
        ) : (
          <Box component="ul" sx={{ display: 'flex', gap: 1, p: 0, pb: 1, m: 0, listStyle: 'none', overflowX: 'auto' }}>
            {stats.history.map(({ date, slices }) => (
              <Box component="li" key={date.getTime()} sx={{ flex: '1 0 44px', maxWidth: 72, textAlign: 'center' }}>
                <Box sx={{ height: 180, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                  <Typography variant="body2">{slices}</Typography>
                  <Box sx={{ height: `${(slices / max) * 150}px`, bgcolor: 'secondary.main', borderRadius: '4px 4px 0 0' }} />
                </Box>
                <Typography variant="caption" color="text.secondary" noWrap component="p">
                  {date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Paper>
    </Box>
  );
}
