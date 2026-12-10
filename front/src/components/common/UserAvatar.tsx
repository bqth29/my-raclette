import { Avatar } from '@mui/material';

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function UserAvatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <Avatar
      alt={name}
      sx={{ width: size, height: size, bgcolor: 'primary.main', fontSize: size * 0.4, fontWeight: 600 }}
    >
      {initials(name)}
    </Avatar>
  );
}
