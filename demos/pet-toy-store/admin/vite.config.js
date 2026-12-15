import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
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
  base: '/demos/pet-toy-store/admin/',
  plugins: [
    sanitizeStaticNetworkReferences(),
    vue(),
    vueSetupExtend(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
      dts: false,
    }),
    Components({
      resolvers: [ElementPlusResolver()],
      dts: false,
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: ['.ts', '.js'],
  },
})
