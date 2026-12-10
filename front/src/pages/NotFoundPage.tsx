import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { EmptyState, PageContainer } from '../components/common';

export default function NotFoundPage() {
  return (
    <PageContainer>
      <EmptyState
        title="Page introuvable"
        description="L'adresse saisie ne correspond à aucune page."
        action={
          <Button component={RouterLink} to="/" variant="contained">
            Retour à l'accueil
          </Button>
        }
      />
    </PageContainer>
  );
}
