import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // the app refuses to start without a valid API_KEY, so tests bring their own
    env: { NODE_ENV: 'test', API_KEY: 'test-key-0123456789abcdef' },
  },
});
