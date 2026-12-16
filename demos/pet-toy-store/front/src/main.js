import { createApp } from 'vue'
import { announcePreviewReadyWhenSettled } from '@vibe-coding-wiki/mock-runtime'
import store from './store'

import App from './App.vue'
import router from './router'
import { installDemoMockRuntime } from './mock'
import './style.css'
import './styles/account-workspace.css'

installDemoMockRuntime()

const app = createApp(App)
app.use(store)
app.use(router)
app.mount('#app')

announcePreviewReadyWhenSettled({
  router,
  projectSlug: 'pet-toy-store',
  side: 'front',
})
