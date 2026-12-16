import { useEffect, useRef } from 'react';
import { AppBar, Badge, Box, Button, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, NavLink, Outlet } from 'react-router-dom';
import LogoutIcon from '@mui/icons-material/Logout';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { describeNotification } from '../../utils/notifications';
import { Toast, UserAvatar, useToast } from '../common';
import { NotificationsMenu } from './NotificationsMenu';

const navSx = {
  color: 'inherit',
  '&.active': { bgcolor: 'rgba(255,255,255,0.14)' },
};

export function AppLayout() {
  const { currentUser, receivedRequests, pendingInvitations, pendingJoinRequests, notifications, getUser, getRaclette } = useApp();
  const { notify, toastProps } = useToast();
  const seenNotifications = useRef<Set<string> | null>(null);

  // Une notification qui arrive en direct s'affiche aussitôt (la cloche se met à jour d'elle-même).
  useEffect(() => {
    if (seenNotifications.current === null) {
      seenNotifications.current = new Set(notifications.map((n) => n.id)); // celles déjà là au chargement
      return;
    }
    for (const n of notifications) {
      if (seenNotifications.current.has(n.id)) continue;
      seenNotifications.current.add(n.id);
      if (!n.read) notify(describeNotification(n, getUser(n.actorId)?.name ?? 'Quelqu’un', getRaclette(n.racletteId)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seule la liste des notifications déclenche
  }, [notifications]);
  // Invitations à accepter + venues à valider (en tant qu'organisateur)
  const invitations = pendingInvitations.length + pendingJoinRequests.length;
  const pending = receivedRequests.length;
  const { logout } = useAuth();

  return (
    <>
      <Box
        component="a"
        href="#contenu"
        sx={{ position: 'absolute', left: -9999, '&:focus': { left: 8, top: 8, zIndex: 2000, bgcolor: 'background.paper', p: 1 } }}
      >
        Aller au contenu
      </Box>
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar sx={{ gap: 1 }}>
          <Typography
            component={RouterLink}
            to="/"
            variant="h2"
            sx={{ color: 'secondary.main', textDecoration: 'none', mr: 'auto', fontSize: '1.4rem' }}
          >
            Ça fond !
          </Typography>
          <Button
            component={NavLink}
            to="/"
            end
            sx={navSx}
            aria-label={invitations > 0 ? `Accueil, ${invitations} demande${invitations > 1 ? 's' : ''} en attente de réponse` : undefined}
          >
            <Badge badgeContent={invitations} color="secondary" sx={{ '& .MuiBadge-badge': { right: -14 } }}>
              Accueil
            </Badge>
          </Button>
          <Button
            component={NavLink}
            to="/profil"
            sx={navSx}
            aria-label={pending > 0 ? `Profil, ${pending} demande${pending > 1 ? 's' : ''} d'amitié en attente` : undefined}
            startIcon={
              <Badge badgeContent={pending} color="secondary" overlap="circular">
                <UserAvatar name={currentUser.name} size={24} />
              </Badge>
            }
          >
            Profil
          </Button>
          <NotificationsMenu />
          <Button onClick={logout} sx={{ color: 'inherit' }} startIcon={<LogoutIcon />}>
            Déconnexion
          </Button>
        </Toolbar>
      </AppBar>
      <Box component="main" id="contenu">
        <Outlet />
      </Box>
      <Toast {...toastProps} />
    </>
  );
}
