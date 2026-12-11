import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, CircularProgress, Link, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { PasswordField } from './PasswordField';
import { EMAIL_RE, useAuthForm } from './useAuthForm';

interface Props {
  onBack: () => void;
  onSwitch: () => void;
}

export function LoginForm({ onBack, onSwitch }: Props) {
  const { login } = useAuth();
  const { submitting, error, submit } = useAuthForm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);

  const emailError = touched && !EMAIL_RE.test(email.trim());
  const passwordError = touched && password.length === 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim()) || password.length === 0) return;
    void submit(() => login({ email, password }));
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <Typography variant="h2" component="h2">
          Se connecter
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
          helperText={emailError ? 'Saisissez une adresse email valide.' : undefined}
        />
        <PasswordField
          label="Mot de passe"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
          helperText={passwordError ? 'Saisissez votre mot de passe.' : undefined}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          Se connecter
        </Button>
        <Stack direction="row" justifyContent="space-between">
          <Link component="button" type="button" onClick={onBack} underline="hover">
            Retour
          </Link>
          <Link component="button" type="button" onClick={onSwitch} underline="hover">
            Pas encore de compte ?
          </Link>
        </Stack>
        {import.meta.env.DEV && (
          <Typography variant="caption" color="text.secondary">
            Démo : camille.durand@example.com / 12345!
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
