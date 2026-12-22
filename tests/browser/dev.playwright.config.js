import { defineConfig } from '@playwright/test'

const repoRoot = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

const port = Number(process.env.PET_TOY_DEV_PORT)
if (!Number.isInteger(port) || port <= 0 || port > 65535 || port === 10011) {
  throw new Error(
    'Run this configuration through npm run test:browser:dev so it receives an unused port.',
  )
}

const origin = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: '.',
  testMatch: [
    'dev-pet-toy.spec.js',
    'dev-furniture-home-store.spec.js',
    'dev-mens-formalwear-store.spec.js',
    'portfolio-initial-load.spec.js',
    'portfolio-filters.spec.js',
  ],
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: origin,
    channel: 'chrome',
    headless: true,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: repoRoot,
    url: `${origin}/projects`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
