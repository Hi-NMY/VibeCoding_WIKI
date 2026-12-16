import { createApp } from 'vue'
import dayjs from 'dayjs'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import 'dayjs/locale/zh-cn'
import './assets/theme/baseTheme.scss'
import store from './store'

import App from './App.vue'
import router from './router'
import { installDemoMockRuntime } from './mock'
import './style.css'

// 已移除 app.use(ElementPlus) 与 element-plus/dist/index.css：
// 改为 unplugin-vue-components 按需引入，组件样式由插件注入。
// 主题通过 CSS 变量覆盖实现，见 src/assets/theme/baseTheme.scss

dayjs.locale('zh-cn')

installDemoMockRuntime()

const app = createApp(App)
app.use(store)
app.use(router)

app.mount('#app')

announcePreviewReadyWhenSettled({
  router,
  projectSlug: 'pet-toy-store',
  side: 'admin',
})
