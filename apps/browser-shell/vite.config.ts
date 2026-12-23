import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path: production is served behind Traefik under /play-platform (the
// prefix is stripped upstream, but asset URLs in index.html must keep it).
// Dev serves from root. Override with VITE_BASE for other mounts.
const base = process.env.VITE_BASE ?? (process.env.NODE_ENV === 'production' ? '/play-platform/' : '/');

// Dev proxy: WS and REST to the session service (:8940).
export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 8941,
    proxy: {
      '/ws': { target: process.env.SESSION_SERVICE_URL ?? 'http://localhost:8940', ws: true },
      '/api': { target: process.env.SESSION_SERVICE_URL ?? 'http://localhost:8940', changeOrigin: true },
    },
  },
});