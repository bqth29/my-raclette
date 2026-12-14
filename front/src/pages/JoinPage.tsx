import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress } from '@mui/material';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, PageContainer } from '../components/common';
import { useApp } from '../context/AppContext';
import { InvitationError } from '../services/raclettesService';

/**
 * Cible du lien de partage (`/rejoindre/:token`). Placée derrière l'authentification : un visiteur sans
 * session passe d'abord par la page de bienvenue (connexion ou création de compte), puis revient ici.
 * Invite l'utilisateur connecté puis l'envoie sur la page de la raclette, où la modale d'invitation s'ouvre.
 */
export default function JoinPage() {
  const { token = '' } = useParams();
  const { joinViaLink } = useApp();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    joinViaLink(token)
      .then((raclette) => {
        if (!cancelled) navigate(`/raclette/${raclette.id}`, { replace: true, state: { invitationLink: true } });
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof InvitationError ? e.message : 'Une erreur est survenue, réessayez.');
      });
    return () => {
      cancelled = true;
    };
  }, [token, joinViaLink, navigate]);

  if (error) {
    return (
      <PageContainer>
        <EmptyState
          title="Invitation impossible"
          description={error}
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Retour à l'accueil
            </Button>
          }
        />
      </PageContainer>
    );
  }

  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '50vh' }}>
      <CircularProgress aria-label="Ouverture de l'invitation" />
    </Box>
  );
}
