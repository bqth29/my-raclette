import { Box, Stack, Typography } from '@mui/material';
import { Logo } from '../components/common';
import { AuthCard } from '../features/auth/AuthCard';

export default function WelcomePage() {
  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}>
      <Stack spacing={4} alignItems="center" sx={{ width: '100%' }}>
        <Stack spacing={1.5} alignItems="center" textAlign="center">
          <Logo size={112} />
          <Typography variant="h1" sx={{ color: 'primary.main' }}>
            Ça fond !
          </Typography>
          <Typography color="text.secondary">Le carnet de vos raclettes</Typography>
        </Stack>
        <AuthCard />
      </Stack>
    </Box>
  );
}
