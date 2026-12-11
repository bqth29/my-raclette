import { useState } from 'react';
import { AuthError } from '../../services/authService';

/** Gère l'état « envoi en cours » et l'erreur serveur d'un formulaire d'authentification. */
export function useAuthForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (action: () => Promise<void>) => {
    setError(null);
    setSubmitting(true);
    try {
      await action();
      // Succès : <PublicOnly> redirige dès que la session est établie (le composant est alors démonté).
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Une erreur est survenue, réessayez.');
      setSubmitting(false);
    }
  };

  return { submitting, error, submit };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;
