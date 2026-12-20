import { createApp } from 'vue'
import store from './store'

import App from './App.vue'
import router from './router'
import { portfolioProjects } from './data/projects'
import { validateProjects } from './data/validateProjects'
import { coordinateInitialDestination } from './utils/initialLoad'
import './style.css'

validateProjects(portfolioProjects)

const app = createApp(App)
app.use(store)
app.use(router)

coordinateInitialDestination({
  router,
  mount: () => app.mount('#app'),
  root: () => document.querySelector('#app'),
}).catch((error) => {
  console.error('Portfolio initial destination did not settle.', error)
})
