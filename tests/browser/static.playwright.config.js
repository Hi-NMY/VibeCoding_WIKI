import { defineConfig } from '@playwright/test'

const repoRoot = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

export default defineConfig({
  testDir: '.',
  testMatch:
    /(?:static-pet-toy|static-furniture-home-store|static-mens-formalwear-store|portfolio-navigation|portfolio-initial-load|portfolio-inquiry|portfolio-filters)\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: 'http://127.0.0.1:4311',
    channel: 'chrome',
    headless: true,
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  webServer: {
    command: 'node tools/serve-spa.mjs --dist dist --port 4311',
    cwd: repoRoot,
    url: 'http://127.0.0.1:4311/projects',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
