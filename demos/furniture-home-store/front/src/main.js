import { createApp } from 'vue'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import { installDemoMockRuntime } from './mock'
import store from './store'

import App from './App.vue'
import imageState from './directives/imageState'
import router from './router'
import './style.css'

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
    side: 'front',
  })
})
