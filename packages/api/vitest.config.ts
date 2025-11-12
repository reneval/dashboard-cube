import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.config.ts',
        '**/*.d.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@dashboard/core': path.resolve(__dirname, '../core/src'),
      '@dashboard/data-layer': path.resolve(__dirname, '../data-layer/src'),
      '@dashboard/embed-sdk': path.resolve(__dirname, '../embed-sdk/src'),
    },
  },
});
