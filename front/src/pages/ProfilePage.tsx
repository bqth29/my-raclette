import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { EmptyState, PageContainer, StatCard, Toast, UserAvatar, useToast } from '../components/common';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { FriendsSection } from '../features/friends/FriendsSection';
import { useFriendActions } from '../features/friends/useFriendActions';
import { ProfileStats } from '../features/profile/ProfileStats';
import { ProfileDetails } from '../features/profile/ProfileDetails';
import { formatMonthYear, isUpcoming, participantIds } from '../utils/raclette';

export default function ProfilePage() {
  const { id } = useParams();
  const { currentUser, getUser, raclettes, getFriendshipStatus } = useApp();
  const { logout } = useAuth();
  const { notify, toastProps } = useToast();
  const friendActions = useFriendActions(notify);

  const user = getUser(id ?? currentUser.id);

  if (!user) {
    return (
      <PageContainer>
        <EmptyState
          title="Profil introuvable"
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Retour à l'accueil
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const attended = raclettes.filter((r) => participantIds(r).includes(user.id) && !isUpcoming(r.date)).length;
  const held = raclettes.filter((r) => r.organizerId === user.id).length;
  const status = getFriendshipStatus(user.id);

  const isMe = status === 'self';
  const together = raclettes.filter(
    (r) => !isUpcoming(r.date) && [user.id, currentUser.id].every((u) => participantIds(r).includes(u)),
  ).length;

  return (
    <PageContainer>
      <Paper sx={{ p: { xs: 2.5, md: 4 }, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }}>
          <UserAvatar name={user.name} size={88} />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h1" component="h1">
              {user.name}
            </Typography>
            <Typography color="text.secondary">
              {user.city} – membre depuis {formatMonthYear(user.memberSince)}
            </Typography>
            {status === 'received' && (
              <Typography sx={{ mt: 1, fontWeight: 600 }}>{user.name} vous a envoyé une demande d'amitié.</Typography>
            )}
          </Box>
          {status === 'none' && (
            <Button variant="contained" disabled={friendActions.busy} onClick={() => friendActions.send(user)}>
              Envoyer une demande d'amitié
            </Button>
          )}
          {status === 'received' && (
            <Stack direction="row" spacing={1} sx={{ '& > *': { flex: { xs: 1, sm: 'none' } } }}>
              <Button variant="contained" disabled={friendActions.busy} onClick={() => friendActions.accept(user)}>
                Accepter
              </Button>
              <Button variant="outlined" disabled={friendActions.busy} onClick={() => friendActions.decline(user)}>
                Refuser
              </Button>
            </Stack>
          )}
          {status === 'sent' && (
            <Button variant="outlined" disabled>
              Demande envoyée
            </Button>
          )}
          {status === 'friend' && (
            <Button variant="outlined" disabled>
              Vous êtes amis
            </Button>
          )}
        </Stack>
      </Paper>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
        <StatCard label="Raclettes auxquelles il/elle a participé" value={attended} />
        <StatCard label="Raclettes organisées" value={held} />
        {!isMe && <StatCard label="Raclettes passées ensemble" value={together} />}
      </Box>
      {isMe && <FriendsSection notify={notify} />}
      {(isMe || status === 'friend') && <ProfileDetails key={user.id} user={user} editable={isMe} onSaved={() => notify('Profil mis à jour.')} />}
      {isMe && <ProfileStats userId={user.id} />}
      {isMe && (
        // Sur téléphone, la déconnexion n'est plus dans la barre du haut : elle se trouve ici.
        <Button
          variant="outlined"
          color="inherit"
          size="large"
          fullWidth
          startIcon={<LogoutIcon />}
          onClick={logout}
          sx={{ display: { xs: 'inline-flex', sm: 'none' }, mt: 3 }}
        >
          Déconnexion
        </Button>
      )}
      <Toast {...toastProps} />
    </PageContainer>
  );
}
