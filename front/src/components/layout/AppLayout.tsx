import { useEffect, useRef, useState } from 'react';
import { AppBar, Badge, Box, Button, Fab, Stack, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, NavLink, Outlet } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { describeNotification } from '../../utils/notifications';
import { RacletteFormModal } from '../../features/raclettes/RacletteFormModal';
import type { NewRacletteInput } from '../../types';
import { Toast, UserAvatar, useToast } from '../common';
import type { LayoutContext } from './layoutContext';
import { NotificationsMenu } from './NotificationsMenu';

// Navigation de la barre du haut : ordinateur et tablette uniquement. Sur téléphone (< 600 px), elle est dans la barre du bas, plus bas dans ce fichier.
const navSx = {
  color: 'inherit',
  display: { xs: 'none', sm: 'inline-flex' },
  '&.active': { bgcolor: 'rgba(255,255,255,0.14)' },
};

const bottomItemSx = {
  color: 'inherit',
  minWidth: 72,
  py: 0.75,
  borderRadius: 3,
  opacity: 0.8,
  '&.active': { opacity: 1, bgcolor: 'rgba(255,255,255,0.14)' },
};

export function AppLayout() {
  const { currentUser, friends, receivedRequests, pendingInvitations, pendingJoinRequests, notifications, getUser, getRaclette, addRaclette } = useApp();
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
  const [createOpen, setCreateOpen] = useState(false);

  const handleCreate = async (input: NewRacletteInput) => {
    await addRaclette(input);
    setCreateOpen(false);
    notify(input.inviteeIds.length > 0 ? 'Raclette ajoutée, les invitations sont envoyées.' : 'Raclette ajoutée.');
  };
  const context: LayoutContext = { openCreateRaclette: () => setCreateOpen(true) };

  return (
    <>
      <Box
        component="a"
        href="#contenu"
        sx={{ position: 'absolute', left: -9999, '&:focus': { left: 8, top: 8, zIndex: 2000, bgcolor: 'background.paper', p: 1 } }}
      >
        Aller au contenu
      </Box>
      <AppBar
        position="static"
        color="primary"
        elevation={0}
        // Encoche / barre d'état des smartphones (viewport-fit=cover)
        sx={{ pt: 'env(safe-area-inset-top)', pl: 'env(safe-area-inset-left)', pr: 'env(safe-area-inset-right)' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <Typography
            component={RouterLink}
            to="/"
            variant="h2"
            noWrap
            sx={{ color: 'secondary.main', textDecoration: 'none', mr: 'auto', fontSize: { xs: '1.2rem', sm: '1.4rem' }, minWidth: 0 }}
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
          {/* Les notifications restent en haut, sur tous les écrans */}
          <NotificationsMenu />
          <Button onClick={logout} sx={navSx} startIcon={<LogoutIcon />}>
            Déconnexion
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        component="main"
        id="contenu"
        // Place pour la barre du bas (et le bouton « + » qui la dépasse) sur téléphone
        sx={{ pb: { xs: 'calc(96px + env(safe-area-inset-bottom))', sm: 0 } }}
      >
        <Outlet context={context} />
      </Box>

      {/* Barre du bas : téléphone uniquement */}
      <Box
        component="nav"
        aria-label="Navigation principale"
        sx={{
          display: { xs: 'grid', sm: 'none' },
          // Colonnes : accueil | espace du bouton « + » (hors flux, car en position absolue) | profil
          gridTemplateColumns: '1fr 80px 1fr',
          alignItems: 'center',
          justifyItems: 'center',
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: (theme) => theme.zIndex.appBar,
          height: 'calc(64px + env(safe-area-inset-bottom))',
          pb: 'env(safe-area-inset-bottom)',
          pl: 'env(safe-area-inset-left)',
          pr: 'env(safe-area-inset-right)',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <Button
          component={NavLink}
          to="/"
          end
          sx={{ ...bottomItemSx, gridColumn: 1, gridRow: 1 }}
          aria-label={invitations > 0 ? `Accueil, ${invitations} demande${invitations > 1 ? 's' : ''} en attente de réponse` : 'Accueil'}
        >
          <Stack alignItems="center" spacing={0.25}>
            <Badge badgeContent={invitations} color="secondary">
              <HomeOutlinedIcon />
            </Badge>
            <Typography variant="caption" sx={{ lineHeight: 1 }}>
              Accueil
            </Typography>
          </Stack>
        </Button>

        {/* Bouton rond jaune, centré et en léger relief au-dessus de la barre */}
        <Fab
          color="secondary"
          aria-label="Ajouter une raclette"
          onClick={context.openCreateRaclette}
          sx={{
            position: 'absolute',
            left: '50%',
            top: -28,
            transform: 'translateX(-50%)',
            width: 64,
            height: 64,
            border: '4px solid',
            borderColor: 'background.default',
          }}
        >
          <AddIcon fontSize="large" />
        </Fab>

        <Button
          component={NavLink}
          to="/profil"
          sx={{ ...bottomItemSx, gridColumn: 3, gridRow: 1 }}
          aria-label={pending > 0 ? `Profil, ${pending} demande${pending > 1 ? 's' : ''} d'amitié en attente` : 'Profil'}
        >
          <Stack alignItems="center" spacing={0.25}>
            <Badge badgeContent={pending} color="secondary" overlap="circular">
              <UserAvatar name={currentUser.name} size={24} />
            </Badge>
            <Typography variant="caption" sx={{ lineHeight: 1 }}>
              Profil
            </Typography>
          </Stack>
        </Button>
      </Box>

      <RacletteFormModal open={createOpen} guestOptions={friends} onClose={() => setCreateOpen(false)} onSubmit={handleCreate} />
      <Toast {...toastProps} />
    </>
  );
}
