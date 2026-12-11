import { useState } from 'react';
import { Button, Paper, Stack, Typography } from '@mui/material';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

type View = 'choice' | 'login' | 'register';

export function AuthCard() {
  const [view, setView] = useState<View>('choice');

  return (
    <Paper sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}>
      {view === 'choice' && (
        <Stack spacing={2.5}>
          <Typography variant="h2" component="h2">
            Bienvenue au club
          </Typography>
          <Typography color="text.secondary">
            Connectez-vous pour retrouver vos soirées raclette, ou créez un compte pour rejoindre la fondue… pardon, la
            raclette.
          </Typography>
          <Button variant="contained" size="large" onClick={() => setView('login')}>
            Se connecter
          </Button>
          <Button variant="outlined" size="large" onClick={() => setView('register')}>
            Créer un compte
          </Button>
        </Stack>
      )}
      {view === 'login' && <LoginForm onBack={() => setView('choice')} onSwitch={() => setView('register')} />}
      {view === 'register' && <RegisterForm onBack={() => setView('choice')} onSwitch={() => setView('login')} />}
    </Paper>
  );
}
