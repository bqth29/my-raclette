import { useState } from 'react';
import { Button, Paper, Typography } from '@mui/material';
import { EmptyState, PageContainer, PageHeader, Toast, useToast } from '../components/common';
import { useApp } from '../context/AppContext';
import { InvitationsSection } from '../features/raclettes/InvitationsSection';
import { JoinRequestsSection } from '../features/raclettes/JoinRequestsSection';
import { RacletteFormModal } from '../features/raclettes/RacletteFormModal';
import { RaclettesTable } from '../features/raclettes/RaclettesTable';
import { EditRacletteModal } from '../features/raclettes/EditRacletteModal';
import { NextBanner } from '../features/raclettes/NextBanner';
import type { NewRacletteInput, Raclette } from '../types';
import { invitationOf, participantIds } from '../utils/raclette';

export default function HomePage() {
  const { currentUser, users, friends, raclettes, addRaclette } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const { notify, toastProps } = useToast();

  const [editing, setEditing] = useState<Raclette | null>(null);

  const mine = raclettes
    .filter((r) => participantIds(r).includes(currentUser.id))
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleCreate = async (input: NewRacletteInput) => {
    await addRaclette(input);
    setModalOpen(false);
    notify(input.inviteeIds.length > 0 ? 'Raclette ajoutée, les invitations sont envoyées.' : 'Raclette ajoutée.');
  };

  return (
    <PageContainer>
      <NextBanner raclettes={mine} />
      <PageHeader
        title={`Bonjour, ${currentUser.name}`}
        subtitle="Retrouvez vos soirées raclette passées et à venir."
        action={
          <Button variant="contained" color="secondary" size="large" onClick={() => setModalOpen(true)}>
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
              <Button variant="contained" onClick={() => setModalOpen(true)}>
                + Ajouter une raclette
              </Button>
            }
          />
        </Paper>
      )}

      <RacletteFormModal
        open={modalOpen}
        guestOptions={friends}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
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
