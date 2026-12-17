import { useEffect, useRef, useState } from 'react';
import { Box, Divider, Stack, Typography } from '@mui/material';
import { authService } from '../../services/authService';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

let script: Promise<void> | null = null;
let initializedFor: string | null = null;
// Google n'accepte qu'un seul `initialize` : le rappel passe par cette variable, tenue à jour par le composant.
let onCredential: (credential: string) => void = () => {};

/** Charge le script Google Identity Services une seule fois, et seulement si la fonctionnalité est activée. */
function loadScript(): Promise<void> {
  script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT_URL;
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => {
      script = null; // nouvel essai au prochain affichage
      tag.remove();
      reject(new Error('Google Identity Services indisponible'));
    };
    document.head.appendChild(tag);
  });
  return script;
}

/**
 * Bouton officiel « Continuer avec Google ». N'affiche rien si l'API n'a pas de GOOGLE_CLIENT_ID
 * ou si le script de Google est bloqué : la connexion par email reste alors seule proposée.
 */
export function GoogleButton({ onSuccess }: { onSuccess: (credential: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCredential = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    let cancelled = false;
    authService
      .config()
      .then(async ({ googleClientId }) => {
        if (!googleClientId) return;
        await loadScript();
        if (!cancelled) setClientId(googleClientId);
      })
      .catch(() => {}); // fonctionnalité facultative
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const google = window.google;
    const node = container.current;
    if (!clientId || !google || !node) return;
    if (initializedFor !== clientId) {
      google.accounts.id.initialize({ client_id: clientId, callback: (r) => onCredential(r.credential) });
      initializedFor = clientId;
    }
    google.accounts.id.renderButton(node, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      locale: 'fr',
      width: Math.min(node.clientWidth, 400), // largeur maximale acceptée par Google
    });
    setReady(true);
  }, [clientId]);

  if (!clientId) return null;

  return (
    <Stack spacing={2} sx={{ mt: 2.5 }}>
      {ready && (
        <Divider>
          <Typography variant="body2" color="text.secondary">
            ou
          </Typography>
        </Divider>
      )}
      <Box ref={container} sx={{ display: 'flex', justifyContent: 'center', width: '100%', minHeight: 44 }} />
    </Stack>
  );
}
