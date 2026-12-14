import { useState } from 'react';
import { Badge, Box, Button, IconButton, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Popover, Stack, Typography } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { Link as RouterLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { describeNotification, formatRelativeTime } from '../../utils/notifications';
import { UserAvatar } from '../common';

/** Cloche de la barre de navigation : changements sur les raclettes auxquelles on participe. */
export function NotificationsMenu() {
  const { notifications, getUser, getRaclette, refreshNotifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const unread = notifications.filter((n) => !n.read).length;

  const open = (e: React.MouseEvent<HTMLElement>) => {
    setAnchor(e.currentTarget);
    // Les changements faits par les autres arrivent en dehors de cette session : on recharge à l'ouverture.
    void refreshNotifications();
  };

  return (
    <>
      <IconButton
        color="inherit"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={unread > 0 ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}` : 'Notifications'}
      >
        <Badge badgeContent={unread} color="secondary">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 380, maxWidth: 'calc(100vw - 16px)' }, role: 'dialog', 'aria-label': 'Notifications' } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
          <Typography variant="h2" component="h2" sx={{ fontSize: '1.1rem' }}>
            Notifications
          </Typography>
          {unread > 0 && (
            <Button size="small" onClick={() => markAllNotificationsRead()}>
              Tout marquer comme lu
            </Button>
          )}
        </Stack>
        {notifications.length === 0 ? (
          <Typography color="text.secondary" sx={{ px: 2, py: 3 }}>
            Aucune notification pour le moment. Vous serez prévenu(e) quand une raclette change : date, lieu, provisions ou appareils.
          </Typography>
        ) : (
          <List sx={{ maxHeight: 420, overflowY: 'auto' }}>
            {notifications.map((n) => {
              const actor = getUser(n.actorId);
              const raclette = getRaclette(n.racletteId);
              return (
                <ListItem key={n.id} disablePadding>
                  <ListItemButton
                    component={RouterLink}
                    to={raclette ? `/raclette/${raclette.id}` : '/'}
                    onClick={() => {
                      setAnchor(null);
                      if (!n.read) void markNotificationRead(n.id);
                    }}
                    sx={{ alignItems: 'flex-start', bgcolor: n.read ? undefined : 'action.hover' }}
                  >
                    <ListItemAvatar>
                      <UserAvatar name={actor?.name ?? '?'} />
                    </ListItemAvatar>
                    <ListItemText
                      primary={describeNotification(n, actor?.name ?? 'Quelqu’un', raclette)}
                      primaryTypographyProps={{ fontWeight: n.read ? 400 : 600, variant: 'body2' }}
                      secondary={
                        <>
                          {!n.read && <Box component="span" sx={{ position: 'absolute', left: -9999 }}>Non lue. </Box>}
                          {formatRelativeTime(n.createdAt)}
                        </>
                      }
                    />
                    {!n.read && (
                      <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'secondary.main', mt: 1, ml: 1, flexShrink: 0 }} />
                    )}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        )}
      </Popover>
    </>
  );
}
