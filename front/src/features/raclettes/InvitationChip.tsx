import { Chip } from '@mui/material';
import type { InvitationStatus } from '../../types';
import { INVITATION_LABELS } from '../../utils/raclette';

const COLORS = { accepted: 'success', to_validate: 'info', pending: 'warning', declined: 'error' } as const;

/** Statut d'une invitation (le libellé porte l'information, la couleur n'est qu'un renfort). */
export function InvitationChip({ status }: { status: InvitationStatus }) {
  return <Chip size="small" variant="outlined" color={COLORS[status]} label={INVITATION_LABELS[status]} />;
}
