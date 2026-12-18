import { useState } from 'react';
import { Button, Paper, Typography } from '@mui/material';
import { EmptyState, PageContainer, PageHeader, Toast, useToast } from '../components/common';
import { useApp } from '../context/AppContext';
import { useLayoutContext } from '../components/layout/layoutContext';
import { InvitationsSection } from '../features/raclettes/InvitationsSection';
import { JoinRequestsSection } from '../features/raclettes/JoinRequestsSection';
import { RaclettesTable } from '../features/raclettes/RaclettesTable';
import { EditRacletteModal } from '../features/raclettes/EditRacletteModal';
import { NextBanner } from '../features/raclettes/NextBanner';
import type { Raclette } from '../types';
import { invitationOf, participantIds } from '../utils/raclette';

export default function HomePage() {
  const { currentUser, users, friends, raclettes } = useApp();
  const { openCreateRaclette } = useLayoutContext();
  const { notify, toastProps } = useToast();

  const [editing, setEditing] = useState<Raclette | null>(null);

  const mine = raclettes
    .filter((r) => participantIds(r).includes(currentUser.id))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <PageContainer>
      <NextBanner raclettes={mine} />
      <PageHeader
        title={`Bonjour, ${currentUser.name}`}
        subtitle="Retrouvez vos soirées raclette passées et à venir."
        action={
          // Sur téléphone, c'est le bouton « + » de la barre du bas qui ajoute une raclette
          <Button variant="contained" color="secondary" size="large" onClick={openCreateRaclette} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            + Ajouter une raclette
          </Button>
        }
      />

      <InvitationsSection notify={notify} />
      <JoinRequestsSection notify={notify} />

      <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
        Mes raclettes
      </Typography>
      {mine.length > 0 ? (
        <RaclettesTable raclettes={mine} currentUserId={currentUser.id} onEdit={setEditing} />
      ) : (
        <Paper>
          <EmptyState
            title="Aucune raclette pour le moment"
            description="Planifiez votre première soirée en quelques clics."
            action={
              <Button variant="contained" onClick={openCreateRaclette}>
                + Ajouter une raclette
              </Button>
            }
          />
        </Paper>
      )}

      {editing && (
        <EditRacletteModal
          raclette={editing}
          // Les amis, plus les personnes déjà invitées (via le lien) : sans elles, enregistrer les retirerait.
          guestOptions={users.filter(
            (u) =>
              u.id !== editing.organizerId &&
              (friends.some((friend) => friend.id === u.id) || invitationOf(editing, u.id)),
          )}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null);
            notify(message);
          }}
        />
      )}
      <Toast {...toastProps} />
    </PageContainer>
  );
}
