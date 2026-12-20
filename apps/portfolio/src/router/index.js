import { createRouter, createWebHistory } from 'vue-router'

import { readPortfolioEntry } from '@/data/portfolioNavigation'

export const constantRoutes = [
  {
    path: '/',
    redirect: '/projects',
  },
  {
    path: '/index',
    name: 'index',
    component: () => import('@/views/index.vue'),
  },
  {
    path: '/projects',
    name: 'projects',
    component: () => import('@/views/CatalogView.vue'),
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: () => import('@/views/ProjectDetailView.vue'),
    props: true,
  },
  {
    path: '/preview/:slug/:side',
    name: 'preview',
    component: () => import('@/views/PreviewView.vue'),
    props: true,
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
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
      const entry = readPortfolioEntry(globalThis.history?.state, to)
      if (entry) {
        return { left: 0, top: entry.scrollY, behavior: 'auto' }
      }
      return { left: 0, top: 0 }
    },
  })
}

const router = createPortfolioRouter()

export default router
