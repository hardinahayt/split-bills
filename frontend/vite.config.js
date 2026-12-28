import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser calls /api/... on the frontend's own address and Vite passes it on
// to the backend, so the backend doesn't need CORS.
const proxy = {
  '/api': {
    target: process.env.API_URL || 'http://localhost:4000',
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});
