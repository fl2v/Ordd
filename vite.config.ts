import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base ('./') works both at / (local server, custom domain) and under a GitHub Pages subpath (/repo/).
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [react()],
  server: { port: 5199, host: '127.0.0.1' },
});
