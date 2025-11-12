import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],

  build: {
    lib: {
      entry: {
        index: path.resolve(__dirname, 'src/index.ts'),
        embed: path.resolve(__dirname, 'src/embed.tsx'),
      },
      name: 'DashboardEmbedSDK',
      formats: ['es', 'umd'],
      fileName: (format, entryName) => {
        if (entryName === 'embed') {
          return `embed.${format}.js`;
        }
        return `${entryName}.${format}.js`;
      },
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
        },
      },
    },
    sourcemap: true,
  },

  resolve: {
    alias: {
      '@dashboard/core': path.resolve(__dirname, '../core/src'),
      '@dashboard/dashboard-builder': path.resolve(__dirname, '../dashboard-builder/src'),
    },
  },

  server: {
    port: 5174,
    open: '/embed.html',
  },
});
