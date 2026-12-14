import { createRouter, createWebHistory } from 'vue-router'

export const constantRoutes = [
  {
    path: '/',
    redirect: '/themCheck',
  },
  {
    path: '/themCheck',
    name: 'themCheck',
    component: () => import('@/views/themCheck/index.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes,
})

export default router
