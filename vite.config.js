import { fileURLToPath, URL } from 'node:url'
import { resolve } from 'path'

import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import vueSetupExtend from 'vite-plugin-vue-setup-extend'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss(), vueDevTools(), vueSetupExtend()],
  server: {
    port: 10011,
    host: '0.0.0.0',
    allowedHosts: true, // 允许所有主机访问,dev环境
    proxy: {
      '/api': {
        target: 'http://localhost:10086',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/base'),
      },
    },
  },
  resolve: {
    alias: [
      // {
      //   '@': fileURLToPath(new URL('./src', import.meta.url))
      // },
      {
        find: '@',
        replacement: resolve(__dirname, './src'),
      },
    ],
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
