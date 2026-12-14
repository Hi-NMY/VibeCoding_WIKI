import { fileURLToPath, URL } from 'node:url'
import { resolve } from 'path'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import vueSetupExtend from 'vite-plugin-vue-setup-extend'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    vueSetupExtend(),

    // 仅为 ElMessage / ElMessageBox / ElNotification / ElLoading 这类
    // “脚本内函数式调用”的符号补 import + 样式 side-effect。
    // 模板组件由下面的 Components 负责。
    AutoImport({
      // 刻意不配 imports: ['vue','vue-router','pinia']，保持项目现有显式 import 风格
      resolvers: [ElementPlusResolver()],
      dts: false, // 项目未装 typescript，显式关闭，避免日后静默生成 auto-imports.d.ts
    }),

    // 模板里的 <el-button> / <el-table> / v-loading 等按需引入，
    // 样式走 importStyle 默认值 'css'（引入编译好的 CSS，不编译 element-plus 的 scss 源码）
    Components({
      resolvers: [ElementPlusResolver()],
      dts: false,
    }),
  ],
  server: {
    port: 10010,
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
})
