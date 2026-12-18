import { Alert, Box, Stack, Typography } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { Logo } from '../components/common';
import { AuthCard } from '../features/auth/AuthCard';
import { JOIN_PATH } from '../utils/raclette';

export default function WelcomePage() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  const comesFromInvitation = !!from?.startsWith(`${JOIN_PATH}/`);

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        '@supports (height: 100dvh)': { minHeight: '100dvh' }, // tient compte de la barre d'adresse mobile
        display: 'grid',
        placeItems: 'center',
        p: { xs: 2, sm: 3 },
        py: { xs: 4, sm: 3 },
      }}
    >
      <Stack spacing={{ xs: 3, sm: 4 }} alignItems="center" sx={{ width: '100%' }}>
        <Stack spacing={1.5} alignItems="center" textAlign="center">
          <Logo size={112} />
          <Typography variant="h1" sx={{ color: 'primary.main' }}>
            Ça fond !
          </Typography>
          <Typography color="text.secondary">Le carnet de vos raclettes</Typography>
        </Stack>
        {comesFromInvitation && (
          <Alert severity="info" sx={{ width: '100%', maxWidth: 440 }}>
            Vous êtes invité(e) à une raclette ! Connectez-vous, ou créez un compte si vous n'en avez pas encore, pour
            répondre à l'invitation.
          </Alert>
        )}
        <AuthCard />
      </Stack>
    </Box>
  );
}
