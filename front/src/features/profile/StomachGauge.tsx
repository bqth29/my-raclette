import { Box, Stack, Typography } from '@mui/material';
import { STOMACH_SIZES, stomachInfo } from '../../constants/stomach';
import type { StomachSize } from '../../constants/stomach';

/** Jauge à cinq barres croissantes, remplies jusqu'à la taille d'estomac choisie. */
export function StomachGauge({ size }: { size?: StomachSize }) {
  const level = size ? STOMACH_SIZES.findIndex((s) => s.value === size) : -1;
  const info = size ? stomachInfo(size) : undefined;

  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Box
        role="img"
        aria-label={info ? `Taille d'estomac ${info.value} (de XS à XL) : ${info.label}` : "Taille d'estomac non renseignée"}
        sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, height: 40, flexShrink: 0 }}
      >
        {STOMACH_SIZES.map((s, i) => (
          <Box
            key={s.value}
            sx={{
              width: 10,
              height: 12 + i * 7,
              borderRadius: 1,
              bgcolor: i <= level ? 'secondary.main' : 'divider',
              transition: 'background-color 0.2s',
            }}
          />
        ))}
      </Box>
      {info ? (
        <Box sx={{ minWidth: 0 }}>
          <Typography component="p" sx={{ fontFamily: 'Bricolage Grotesque, sans-serif', fontWeight: 700, fontSize: '1.6rem', lineHeight: 1 }}>
            {info.value}
            <Typography component="span" sx={{ ml: 1, fontFamily: 'inherit', fontWeight: 600, fontSize: '1rem' }}>
              {info.label}
            </Typography>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {info.description}
          </Typography>
        </Box>
      ) : (
        <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
          Non renseignée
        </Typography>
      )}
    </Stack>
  );
}
