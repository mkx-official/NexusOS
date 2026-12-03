import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    testTimeout: 30000,
    env: {
      DATABASE_URL: `file:${path.resolve(__dirname, 'tests/test.db')}`,
      SESSION_SECRET: 'test-secret-test-secret-test-secret',
    },
    fileParallelism: false,
  },
});
