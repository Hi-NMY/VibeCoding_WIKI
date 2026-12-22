import { createApp } from 'vue'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import { installDemoMockRuntime } from './mock'
import pinia from './store'
import { useAuthStore } from './store/modules/auth'
import { useCartStore } from './store/modules/cart'

import App from './App.vue'
import router from './router'
import './style.css'
import './styles/portal.css'

installDemoMockRuntime(window, {
  clearMemorySession() {
    useAuthStore(pinia).clearSession()
    useCartStore(pinia).reset()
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
    side: 'front',
  })
})
