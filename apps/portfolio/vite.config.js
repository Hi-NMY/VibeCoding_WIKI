import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import vueSetupExtend from 'vite-plugin-vue-setup-extend'

import { createDemoPreviewPlugin } from '../../tools/demo-preview-middleware.mjs'
import { createPortfolioInitialShellPlugin } from '../../tools/portfolio-initial-shell.mjs'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    createPortfolioInitialShellPlugin(),
    createDemoPreviewPlugin({ workspaceRoot: repoRoot }),
    vue(),
    tailwindcss(),
    vueDevTools(),
    vueSetupExtend(),
  ],
  server: {
    port: 10011,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: ['.ts', '.js'],
  },
  css: {
    preprocessorOptions: {
      less: {
        modifyVars: {},
      },
    },
  },
})
