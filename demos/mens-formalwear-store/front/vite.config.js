import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueSetupExtend from 'vite-plugin-vue-setup-extend'

function sanitizeStaticNetworkReferences() {
  return {
    name: 'sanitize-static-network-references',
    enforce: 'pre',
    transform(code, id) {
      const normalizedId = id.replaceAll('\\', '/')
      if (!normalizedId.includes('/node_modules/') || !code.includes('localhost')) {
        return null
      }
      return {
        code: code
          .replaceAll('http://localhost', 'about:blank')
          .replaceAll('(?:localhost|', '(?:'),
        map: null,
      }
    },
  }
}

export default defineConfig({
  base: '/demos/mens-formalwear-store/front/',
  plugins: [sanitizeStaticNetworkReferences(), vue(), tailwindcss(), vueSetupExtend()],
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
