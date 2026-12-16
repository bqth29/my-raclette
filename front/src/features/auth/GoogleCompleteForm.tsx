import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, CircularProgress, Link, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import type { GooglePending } from '../../types';
import { PasswordField } from './PasswordField';
import { useAuthForm } from './useAuthForm';

export type PendingGoogleLogin = GooglePending & { credential: string };

interface Props {
  pending: PendingGoogleLogin;
  onBack: () => void;
}

/** Dernière étape : la ville (nouveau compte) ou le mot de passe (liaison à un compte existant). */
export function GoogleCompleteForm({ pending, onBack }: Props) {
  const { loginWithGoogle } = useAuth();
  const { submitting, error, submit } = useAuthForm();
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const linking = pending.status === 'password_required';
  const missing = touched && !value.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!value.trim()) return;
    void submit(async () => {
      await loginWithGoogle({
        credential: pending.credential,
        ...(linking ? { password: value } : { city: value }),
      });
    });
  };

  const field = {
    autoFocus: true,
    required: true,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValue(e.target.value),
    error: missing,
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <Typography variant="h2" component="h2">
          {linking ? 'Lier votre compte Google' : 'Encore une chose'}
        </Typography>
        <Typography color="text.secondary">
          {linking
            ? `Un compte existe déjà pour ${pending.email}. Saisissez son mot de passe, une seule fois, pour le lier à Google.`
            : `Indiquez votre ville pour créer le compte ${pending.email}.`}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {linking ? (
          <PasswordField
            {...field}
            label="Mot de passe"
            autoComplete="current-password"
            helperText={missing ? 'Saisissez votre mot de passe.' : undefined}
          />
        ) : (
          <TextField
            {...field}
            label="Ville"
            autoComplete="address-level2"
            helperText={missing ? 'Saisissez votre ville.' : undefined}
          />
        )}
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {linking ? 'Lier et me connecter' : 'Créer mon compte'}
        </Button>
        <Link component="button" type="button" onClick={onBack} underline="hover" sx={{ alignSelf: 'flex-start' }}>
          Retour
        </Link>
      </Stack>
    </Box>
  );
}
