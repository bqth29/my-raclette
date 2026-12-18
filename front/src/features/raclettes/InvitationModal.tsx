import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import type { Raclette } from '../../types';
import { formatDate } from '../../utils/raclette';

interface Props {
  open: boolean;
  raclette: Raclette;
  organizerName?: string;
  /** Vrai si l'organisateur doit valider la venue après l'acceptation (invitation par lien) */
  needsApproval: boolean;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}

/** Invitation reçue en ouvrant un lien de partage : à accepter ou refuser. */
export function InvitationModal({ open, raclette, organizerName, needsApproval, busy, onAccept, onDecline, onClose }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="invitation-modal-title"
      slotProps={{ paper: { sx: { m: { xs: 2, sm: 4 }, width: { xs: 'calc(100% - 32px)', sm: 'calc(100% - 64px)' } } } }}
    >
      <DialogTitle id="invitation-modal-title" sx={{ fontFamily: 'inherit' }}>
        {organizerName ? `${organizerName} vous invite à une raclette` : 'Vous êtes invité(e) à une raclette'}
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ color: 'text.primary', fontWeight: 600 }}>{raclette.place}</DialogContentText>
        <DialogContentText sx={{ textTransform: 'capitalize', mb: needsApproval ? 2 : 0 }}>
          {formatDate(raclette.date)}
        </DialogContentText>
        {needsApproval && (
          <DialogContentText>
            Si vous acceptez, {organizerName ?? "l'organisateur"} sera prévenu(e) et devra valider votre venue : vous
            apparaîtrez comme « à valider » jusque-là.
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2, flexWrap: 'wrap', rowGap: 1 }}>
        <Button color="inherit" onClick={onClose} disabled={busy} sx={{ mr: 'auto' }}>
          Plus tard
        </Button>
        <Button variant="outlined" onClick={onDecline} disabled={busy}>
          Refuser
        </Button>
        <Button variant="contained" onClick={onAccept} disabled={busy}>
          Accepter
        </Button>
      </DialogActions>
    </Dialog>
  );
}
