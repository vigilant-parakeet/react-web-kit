import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text', 'lcov'],
    },
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'https://www.example.com/',
      },
    },
    include: ['tests/**/*.spec.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
