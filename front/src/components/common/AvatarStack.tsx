import { Avatar, Box, Tooltip } from '@mui/material';
import type { CSSProperties } from 'react';
import type { User } from '../../types';
import { UserAvatar } from './UserAvatar';

/** Décalage supplémentaire (en px) entre deux avatars quand la pile s'ouvre au survol. */
const SPREAD = 14;
/** Part d'un avatar (en px) qui reste cachée sous son voisin quand la pile est fermée. */
const OVERLAP = 10;
const RING = 2;

interface Props {
  users: Pick<User, 'id' | 'name'>[];
  /** Nombre maximum d'avatars affichés ; les suivants sont regroupés dans une pastille « +N ». */
  max?: number;
  size?: number;
}

/**
 * Avatars empilés, comme les co-auteurs d'un commit sur GitHub : serrés au repos, ils s'écartent au survol.
 * L'écartement passe par `transform`, la mise en page (et donc la largeur de la colonne) ne bouge pas :
 * la pile s'ouvre vers la gauche, ancrée sur son bord droit.
 */
export function AvatarStack({ users, max = 4, size = 26 }: Props) {
  if (users.length === 0) return null;

  const hidden = users.length > max ? users.slice(max) : [];
  const visible = users.slice(0, max);
  const count = visible.length + (hidden.length > 0 ? 1 : 0);
  const inner = size - RING * 2;

  const item = (index: number, title: string, content: JSX.Element) => (
    <Tooltip key={index} title={title} arrow>
      <Box
        component="span"
        className="avatar-stack-item"
        style={{ '--rank': count - 1 - index } as CSSProperties}
        sx={{
          display: 'inline-flex',
          boxSizing: 'border-box',
          width: size,
          height: size,
          ml: index === 0 ? 0 : `-${OVERLAP}px`,
          border: `${RING}px solid`,
          borderColor: 'background.paper',
          borderRadius: '50%',
          transition: 'transform 0.2s ease',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        {content}
      </Box>
    </Tooltip>
  );

  return (
    <Box
      component="span"
      role="group"
      aria-label={`Participants : ${users.map((u) => u.name).join(', ')}`}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        '&:hover .avatar-stack-item': { transform: `translateX(calc(var(--rank) * -${SPREAD}px))` },
      }}
    >
      {visible.map((user, i) => item(i, user.name, <UserAvatar name={user.name} size={inner} />))}
      {hidden.length > 0 &&
        item(
          visible.length,
          hidden.map((u) => u.name).join(', '),
          <Avatar sx={{ width: inner, height: inner, bgcolor: 'action.selected', color: 'text.primary', fontSize: inner * 0.4, fontWeight: 600 }}>
            +{hidden.length}
          </Avatar>,
        )}
    </Box>
  );
}
