import { createRouter, createWebHashHistory } from 'vue-router'
import store from '@/store'
import { useCommerceStore } from '@/store/modules/commerce'

export const constantRoutes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/home/HomeView.vue'),
    meta: {
      title: '栖居家居 · 让家回到生活本身',
    },
  },
  {
    path: '/index',
    redirect: '/',
  },
  {
    path: '/scenes',
    name: 'scenes',
    component: () => import('@/views/scenes/SceneBrowseView.vue'),
    meta: {
      title: '空间场景 · 栖居家居',
    },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/products/ProductListView.vue'),
    meta: {
      title: '全部家具 · 栖居家居',
    },
  },
  {
    path: '/products/:productId',
    name: 'product-detail',
    component: () => import('@/views/products/ProductDetailView.vue'),
    meta: {
      title: '家具详情 · 栖居家居',
    },
  },
  {
    path: '/space-collections',
    name: 'space-collections',
    component: () => import('@/views/space-collections/SpaceCollectionListView.vue'),
    meta: {
      title: '空间搭配提案 · 栖居家居',
    },
  },
  {
    path: '/space-collections/:collectionId',
    name: 'space-collection-detail',
    component: () =>
      import('@/views/space-collections/SpaceCollectionDetailView.vue'),
    meta: {
      title: '空间搭配详情 · 栖居家居',
    },
  },
  {
    path: '/care-guides',
    name: 'care-guides',
    component: () => import('@/views/care-guides/CareGuideListView.vue'),
    meta: {
      title: '养护知识 · 栖居家居',
    },
  },
  {
    path: '/care-guides/:articleId',
    name: 'care-guide-detail',
    component: () => import('@/views/care-guides/CareGuideDetailView.vue'),
    meta: {
      title: '养护文章 · 栖居家居',
    },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/about/AboutView.vue'),
    meta: {
      title: '关于栖居 · 栖居家居',
    },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: {
      title: '登录 · 栖居家居',
    },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: {
      title: '创建账户 · 栖居家居',
    },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/views/cart/CartView.vue'),
    meta: {
      title: '购物车 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: () => import('@/views/checkout/CheckoutView.vue'),
    meta: {
      title: '订单确认 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account',
    name: 'account',
    component: () => import('@/views/account/ProfileView.vue'),
    meta: {
      title: '个人中心 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/addresses',
    name: 'account-addresses',
    component: () => import('@/views/account/AddressesView.vue'),
    meta: {
      title: '地址管理 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/orders',
    name: 'account-orders',
    component: () => import('@/views/account/OrdersView.vue'),
    meta: {
      title: '我的订单 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/orders/:orderId',
    name: 'account-order-detail',
    component: () => import('@/views/account/OrderDetailView.vue'),
    meta: {
      title: '订单详情 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/after-sales',
    name: 'account-after-sales',
    component: () => import('@/views/account/AfterSalesView.vue'),
    meta: {
      title: '售后服务 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/after-sales/:afterSaleId',
    name: 'account-after-sale-detail',
    component: () => import('@/views/account/AfterSaleDetailView.vue'),
    meta: {
      title: '售后详情 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/reviews',
    name: 'account-reviews',
    component: () => import('@/views/account/ReviewsView.vue'),
    meta: {
      title: '我的评价 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/favorites',
    name: 'account-favorites',
    component: () => import('@/views/account/FavoritesView.vue'),
    meta: {
      title: '收藏与最近浏览 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/account/notifications',
    name: 'account-notifications',
    component: () => import('@/views/account/NotificationsView.vue'),
    meta: {
      title: '通知中心 · 栖居家居',
      requiresAuth: true,
    },
  },
  {
    path: '/404',
    name: 'not-found',
    component: () => import('@/views/errors/NotFoundView.vue'),
    meta: {
      title: '页面未找到 · 栖居家居',
    },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/errors/ForbiddenView.vue'),
    meta: {
      title: '无权限访问 · 栖居家居',
    },
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/errors/NotFoundView.vue'),
    meta: {
      title: '页面未找到 · 栖居家居',
    },
  },
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

function createLoginLocation(fullPath) {
  return `/login?redirect=${encodeURIComponent(fullPath)}`
}

if (typeof window !== 'undefined') {
  window.addEventListener('auth:expired', () => {
    if (router.currentRoute.value.path === '/login') return
    router.replace(createLoginLocation(router.currentRoute.value.fullPath))
  })
}

router.beforeEach((to) => {
  if (!to.meta.requiresAuth) return true
  const commerce = useCommerceStore(store)
  if (commerce.isLoggedIn) return true
  return createLoginLocation(to.fullPath)
})

router.afterEach((to) => {
  document.title = to.meta.title || '栖居家居 · 家具与生活'
})

export default router
