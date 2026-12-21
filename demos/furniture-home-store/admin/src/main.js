import { createApp } from 'vue'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import './assets/theme/baseTheme.scss'
import './assets/style/admin-workspace.css'
import store from './store'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

import App from './App.vue'
import imageState from './directives/imageState'
import { installDemoMockRuntime } from './mock'
import router from './router'
import './style.css'

// 已移除 app.use(ElementPlus) 与 element-plus/dist/index.css：
// 改为 unplugin-vue-components 按需引入，组件样式由插件注入。
// 主题通过 CSS 变量覆盖实现，见 src/assets/theme/baseTheme.scss

dayjs.locale('zh-cn')

installDemoMockRuntime()

const app = createApp(App)
app.use(store)
app.use(router)
app.directive('image-state', imageState)

router.isReady().then(() => {
  app.mount('#app')
  announcePreviewReadyWhenSettled({
    router,
    projectSlug: 'furniture-home-store',
    side: 'admin',
  })
})
