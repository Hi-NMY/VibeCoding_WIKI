import { fileURLToPath } from 'node:url'

import { defineConfig } from '@playwright/test'

const fixtureRoot = fileURLToPath(new URL('.', import.meta.url))
const repoRoot = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  testIgnore: /(?:(?:static|dev)-(?:pet-toy|furniture-home-store|mens-formalwear-store))\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4200',
    channel: 'chrome',
    headless: true,
    viewport: { width: 1280, height: 900 },
  },
  webServer: [
    {
      command: 'npx vite --config vite.config.js',
      cwd: fixtureRoot,
      url: 'http://127.0.0.1:4199',
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'npx vite apps/portfolio --host 127.0.0.1 --port 4200 --strictPort',
      cwd: repoRoot,
      url: 'http://127.0.0.1:4200/projects',
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
})
