import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser sees one origin, so cookies work and the API needs no CORS setup.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
