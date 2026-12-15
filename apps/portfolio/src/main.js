import { createApp } from 'vue'
import store from './store'

import App from './App.vue'
import router from './router'
import { portfolioProjects } from './data/projects'
import { validateProjects } from './data/validateProjects'
import './style.css'

validateProjects(portfolioProjects)

const app = createApp(App)
app.use(store)
app.use(router)

router.isReady().then(() => {
  app.mount('#app')
})
