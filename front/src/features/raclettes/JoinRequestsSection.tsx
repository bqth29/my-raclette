import { Button, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { UserAvatar } from '../../components/common';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/raclette';
import { useJoinRequestActions } from './useJoinRequestActions';

/**
 * Notification de l'organisateur : personnes arrivées par le lien de partage qui ont accepté l'invitation
 * et attendent sa validation. N'affiche rien s'il n'y en a pas.
 */
export function JoinRequestsSection({ notify }: { notify: Notify }) {
  const { pendingJoinRequests } = useApp();
  const { busy, approve, refuse } = useJoinRequestActions(notify);

  if (pendingJoinRequests.length === 0) return null;

  return (
    <Paper component="section" aria-labelledby="join-requests-title" sx={{ p: { xs: 2, sm: 3 }, mb: { xs: 3, sm: 4 } }}>
      <Typography id="join-requests-title" variant="h2" component="h2" sx={{ mb: 1 }}>
        Demandes à valider ({pendingJoinRequests.length})
      </Typography>
      <List disablePadding>
        {pendingJoinRequests.map((entry) => (
          <ListItem key={`${entry.raclette.id}-${entry.user.id}`} disablePadding sx={{ flexWrap: 'wrap', columnGap: 1 }}>
            <ListItemButton component={RouterLink} to={`/raclette/${entry.raclette.id}`} sx={{ flex: '1 1 220px' }}>
              <ListItemAvatar>
                <UserAvatar name={entry.user.name} />
              </ListItemAvatar>
              <ListItemText
                primary={`${entry.user.name} souhaite rejoindre votre raclette`}
                primaryTypographyProps={{ fontWeight: 600 }}
                secondary={
                  <>
                    {entry.raclette.place} – <span style={{ textTransform: 'capitalize' }}>{formatDate(entry.raclette.date)}</span>
                  </>
                }
              />
            </ListItemButton>
            <Stack direction="row" spacing={1} sx={{ pl: 2, pb: 1 }}>
              <Button variant="contained" size="small" disabled={busy} onClick={() => approve(entry)}>
                Valider
              </Button>
              <Button variant="outlined" size="small" disabled={busy} onClick={() => refuse(entry)}>
                Refuser
              </Button>
            </Stack>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
