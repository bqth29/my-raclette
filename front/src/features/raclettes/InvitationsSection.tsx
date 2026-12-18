import { Button, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { UserAvatar } from '../../components/common';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/raclette';
import { useInvitationActions } from './useInvitationActions';

/**
 * Invitations reçues, à accepter ou refuser. N'affiche rien s'il n'y en a pas.
 * Même rangée cliquable que les listes de participants et d'amis : toute la ligne mène à la raclette.
 */
export function InvitationsSection({ notify }: { notify: Notify }) {
  const { pendingInvitations, getUser } = useApp();
  const { busy, accept, decline } = useInvitationActions(notify);

  if (pendingInvitations.length === 0) return null;

  return (
    <Paper component="section" aria-labelledby="invitations-title" sx={{ p: { xs: 2, sm: 3 }, mb: { xs: 3, sm: 4 } }}>
      <Typography id="invitations-title" variant="h2" component="h2" sx={{ mb: 1 }}>
        Invitations ({pendingInvitations.length})
      </Typography>
      <List disablePadding>
        {pendingInvitations.map((raclette) => {
          const organizer = getUser(raclette.organizerId);
          return (
            <ListItem key={raclette.id} disablePadding sx={{ flexWrap: 'wrap', columnGap: 1 }}>
              <ListItemButton component={RouterLink} to={`/raclette/${raclette.id}`} sx={{ flex: '1 1 220px' }}>
                {organizer && (
                  <ListItemAvatar>
                    <UserAvatar name={organizer.name} />
                  </ListItemAvatar>
                )}
                <ListItemText
                  primary={raclette.place}
                  primaryTypographyProps={{ fontWeight: 600 }}
                  secondary={
                    <>
                      <span style={{ textTransform: 'capitalize' }}>{formatDate(raclette.date)}</span>
                      {organizer ? ` – invité par ${organizer.name}` : ''}
                    </>
                  }
                />
              </ListItemButton>
              <Stack direction="row" spacing={1} sx={{ pl: 2, pb: 1 }}>
                <Button variant="contained" size="small" disabled={busy} onClick={() => accept(raclette)}>
                  Accepter
                </Button>
                <Button variant="outlined" size="small" disabled={busy} onClick={() => decline(raclette)}>
                  Refuser
                </Button>
              </Stack>
            </ListItem>
          );
        })}
      </List>
    </Paper>
  );
}
