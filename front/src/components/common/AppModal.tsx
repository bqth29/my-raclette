import { Button, Dialog, DialogActions, DialogContent, DialogTitle, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { FormEvent, ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  /** Sans onSubmit, la modale est en lecture seule (bouton « Fermer » uniquement) */
  submitLabel?: string;
  loading?: boolean;
  onClose: () => void;
  onSubmit?: (e: FormEvent) => void;
  children: ReactNode;
}

const FORM_ID = 'app-modal-form';

export function AppModal({ open, title, submitLabel, loading, onClose, onSubmit, children }: Props) {
  // Sur mobile, la modale occupe tout l'écran : plus de place pour les formulaires, et le clavier gêne moins.
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen} aria-labelledby="app-modal-title">
      <DialogTitle id="app-modal-title" sx={{ fontFamily: 'inherit', pr: { xs: 2, sm: 3 } }}>
        {title}
      </DialogTitle>
      <DialogContent>
        {onSubmit ? (
          <form id={FORM_ID} onSubmit={onSubmit} noValidate>
            {children}
          </form>
        ) : (
          children
        )}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 'max(16px, env(safe-area-inset-bottom))', pt: 1 }}>
        <Button onClick={onClose} color="inherit">
          {onSubmit ? 'Annuler' : 'Fermer'}
        </Button>
        {onSubmit && (
          <Button type="submit" form={FORM_ID} variant="contained" disabled={loading}>
            {submitLabel}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
