import { Box, Button, Link, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { UserAvatar } from '../../components/common';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/raclette';
import { useInvitationActions } from './useInvitationActions';

/** Invitations reçues, à accepter ou refuser. N'affiche rien s'il n'y en a pas. */
export function InvitationsSection({ notify }: { notify: Notify }) {
  const { pendingInvitations, getUser } = useApp();
  const { busy, accept, decline } = useInvitationActions(notify);

  if (pendingInvitations.length === 0) return null;

  return (
    <Paper component="section" aria-labelledby="invitations-title" sx={{ p: 3, mb: 4 }}>
      <Typography id="invitations-title" variant="h2" component="h2" sx={{ mb: 1 }}>
        Invitations ({pendingInvitations.length})
      </Typography>
      {pendingInvitations.map((raclette) => {
        const organizer = getUser(raclette.organizerId);
        return (
          <Stack key={raclette.id} direction="row" spacing={2} alignItems="center" sx={{ py: 1, flexWrap: 'wrap', rowGap: 1 }}>
            {organizer && <UserAvatar name={organizer.name} size={40} />}
            <Box sx={{ flexGrow: 1, minWidth: 200 }}>
              <Link component={RouterLink} to={`/raclette/${raclette.id}`} underline="hover" color="inherit" sx={{ fontWeight: 600 }}>
                {raclette.place}
              </Link>
              <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                {formatDate(raclette.date)}
                <Box component="span" sx={{ textTransform: 'none' }}>
                  {organizer ? ` – invité par ${organizer.name}` : ''}
                </Box>
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" size="small" disabled={busy} onClick={() => accept(raclette)}>
                Accepter
              </Button>
              <Button variant="outlined" size="small" disabled={busy} onClick={() => decline(raclette)}>
                Refuser
              </Button>
            </Stack>
          </Stack>
        );
      })}
    </Paper>
  );
}
