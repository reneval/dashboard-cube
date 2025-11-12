import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    open: true,
  },
  resolve: {
    alias: {
      '@dashboard/core': path.resolve(__dirname, '../core/src'),
      '@dashboard/dashboard-builder': path.resolve(__dirname, '../dashboard-builder/src'),
      '@dashboard/embed-sdk': path.resolve(__dirname, '../embed-sdk/src'),
    },
  },
});
