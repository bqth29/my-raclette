import { useRef, useState } from 'react';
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
    <Snackbar
      open={!!message}
      autoHideDuration={3500}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      sx={{ bottom: { xs: 'calc(88px + env(safe-area-inset-bottom))', sm: 24 } }}
    >
      <Alert severity={shown.current} variant="filled" onClose={onClose} sx={{ width: { xs: '100%', sm: 'auto' } }}>
        {message}
      </Alert>
    </Snackbar>
  );
}

/** État d'un toast : `notify(...)` l'affiche, `toastProps` se passe à `<Toast {...toastProps} />`. */
export function useToast() {
  const [toast, setToast] = useState<{ message: string; severity: ToastSeverity } | null>(null);
  const notify: Notify = (message, severity = 'success') => setToast({ message, severity });
  const toastProps = { message: toast?.message ?? null, severity: toast?.severity, onClose: () => setToast(null) };
  return { notify, toastProps };
}
