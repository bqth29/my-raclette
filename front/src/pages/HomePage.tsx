import { useState } from 'react';
import { Button, Paper, Typography } from '@mui/material';
import { EmptyState, PageContainer, PageHeader, Toast } from '../components/common';
import { useApp } from '../context/AppContext';
import { RacletteFormModal } from '../features/raclettes/RacletteFormModal';
import { RaclettesTable } from '../features/raclettes/RaclettesTable';
import type { NewRacletteInput } from '../types';
import { participantIds } from '../utils/raclette';

export default function HomePage() {
  const { currentUser, users, raclettes, addRaclette } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const mine = raclettes
    .filter((r) => participantIds(r).includes(currentUser.id))
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleCreate = async (input: NewRacletteInput) => {
    await addRaclette(input);
    setModalOpen(false);
    setToast('Raclette ajoutée.');
  };

  return (
    <PageContainer>
      <PageHeader
        title={`Bonjour, ${currentUser.name}`}
        subtitle="Retrouvez vos soirées raclette passées et à venir."
        action={
          <Button variant="contained" color="secondary" size="large" onClick={() => setModalOpen(true)}>
            + Ajouter une raclette
          </Button>
        }
      />

      <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
        Mes raclettes
      </Typography>
      {mine.length > 0 ? (
        <RaclettesTable raclettes={mine} />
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
        guestOptions={users.filter((u) => u.id !== currentUser.id)}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </PageContainer>
  );
}
