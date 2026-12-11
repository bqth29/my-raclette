import { Box, Button, Chip, Link, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { UserAvatar } from '../../components/common';
import type { Notify } from '../../components/common';
import { useApp } from '../../context/AppContext';
import type { User } from '../../types';
import { useFriendActions } from './useFriendActions';

function PersonRow({ user, children }: { user: User; children?: ReactNode }) {
  return (
    <Stack direction="row" spacing={2} alignItems="center" sx={{ py: 1, flexWrap: 'wrap', rowGap: 1 }}>
      <UserAvatar name={user.name} size={40} />
      <Box sx={{ flexGrow: 1, minWidth: 140 }}>
        <Link component={RouterLink} to={`/profil/${user.id}`} underline="hover" color="inherit" sx={{ fontWeight: 600 }}>
          {user.name}
        </Link>
        <Typography variant="body2" color="text.secondary">
          {user.city}
        </Typography>
      </Box>
      {children}
    </Stack>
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
    <Paper sx={{ p: 3, mt: 3 }}>
      <Stack spacing={3}>
        <Typography variant="h2" component="h2">
          Mes amis
        </Typography>

        {receivedRequests.length > 0 && (
          <Subsection title={`Demandes reçues (${receivedRequests.length})`}>
            {receivedRequests.map(({ request, user }) => (
              <PersonRow key={request.id} user={user}>
                <Stack direction="row" spacing={1}>
                  <Button variant="contained" size="small" disabled={busy} onClick={() => accept(user)}>
                    Accepter
                  </Button>
                  <Button variant="outlined" size="small" disabled={busy} onClick={() => decline(user)}>
                    Refuser
                  </Button>
                </Stack>
              </PersonRow>
            ))}
          </Subsection>
        )}

        <Subsection title={`Amis (${friends.length})`}>
          {friends.length === 0 ? (
            <Typography color="text.secondary">
              Pas encore d'amis. Rendez-vous sur le profil d'un participant à vos raclettes pour lui envoyer une demande.
            </Typography>
          ) : (
            friends.map((user) => <PersonRow key={user.id} user={user} />)
          )}
        </Subsection>

        {sentRequests.length > 0 && (
          <Subsection title="Demandes envoyées">
            {sentRequests.map(({ request, user }) => (
              <PersonRow key={request.id} user={user}>
                <Chip size="small" variant="outlined" label="En attente" />
              </PersonRow>
            ))}
          </Subsection>
        )}
      </Stack>
    </Paper>
  );
}
