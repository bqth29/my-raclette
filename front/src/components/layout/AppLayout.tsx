import { AppBar, Box, Button, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { UserAvatar } from '../common';

const navSx = {
  color: 'inherit',
  '&.active': { bgcolor: 'rgba(255,255,255,0.14)' },
};

export function AppLayout() {
  const { currentUser } = useApp();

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
          <Button component={NavLink} to="/" end sx={navSx}>
            Accueil
          </Button>
          <Button component={NavLink} to="/profil" sx={navSx} startIcon={<UserAvatar name={currentUser.name} size={24} />}>
            Profil
          </Button>
        </Toolbar>
      </AppBar>
      <Box component="main" id="contenu">
        <Outlet />
      </Box>
    </>
  );
}
