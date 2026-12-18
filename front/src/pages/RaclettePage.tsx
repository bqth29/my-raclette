import { useState } from 'react';
import { Alert, Box, Button, Chip, Link, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom';
import { EmptyState, PageContainer, PageHeader, StatusChip, Toast, UserAvatar, useToast } from '../components/common';
import { useApp } from '../context/AppContext';
import { EstimateQuantitiesModal } from '../features/raclettes/EstimateQuantitiesModal';
import { CheesemongerCard } from '../features/raclettes/CheesemongerCard';
import { InvitationChip } from '../features/raclettes/InvitationChip';
import { InvitationModal } from '../features/raclettes/InvitationModal';
import { InviteLink } from '../features/raclettes/InviteLink';
import { useInvitationActions } from '../features/raclettes/useInvitationActions';
import { useJoinRequestActions } from '../features/raclettes/useJoinRequestActions';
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
  invitationOf,
  isUpcoming,
  mapsDirectionsUrl,
  participantIds,
  pluralize,
  racletteCheeses,
  racletteTotalSlices,
  sortedInvitations,
  totalSlices,
} from '../utils/raclette';

export default function RaclettePage() {
  const { id = '' } = useParams();
  const { currentUser, getRaclette, getUser, setConsumption, addCheese, setCheesemonger, setProvisions } = useApp();
  const { notify, toastProps } = useToast();
  const invitationActions = useInvitationActions(notify);
  const joinRequestActions = useJoinRequestActions(notify);
  const location = useLocation();
  const [invitationModalDismissed, setInvitationModalDismissed] = useState(false);
  const [provisionsOpen, setProvisionsOpen] = useState(false);
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [estimateOpen, setEstimateOpen] = useState(false);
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
  const myInvitation = invitationOf(raclette, currentUser.id);
  const organizer = getUser(raclette.organizerId);

  const cheeses = racletteCheeses(raclette);
  const participants = ids.map((uid) => getUser(uid)).filter((u): u is User => !!u);

  const handleAddCheese = async (label: string) => {
    await addCheese(raclette.id, label);
    notify(`« ${label} » ajouté à la liste de tous les participants.`);
  };

  const handleSaveCheesemonger = async (name: string) => {
    await setCheesemonger(raclette.id, name);
    notify(name ? 'Fromager enregistré.' : 'Fromager supprimé.');
  };

  const handleSaveProvisions = async (provisions: Provisions) => {
    await setProvisions(raclette.id, provisions);
    setProvisionsOpen(false);
    notify('Provisions enregistrées, le tableau est à jour pour tous les participants.');
  };

  return (
    <PageContainer>
      <Button component={RouterLink} to="/" color="inherit" sx={{ mb: 2 }}>
        ← Mes raclettes
      </Button>
      <PageHeader
        title={raclette.place}
        subtitle={
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={1} alignItems="center">
              <CalendarMonthOutlinedIcon fontSize="small" aria-hidden />
              <span>{formatDate(raclette.date)}</span>
            </Stack>
            {raclette.address && (
              <Stack direction="row" spacing={1} alignItems="center">
                <LocationOnOutlinedIcon fontSize="small" aria-hidden />
                <Link
                  href={mapsDirectionsUrl(raclette.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="hover"
                  title="Ouvrir l'itinéraire dans une application de cartes"
                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                >
                  {raclette.address}
                  <OpenInNewIcon sx={{ fontSize: 14 }} titleAccess="(s'ouvre dans un nouvel onglet)" />
                </Link>
              </Stack>
            )}
          </Stack>
        }
        action={
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            {isOrganizer && upcoming && <InviteLink raclette={raclette} />}
            <StatusChip upcoming={upcoming} />
          </Stack>
        }
      />

      {myInvitation?.status === 'pending' && upcoming && (
        <Alert
          severity="info"
          sx={{
            mb: 3,
            alignItems: 'center',
            // Sur mobile, les boutons passent sous le message au lieu de l'écraser
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            '& .MuiAlert-message': { minWidth: 0, flex: { xs: '1 1 0', sm: '1 1 auto' } },
            '& .MuiAlert-action': {
              width: { xs: '100%', sm: 'auto' },
              ml: { xs: 0, sm: 'auto' },
              mr: { xs: 0, sm: '-8px' },
              pl: { xs: 0, sm: 2 },
              pt: { xs: 1, sm: '4px' },
            },
          }}
          action={
            <Stack direction="row" spacing={1}>
              <Button variant="contained" size="small" disabled={invitationActions.busy} onClick={() => invitationActions.accept(raclette)}>
                Accepter
              </Button>
              <Button variant="outlined" size="small" color="inherit" disabled={invitationActions.busy} onClick={() => invitationActions.decline(raclette)}>
                Refuser
              </Button>
            </Stack>
          }
        >
          {organizer ? `${organizer.name} vous invite à cette raclette.` : 'Vous êtes invité(e) à cette raclette.'} Venez-vous ?
        </Alert>
      )}
      {myInvitation?.status === 'to_validate' && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Votre demande a bien été envoyée : {organizer ? organizer.name : "l'organisateur"} doit encore valider votre venue.
        </Alert>
      )}
      {myInvitation?.status === 'declined' && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Vous avez refusé l'invitation à cette raclette.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
        <Stack spacing={3}>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
              <Typography variant="h2" component="h2">
                Participants ({ids.length})
              </Typography>
              <Chip label={`${pluralize(racletteTotalSlices(raclette), 'tranche')} au total`} variant="outlined" size="small" />
            </Stack>
            <List>
              {[{ uid: raclette.organizerId, status: null }, ...sortedInvitations(raclette).map((i) => ({ uid: i.userId, status: i.status }))].map(
                ({ uid, status }) => {
                  const user = getUser(uid);
                  if (!user) return null;
                  const consumption = raclette.consumptions[uid];
                  const eaten =
                    !upcoming && consumption && (status === null || status === 'accepted')
                      ? `${pluralize(totalSlices(consumption), 'tranche')} de fromage, ${pluralize(consumption.potatoes, 'pomme de terre', 'pommes de terre')}`
                      : null;
                  const secondary = [uid === raclette.organizerId ? 'Organisateur' : null, eaten].filter(Boolean).join(' – ');
                  return (
                    <ListItem key={uid} disablePadding sx={{ flexWrap: 'wrap', columnGap: 1 }}>
                      <ListItemButton component={RouterLink} to={`/profil/${uid}`} sx={{ flex: '1 1 220px' }}>
                        <ListItemAvatar>
                          <UserAvatar name={user.name} />
                        </ListItemAvatar>
                        <ListItemText primary={user.name} secondary={secondary || undefined} />
                        {status && <InvitationChip status={status} />}
                      </ListItemButton>
                      {isOrganizer && upcoming && status === 'to_validate' && (
                        <Stack direction="row" spacing={1} sx={{ pl: 2, pb: 1 }}>
                          <Button variant="contained" size="small" disabled={joinRequestActions.busy} onClick={() => joinRequestActions.approve({ raclette, user })}>
                            Valider
                          </Button>
                          <Button variant="outlined" size="small" disabled={joinRequestActions.busy} onClick={() => joinRequestActions.refuse({ raclette, user })}>
                            Refuser
                          </Button>
                        </Stack>
                      )}
                    </ListItem>
                  );
                },
              )}
            </List>
          </Paper>
          <Appliances raclette={raclette} participants={participants} />
        </Stack>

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

      <Box component="section" sx={{ mt: { xs: 4, md: 5 } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2 }}>
          <Typography variant="h2" component="h2">
            Qui amène quoi ?
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, flexWrap: 'wrap', gap: 1, width: { xs: '100%', sm: 'auto' } }}>
            {isParticipant && (
              <Button variant="outlined" onClick={() => setSettlementOpen(true)}>
                Remboursements
              </Button>
            )}
            <Button variant="outlined" onClick={() => setEstimateOpen(true)}>
              Estimer les quantités
            </Button>
            {isParticipant && (
              <Button variant="contained" onClick={() => setProvisionsOpen(true)}>
                Ajouter des provisions
              </Button>
            )}
          </Box>
        </Box>
        <ProvisionsTable participants={participants} provisions={raclette.provisions} cheeses={cheeses} />
      </Box>

      <Box component="section" sx={{ mt: { xs: 4, md: 5 } }}>
        <Box sx={{ mb: 3, gap: 2 }}>
          <CheesemongerCard
            key={raclette.id}
            value={raclette.cheesemonger}
            editable={isParticipant}
            onSave={handleSaveCheesemonger}
          />
        </Box>
      </Box>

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
      {isParticipant && (
        <SettlementModal
          open={settlementOpen}
          participants={participants}
          provisions={raclette.provisions}
          onClose={() => setSettlementOpen(false)}
        />
      )}
      <EstimateQuantitiesModal
        open={estimateOpen}
        participants={participants}
        provisions={raclette.provisions}
        onClose={() => setEstimateOpen(false)}
      />
      <InvitationModal
        open={
          !invitationModalDismissed &&
          upcoming &&
          myInvitation?.status === 'pending' &&
          !!(location.state as { invitationLink?: boolean } | null)?.invitationLink
        }
        raclette={raclette}
        organizerName={organizer?.name}
        needsApproval={!!myInvitation?.viaLink}
        busy={invitationActions.busy}
        onAccept={() => invitationActions.accept(raclette)}
        onDecline={() => invitationActions.decline(raclette)}
        onClose={() => setInvitationModalDismissed(true)}
      />
      <Toast {...toastProps} />
    </PageContainer>
  );
}
