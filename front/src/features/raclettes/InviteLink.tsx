import { useEffect, useRef, useState } from 'react';
import { Button, IconButton, InputAdornment, Stack, TextField, Tooltip } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import type { Raclette } from '../../types';
import { inviteUrl, whatsappShareUrl } from '../../utils/raclette';

type CopyState = 'idle' | 'copied' | 'failed';

function useCopy(text: string) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };
  return { state, copy };
}

const srOnly = { position: 'absolute', left: -9999 } as const;

/**
 * Lien de partage unique d'une raclette (organisateur uniquement) : à copier ou à envoyer par WhatsApp.
 * `compact` : deux boutons, pour l'en-tête de la page. `field` : le lien en clair, pour les formulaires.
 */
export function InviteLink({ raclette, variant = 'compact' }: { raclette: Raclette; variant?: 'compact' | 'field' }) {
  const url = inviteUrl(raclette);
  const { state, copy } = useCopy(url);
  const whatsapp = (
    <Button
      size="small"
      variant="outlined"
      component="a"
      href={whatsappShareUrl(raclette)}
      target="_blank"
      rel="noopener noreferrer"
      startIcon={<WhatsAppIcon />}
      sx={{ alignSelf: 'flex-start' }}
    >
      Partager sur WhatsApp
    </Button>
  );
  const status = (
    <span role="status" style={srOnly}>
      {state === 'copied' ? "Lien d'invitation copié" : state === 'failed' ? 'Copie impossible' : ''}
    </span>
  );

  if (variant === 'field') {
    return (
      <Stack spacing={1.5}>
        <TextField
          label="Lien d'invitation"
          value={url}
          size="small"
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          helperText="Toute personne qui ouvre ce lien est invitée (après connexion ou création de compte). Vous validez ensuite sa venue."
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title={state === 'copied' ? 'Copié !' : state === 'failed' ? 'Copie impossible' : 'Copier le lien'}>
                    <IconButton edge="end" aria-label="Copier le lien d'invitation" onClick={copy}>
                      {state === 'copied' ? <CheckIcon color="success" /> : <ContentCopyIcon />}
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            },
          }}
        />
        {whatsapp}
        {status}
      </Stack>
    );
  }

  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
      <Button
        size="small"
        variant="outlined"
        onClick={copy}
        startIcon={state === 'copied' ? <CheckIcon /> : <ContentCopyIcon />}
      >
        {state === 'copied' ? 'Lien copié !' : state === 'failed' ? 'Copie impossible' : "Copier le lien d'invitation"}
      </Button>
      {whatsapp}
      {status}
    </Stack>
  );
}
