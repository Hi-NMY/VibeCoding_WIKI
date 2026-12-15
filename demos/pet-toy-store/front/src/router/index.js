import { createRouter, createWebHashHistory } from 'vue-router'
import pinia from '@/store'
import { useAuthStore } from '@/store/modules/auth'

export const constantRoutes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/home/HomeView.vue'),
  },
  {
    path: '/index',
    redirect: '/',
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/discovery/ProductListView.vue'),
  },
  {
    path: '/products/:productId',
    name: 'product-detail',
    component: () => import('@/views/catalog/ProductDetailView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/views/cart/CartView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: () => import('@/views/checkout/CheckoutView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account',
    name: 'account',
    component: () => import('@/views/account/AccountView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/profile',
    name: 'account-profile',
    component: () => import('@/views/account/ProfileView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/addresses',
    name: 'account-addresses',
    component: () => import('@/views/account/AddressesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/pets',
    name: 'account-pets',
    component: () => import('@/views/account/PetsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/points',
    name: 'account-points',
    component: () => import('@/views/account/PointsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/favorites',
    name: 'account-favorites',
    component: () => import('@/views/account/FavoritesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/stock-alerts',
    name: 'account-stock-alerts',
    component: () => import('@/views/account/StockAlertsView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/aftersales',
    name: 'account-aftersales',
    component: () => import('@/views/account/AftersalesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/aftersales/:aftersaleId',
    name: 'account-aftersale-detail',
    component: () => import('@/views/account/AftersaleDetailView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/orders',
    name: 'account-orders',
    component: () => import('@/views/account/OrdersView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/orders/:orderId',
    name: 'account-order-detail',
    component: () => import('@/views/account/OrderDetailView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/knowledge',
    name: 'knowledge',
    component: () => import('@/views/knowledge/KnowledgeListView.vue'),
  },
  {
    path: '/knowledge/:articleId',
    name: 'knowledge-detail',
    redirect: (to) => ({
      name: 'knowledge',
      query: { article: String(to.params.articleId || '') },
    }),
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/about/AboutView.vue'),
  },
  {
    path: '/messages',
    name: 'messages',
    component: () => import('@/views/account/MessagesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/system/ForbiddenView.vue'),
  },
  {
    path: '/404',
    name: 'not-found',
    component: () => import('@/views/system/NotFoundView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404',
  },
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      return {
        el: to.hash,
        top: 96,
        behavior: 'smooth',
      }
    }
    return { left: 0, top: 0 }
  },
})

function safeRedirect(value) {
  const redirect = String(value || '')
  return redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/'
}

router.beforeEach(async (to) => {
  const authStore = useAuthStore(pinia)

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return safeRedirect(to.query.redirect)
  }

  if (!to.meta.requiresAuth) {
    return true
  }

  if (!authStore.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (!authStore.profile) {
    try {
      await authStore.restoreSession()
    } catch {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }

  return true
})

export default router
