import { useState } from 'react';
import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { GoogleButton } from './GoogleButton';
import { GoogleCompleteForm } from './GoogleCompleteForm';
import type { PendingGoogleLogin } from './GoogleCompleteForm';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { useAuthForm } from './useAuthForm';

type View = 'choice' | 'login' | 'register';

export function AuthCard() {
  const [view, setView] = useState<View>('choice');
  const [pending, setPending] = useState<PendingGoogleLogin | null>(null);
  const { loginWithGoogle } = useAuth();
  // Pas de `submitting` ici : en cas de réponse « incomplète », la carte reste montée.
  const { error, submit } = useAuthForm();

  const handleGoogle = (credential: string) =>
    void submit(async () => {
      const missing = await loginWithGoogle({ credential });
      if (missing) setPending({ ...missing, credential });
    });

  if (pending) {
    return (
      <Paper sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}>
        <GoogleCompleteForm pending={pending} onBack={() => setPending(null)} />
      </Paper>
    );
  }

  return (
    <Paper sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}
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
      <GoogleButton onSuccess={handleGoogle} />
    </Paper>
  );
}
