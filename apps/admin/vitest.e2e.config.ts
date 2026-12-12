import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

/**
 * End-to-end configuration.
 *
 * - `jsdom` at http://127.0.0.1:5173 so `window.location` matches the origin the
 *   API trusts (the API rejects writes from any other origin with CSRF_INVALID).
 * - `VITE_API_BASE_URL` points the real request client at the loopback port the
 *   harness boots the API on.
 * - A single worker and no file parallelism: the flow is stateful and the API
 *   holds one in-memory database.
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: { url: 'http://127.0.0.1:5173/' },
    },
    env: {
      VITE_API_BASE_URL: 'http://127.0.0.1:3411',
    },
    globals: false,
    include: ['test/e2e/**/*.test.ts'],
    setupFiles: ['test/e2e/setup.ts'],
    pool: 'threads',
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    restoreMocks: true,
  },
})
