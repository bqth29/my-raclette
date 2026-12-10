import { useState } from 'react';
import { Box, Button, Chip, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { EmptyState, PageContainer, PageHeader, StatusChip, Toast, UserAvatar } from '../components/common';
import { useApp } from '../context/AppContext';
import { CheesemongerCard } from '../features/raclettes/CheesemongerCard';
import { ConsumptionTracker } from '../features/raclettes/ConsumptionTracker';
import { ProvisionsFormModal } from '../features/raclettes/ProvisionsFormModal';
import { ProvisionsTable } from '../features/raclettes/ProvisionsTable';
import { SettlementModal } from '../features/raclettes/SettlementModal';
import { Appliances } from '../features/raclettes/Appliances';
import { Souvenirs } from '../features/raclettes/Souvenirs';
import type { Provisions, User } from '../types';
import {
  emptyConsumption,
  emptyProvisions,
  formatDate,
  isUpcoming,
  participantIds,
  pluralize,
  racletteCheeses,
  racletteTotalSlices,
  totalSlices,
} from '../utils/raclette';

export default function RaclettePage() {
  const { id = '' } = useParams();
  const { currentUser, getRaclette, getUser, setConsumption, addCheese, setCheesemonger, setProvisions } = useApp();
  const [toast, setToast] = useState<string | null>(null);
  const [provisionsOpen, setProvisionsOpen] = useState(false);
  const [settlementOpen, setSettlementOpen] = useState(false);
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
  const isOrganizer = currentUser.id === raclette.organizerId;
  const upcoming = isUpcoming(raclette.date);

  const cheeses = racletteCheeses(raclette);
  const participants = ids.map((uid) => getUser(uid)).filter((u): u is User => !!u);

  const handleAddCheese = async (label: string) => {
    await addCheese(raclette.id, label);
    setToast(`« ${label} » ajouté à la liste de tous les participants.`);
  };

  const handleSaveCheesemonger = async (name: string) => {
    await setCheesemonger(raclette.id, name);
    setToast(name ? 'Fromager enregistré.' : 'Fromager supprimé.');
  };

  const handleSaveProvisions = async (provisions: Provisions) => {
    await setProvisions(raclette.id, provisions);
    setProvisionsOpen(false);
    setToast('Provisions enregistrées, le tableau est à jour pour tous les participants.');
  };

  return (
    <PageContainer>
      <Button component={RouterLink} to="/" color="inherit" sx={{ mb: 2 }}>
        ← Mes raclettes
      </Button>
      <PageHeader title={raclette.place} subtitle={formatDate(raclette.date)} action={<StatusChip upcoming={upcoming} />} />

      <Box sx={{ mb: 3 }}>
        <CheesemongerCard
          key={raclette.id}
          value={raclette.cheesemonger}
          editable={isParticipant}
          onSave={handleSaveCheesemonger}
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' }, alignItems: 'start' }}>
        <Paper sx={{ p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h2" component="h2">
              Participants ({ids.length})
            </Typography>
            <Chip label={`${pluralize(racletteTotalSlices(raclette), 'tranche')} au total`} variant="outlined" size="small" />
          </Stack>
          <List>
            {ids.map((uid) => {
              const user = getUser(uid);
              if (!user) return null;
              const consumption = raclette.consumptions[uid];
              const eaten =
                !upcoming && consumption
                  ? `${pluralize(totalSlices(consumption), 'tranche')} de fromage, ${pluralize(consumption.potatoes, 'pomme de terre', 'pommes de terre')}`
                  : null;
              const secondary = [uid === raclette.organizerId ? 'Organisateur' : null, eaten].filter(Boolean).join(' – ');
              return (
                <ListItem key={uid} disablePadding>
                  <ListItemButton component={RouterLink} to={`/profil/${uid}`}>
                    <ListItemAvatar>
                      <UserAvatar name={user.name} />
                    </ListItemAvatar>
                    <ListItemText primary={user.name} secondary={secondary || undefined} />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Paper>

        {isParticipant && (
          <ConsumptionTracker
            consumption={raclette.consumptions[currentUser.id] ?? emptyConsumption()}
            cheeses={racletteCheeses(raclette)}
            disabled={upcoming}
            onChange={(next) => setConsumption(raclette.id, next)}
            onAddCheese={handleAddCheese}
          />
        )}
      </Box>
      {isParticipant && upcoming && (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          Le suivi de ce que vous mangez sera disponible à partir du jour de la raclette.
        </Typography>
      )}
      <Box component="section" sx={{ mt: 5 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2 }}>
          <Typography variant="h2" component="h2">
            Qui amène quoi ?
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {isOrganizer && (
              <Button variant="outlined" onClick={() => setSettlementOpen(true)}>
                Remboursements
              </Button>
            )}
            {isParticipant && (
              <Button variant="contained" onClick={() => setProvisionsOpen(true)}>
                Ajouter des provisions
              </Button>
            )}
          </Box>
        </Box>
        <ProvisionsTable participants={participants} provisions={raclette.provisions} cheeses={cheeses} />
      </Box>

      <Appliances raclette={raclette} participants={participants} />

      <Souvenirs key={raclette.id} raclette={raclette} />

      {isParticipant && (
        <ProvisionsFormModal
          open={provisionsOpen}
          initial={raclette.provisions[currentUser.id] ?? emptyProvisions()}
          cheeses={cheeses}
          onClose={() => setProvisionsOpen(false)}
          onSubmit={handleSaveProvisions}
          onAddCheese={handleAddCheese}
        />
      )}
      {isOrganizer && (
        <SettlementModal
          open={settlementOpen}
          participants={participants}
          provisions={raclette.provisions}
          onClose={() => setSettlementOpen(false)}
        />
      )}
      <Toast message={toast} onClose={() => setToast(null)} />
    </PageContainer>
  );
}
