import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '@/store/modules/auth'

export const constantRoutes = [
  {
    path: '/',
    alias: '/index',
    name: 'home',
    meta: { title: '正式男士正装' },
    component: () => import('@/views/index.vue'),
  },
  {
    path: '/products',
    name: 'products',
    meta: { title: '工作日正装 · 正式男士正装' },
    component: () => import('@/views/ProductsView.vue'),
  },
  {
    path: '/philosophy',
    name: 'philosophy',
    meta: { title: '品牌理念 · 正式男士正装' },
    component: () => import('@/views/PhilosophyView.vue'),
  },
  {
    path: '/products/:productId',
    name: 'product-detail',
    meta: { title: '商品详情 · 正式男士正装' },
    component: () => import('@/views/ProductDetailView.vue'),
  },
  {
    path: '/scenes/:sceneSlug',
    name: 'scene-detail',
    meta: { title: '场景指南 · 正式男士正装' },
    component: () => import('@/views/SceneDetailView.vue'),
  },
  {
    path: '/outfits/:outfitId',
    name: 'outfit-detail',
    meta: { title: '成套搭配 · 正式男士正装' },
    component: () => import('@/views/OutfitDetailView.vue'),
  },
  {
    path: '/coupons',
    name: 'coupons',
    meta: { title: '优惠券中心 · 正式男士正装' },
    component: () => import('@/views/CouponsView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    meta: { title: '登录 · 正式男士正装' },
    component: () => import('@/views/LoginView.vue'),
  },
  {
    path: '/register',
    name: 'register',
    meta: { title: '注册 · 正式男士正装' },
    component: () => import('@/views/RegisterView.vue'),
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    meta: { title: '找回密码 · 正式男士正装' },
    component: () => import('@/views/ForgotPasswordView.vue'),
  },
  {
    path: '/announcements',
    name: 'announcements',
    meta: { title: '公告中心 · 正式男士正装' },
    component: () => import('@/views/AnnouncementsView.vue'),
  },
  {
    path: '/announcements/:announcementId',
    name: 'announcement-detail',
    meta: { title: '公告详情 · 正式男士正装' },
    component: () => import('@/views/AnnouncementDetailView.vue'),
  },
  {
    path: '/cart',
    name: 'cart',
    meta: { title: '购物车 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/CartView.vue'),
  },
  {
    path: '/checkout',
    name: 'checkout',
    meta: { title: '结算 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/CheckoutView.vue'),
  },
  {
    path: '/payment/:orderId',
    name: 'payment',
    meta: { title: '模拟收银台 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/PaymentView.vue'),
  },
  {
    path: '/account',
    redirect: '/account/profile',
  },
  {
    path: '/account/profile',
    name: 'account-profile',
    meta: { title: '个人资料 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/ProfileView.vue'),
  },
  {
    path: '/account/addresses',
    name: 'account-addresses',
    meta: { title: '地址簿 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/AddressBookView.vue'),
  },
  {
    path: '/account/preferences',
    name: 'account-preferences',
    meta: { title: '正装偏好 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/PreferencesView.vue'),
  },
  {
    path: '/account/product-favorites',
    name: 'product-favorites',
    meta: { title: '商品收藏 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/ProductFavoritesView.vue'),
  },
  {
    path: '/account/outfit-favorites',
    name: 'outfit-favorites',
    meta: { title: '搭配收藏 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/OutfitFavoritesView.vue'),
  },
  {
    path: '/account/orders',
    name: 'account-orders',
    meta: { title: '订单列表 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/OrderListView.vue'),
  },
  {
    path: '/account/reviews',
    name: 'account-reviews',
    meta: { title: '我的评价 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/MyReviewsView.vue'),
  },
  {
    path: '/orders/:orderId',
    name: 'order-detail',
    meta: { title: '订单详情 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/OrderDetailView.vue'),
  },
  {
    path: '/orders/:orderId/after-sales/new',
    name: 'after-sale-new',
    meta: { title: '售后申请 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/AfterSaleNewView.vue'),
  },
  {
    path: '/after-sales/:afterSaleId',
    name: 'after-sale-detail',
    meta: { title: '售后详情 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/AfterSaleDetailView.vue'),
  },
  {
    path: '/orders/:orderId/reviews/new',
    name: 'review-new',
    meta: { title: '发表评价 · 正式男士正装', requiresAuth: true },
    component: () => import('@/views/WriteReviewView.vue'),
  },
  {
    path: '/403',
    name: 'forbidden',
    meta: { title: '无访问权限 · 正式男士正装' },
    component: () => import('@/views/ForbiddenView.vue'),
  },
  {
    path: '/404',
    name: 'not-found',
    meta: { title: '页面不存在 · 正式男士正装' },
    component: () => import('@/views/NotFoundView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found-catch-all',
    meta: { title: '页面不存在 · 正式男士正装' },
    component: () => import('@/views/NotFoundView.vue'),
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
        behavior: 'smooth',
      }
    }
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return `/login?redirect=${encodeURIComponent(to.fullPath)}`
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ?? '正式男士正装'
})

export default router
