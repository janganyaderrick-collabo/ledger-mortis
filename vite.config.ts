/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.ts'],
    // Rendering a whole graveyard in jsdom takes seconds; on a busy machine or CI runner the
    // default of 5 seconds made heavy render tests time out at random.
    testTimeout: 20000,
  },
});
