import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(
        new URL('../../apps/portfolio/src', import.meta.url),
      ),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4199,
    strictPort: true,
  },
  publicDir: 'fixture-public',
})
