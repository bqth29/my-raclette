import { Box, CircularProgress } from '@mui/material';

/** Écran de chargement plein écran (restauration de la session, premier chargement des données). */
export function FullScreenLoader() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
      <CircularProgress aria-label="Chargement" />
    </Box>
  );
}
