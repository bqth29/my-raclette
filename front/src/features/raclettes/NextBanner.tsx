import { Box, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import type { Raclette } from '../../types';
import { formatDate, isUpcoming } from '../../utils/raclette';

export function NextBanner({ raclettes }: { raclettes: Raclette[] }) {
  const next = raclettes.filter((r) => isUpcoming(r.date)).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return null;

  return (
    <Box sx={{ overflow: 'hidden', whiteSpace: 'nowrap', bgcolor: 'secondary.main', borderRadius: 1, py: 1, mb: 3 }}>
      <Box
        sx={{
          display: 'inline-block',
          pl: '100%',
          animation: 'defile 18s linear infinite',
          '@keyframes defile': { to: { transform: 'translateX(-100%)' } },
          '&:hover, &:focus-within': { animationPlayState: 'paused' },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none', pl: 2, whiteSpace: 'normal' },
        }}
      >
        <Link component={RouterLink} to={`/raclette/${next.id}`} color="secondary.contrastText" fontWeight={600}>
          🧀 Prochaine raclette : {formatDate(next.date)}, {next.place}
        </Link>
      </Box>
    </Box>
  );
}
