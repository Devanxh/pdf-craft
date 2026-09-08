import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const base = process.env.VERCEL ? '/' : '/pdf-craft/';

export default defineConfig({
  plugins: [react()],
  base,
});
