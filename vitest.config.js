import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': '/src' } },
  test: {
    resultsDir: 'tests/report/unit/',
    coverage: {
      provider: 'c8',
      reporter: ['text', 'json', 'html'],
    },
    environment: 'jsdom',
    globals: true,
    include: ['**/*.test.js']
  }
});
