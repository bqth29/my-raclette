import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // L'API Python tourne sur le port 8000 (voir back/README.md). Passer par le proxy garde une seule
    // origine pour le front et l'API : le cookie de session fonctionne sans configuration CORS.
    proxy: { '/api': 'http://localhost:8000' },
  },
});
