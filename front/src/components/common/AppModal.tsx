import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import type { FormEvent, ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  submitLabel: string;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
}

const FORM_ID = 'app-modal-form';

export function AppModal({ open, title, submitLabel, loading, onClose, onSubmit, children }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="app-modal-title">
      <DialogTitle id="app-modal-title" sx={{ fontFamily: 'inherit' }}>
        {title}
      </DialogTitle>
      <DialogContent>
        <form id={FORM_ID} onSubmit={onSubmit} noValidate>
          {children}
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Annuler
        </Button>
        <Button type="submit" form={FORM_ID} variant="contained" disabled={loading}>
          {submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
