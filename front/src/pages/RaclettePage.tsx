import { Box, Button, Chip, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { EmptyState, PageContainer, PageHeader, StatusChip, UserAvatar } from '../components/common';
import { useApp } from '../context/AppContext';
import { CheeseCounter } from '../features/raclettes/CheeseCounter';
import { formatDate, isUpcoming, participantIds, totalSlices } from '../utils/raclette';

export default function RaclettePage() {
  const { id = '' } = useParams();
  const { currentUser, getRaclette, getUser, setSlices } = useApp();
  const raclette = getRaclette(id);

  if (!raclette) {
    return (
      <PageContainer>
        <EmptyState
          title="Raclette introuvable"
          description="Cette soirée n'existe pas ou a été supprimée."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Retour à l'accueil
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const ids = participantIds(raclette);
  const isParticipant = ids.includes(currentUser.id);
  const upcoming = isUpcoming(raclette.date);

  return (
    <PageContainer>
      <Button component={RouterLink} to="/" color="inherit" sx={{ mb: 2 }}>
        ← Mes raclettes
      </Button>
      <PageHeader title={raclette.place} subtitle={formatDate(raclette.date)} action={<StatusChip upcoming={upcoming} />} />

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' }, alignItems: 'start' }}>
        <Paper sx={{ p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h2" component="h2">
              Participants ({ids.length})
            </Typography>
            <Chip label={`${totalSlices(raclette)} tranches au total`} variant="outlined" size="small" />
          </Stack>
          <List>
            {ids.map((uid) => {
              const user = getUser(uid);
              if (!user) return null;
              return (
                <ListItem key={uid} disablePadding>
                  <ListItemButton component={RouterLink} to={`/profil/${uid}`}>
                    <ListItemAvatar>
                      <UserAvatar name={user.name} />
                    </ListItemAvatar>
                    <ListItemText
                      primary={user.name}
                      secondary={uid === raclette.organizerId ? 'Organisateur' : undefined}
                    />
                    {!upcoming && (
                      <Typography color="text.secondary">{raclette.slices[uid] ?? 0} tranches</Typography>
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Paper>

        {isParticipant && (
          <CheeseCounter
            count={raclette.slices[currentUser.id] ?? 0}
            disabled={upcoming}
            onChange={(n) => setSlices(raclette.id, n)}
          />
        )}
      </Box>
      {isParticipant && upcoming && (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          Le compteur de tranches sera disponible à partir du jour de la raclette.
        </Typography>
      )}
    </PageContainer>
  );
}
