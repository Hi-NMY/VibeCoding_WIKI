import { createRouter, createWebHistory } from 'vue-router'

export const constantRoutes = [
  {
    path: '/',
    redirect: '/projects',
  },
  {
    path: '/index',
    name: 'index',
    component: () => import('@/views/index.vue'),
    meta: { appHeader: true },
  },
  {
    path: '/projects',
    name: 'projects',
    component: () => import('@/views/CatalogView.vue'),
    meta: { appHeader: true },
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: () => import('@/views/ProjectDetailView.vue'),
    props: true,
    meta: { appHeader: true },
  },
  {
    path: '/preview/:slug/:side',
    name: 'preview',
    component: () => import('@/views/PreviewView.vue'),
    props: true,
    meta: { appHeader: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { appHeader: true },
  },
]

export function projectDetailPath(slug) {
  return `/projects/${encodeURIComponent(slug)}`
}

export function previewPath(slug, side, { autoStart = true } = {}) {
  const path = `/preview/${encodeURIComponent(slug)}/${encodeURIComponent(side)}`
  return autoStart ? `${path}?start=1` : path
}

export function createPortfolioRouter(history = createWebHistory()) {
  return createRouter({
    history,
    routes: constantRoutes,
    scrollBehavior(to) {
      if (to.name === 'projects') {
        return false
      }
      return { left: 0, top: 0 }
    },
  })
}

const router = createPortfolioRouter()

export default router
