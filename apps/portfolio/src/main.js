import { createApp } from 'vue'
import store from './store'

import App from './App.vue'
import router from './router'
import { PORTFOLIO_CONFIG } from './data/projects'
import { validatePortfolioConfig } from './data/validateProjects'
import { coordinateInitialDestination } from './utils/initialLoad'
import { installPortfolioNavigation } from './utils/portfolioNavigationCoordinator'
import { cancelProjectMaskNavigation } from './utils/projectVisualMotion'
import './style.css'

validatePortfolioConfig(PORTFOLIO_CONFIG)

const app = createApp(App)
const portfolioNavigation = installPortfolioNavigation(router, {
  onTraversal(traversal) {
    if (traversal.kind === 'browser-traversal' || traversal.kind === 'page-show') {
      cancelProjectMaskNavigation()
    }
  },
  onRouteError: cancelProjectMaskNavigation,
})
app.use(store)
app.use(router)

coordinateInitialDestination({
  router,
  mount: () => {
    app.mount('#app')
    portfolioNavigation.reconcileAfterMount({ restoreFocus: false })
  },
  root: () => document.querySelector('#app'),
}).catch((error) => {
  console.error('Portfolio initial destination did not settle.', error)
})
