import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: '/ProteinTracker/',
  build: {
    outDir: 'dist',
  },
  server: {
    port: 3000,
  },
});
