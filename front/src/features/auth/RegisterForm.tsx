import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, CircularProgress, Link, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { PasswordField } from './PasswordField';
import { EMAIL_RE, MIN_PASSWORD_LENGTH, useAuthForm } from './useAuthForm';

interface Props {
  onBack: () => void;
  onSwitch: () => void;
}

export function RegisterForm({ onBack, onSwitch }: Props) {
  const { register } = useAuth();
  const { submitting, error, submit } = useAuthForm();
  const [values, setValues] = useState({ name: '', city: '', email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState(false);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const errors = {
    name: values.name.trim() ? undefined : 'Saisissez votre nom.',
    city: values.city.trim() ? undefined : 'Saisissez votre ville.',
    email: EMAIL_RE.test(values.email.trim()) ? undefined : 'Saisissez une adresse email valide.',
    password:
      values.password.length >= MIN_PASSWORD_LENGTH
        ? undefined
        : `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
    confirm: values.confirm === values.password ? undefined : 'Les mots de passe ne correspondent pas.',
  };
  const show = (key: keyof typeof errors) => (touched ? errors[key] : undefined);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    void submit(() => register(values));
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <Typography variant="h2" component="h2">
          Créer un compte
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Nom complet"
          autoComplete="name"
          autoFocus
          required
          value={values.name}
          onChange={set('name')}
          error={!!show('name')}
          helperText={show('name')}
        />
        <TextField
          label="Ville"
          autoComplete="address-level2"
          required
          value={values.city}
          onChange={set('city')}
          error={!!show('city')}
          helperText={show('city')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={values.email}
          onChange={set('email')}
          error={!!show('email')}
          helperText={show('email')}
        />
        <PasswordField
          label="Mot de passe"
          autoComplete="new-password"
          required
          value={values.password}
          onChange={set('password')}
          error={!!show('password')}
          helperText={show('password')}
        />
        <PasswordField
          label="Confirmer le mot de passe"
          autoComplete="new-password"
          required
          value={values.confirm}
          onChange={set('confirm')}
          error={!!show('confirm')}
          helperText={show('confirm')}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          Créer mon compte
        </Button>
        <Stack direction="row" justifyContent="space-between">
          <Link component="button" type="button" onClick={onBack} underline="hover">
            Retour
          </Link>
          <Link component="button" type="button" onClick={onSwitch} underline="hover">
            J'ai déjà un compte
          </Link>
        </Stack>
      </Stack>
    </Box>
  );
}
