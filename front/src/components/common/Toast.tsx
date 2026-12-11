import { useRef } from 'react';
import { Alert, Snackbar } from '@mui/material';

export type ToastSeverity = 'success' | 'error';
export type Notify = (message: string, severity?: ToastSeverity) => void;

interface Props {
  message: string | null;
  severity?: ToastSeverity;
  onClose: () => void;
}

export function Toast({ message, severity = 'success', onClose }: Props) {
  // Garde la dernière sévérité affichée pour éviter un flash de couleur pendant l'animation de fermeture.
  const shown = useRef(severity);
  if (message) shown.current = severity;

  return (
    <Snackbar open={!!message} autoHideDuration={3500} onClose={onClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
      <Alert severity={shown.current} variant="filled" onClose={onClose}>
        {message}
      </Alert>
    </Snackbar>
  );
}
