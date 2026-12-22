import { createApp } from 'vue'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import './assets/theme/baseTheme.scss'
import pinia from './store'
import { useAdminAuthStore } from './store/modules/auth'

import App from './App.vue'
import { installDemoMockRuntime } from './mock'
import router from './router'
import './style.css'
import './styles/admin.css'

// 已移除 app.use(ElementPlus) 与 element-plus/dist/index.css：
// 改为 unplugin-vue-components 按需引入，组件样式由插件注入。
// 主题通过 CSS 变量覆盖实现，见 src/assets/theme/baseTheme.scss

installDemoMockRuntime(window, {
  clearMemorySession() {
    useAdminAuthStore(pinia).clearSession()
  },
})

const app = createApp(App)
app.use(pinia)
app.use(router)

router.isReady().then(() => {
  app.mount('#app')
  announcePreviewReadyWhenSettled({
    router,
    projectSlug: 'mens-formalwear-store',
    side: 'admin',
  })
})
