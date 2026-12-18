import { Box, Button, Chip, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { UserAvatar } from '../../components/common';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { User } from '../../types';
import { useFriendActions } from './useFriendActions';

/** Même rangée cliquable que la liste des participants d'une raclette : toute la ligne mène au profil. */
function PersonRow({ user, children }: { user: User; children?: ReactNode }) {
  return (
    <ListItem disablePadding sx={{ flexWrap: 'wrap', columnGap: 1 }}>
      <ListItemButton component={RouterLink} to={`/profil/${user.id}`} sx={{ flex: '1 1 220px' }}>
        <ListItemAvatar>
          <UserAvatar name={user.name} />
        </ListItemAvatar>
        <ListItemText primary={user.name} secondary={user.city} />
      </ListItemButton>
      {children}
    </ListItem>
  );
}

function Subsection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="h3" component="h3" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

/** Amis, demandes reçues (à accepter ou refuser) et demandes envoyées : affiché sur son propre profil. */
export function FriendsSection({ notify }: { notify: Notify }) {
  const { friends, receivedRequests, sentRequests } = useApp();
  const { busy, accept, decline } = useFriendActions(notify);

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, mt: 3 }}>
      <Stack spacing={3}>
        <Typography variant="h2" component="h2">
          Mes amis
        </Typography>

        {receivedRequests.length > 0 && (
          <Subsection title={`Demandes reçues (${receivedRequests.length})`}>
            <List disablePadding>
              {receivedRequests.map(({ request, user }) => (
                <PersonRow key={request.id} user={user}>
                  <Stack direction="row" spacing={1} sx={{ pl: 2, pb: 1 }}>
                    <Button variant="contained" size="small" disabled={busy} onClick={() => accept(user)}>
                      Accepter
                    </Button>
                    <Button variant="outlined" size="small" disabled={busy} onClick={() => decline(user)}>
                      Refuser
                    </Button>
                  </Stack>
                </PersonRow>
              ))}
            </List>
          </Subsection>
        )}

        <Subsection title={`Amis (${friends.length})`}>
          {friends.length === 0 ? (
            <Typography color="text.secondary">
              Pas encore d'amis. Rendez-vous sur le profil d'un participant à vos raclettes pour lui envoyer une demande.
            </Typography>
          ) : (
            <List disablePadding>
              {friends.map((user) => (
                <PersonRow key={user.id} user={user} />
              ))}
            </List>
          )}
        </Subsection>

        {sentRequests.length > 0 && (
          <Subsection title="Demandes envoyées">
            <List disablePadding>
              {sentRequests.map(({ request, user }) => (
                <PersonRow key={request.id} user={user}>
                  <Chip size="small" variant="outlined" label="En attente" sx={{ mr: 2 }} />
                </PersonRow>
              ))}
            </List>
          </Subsection>
        )}
      </Stack>
    </Paper>
  );
}
