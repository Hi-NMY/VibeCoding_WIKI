import { createRouter, createWebHashHistory } from 'vue-router'
import { useAdminAuthStore } from '@/store/modules/auth'
import AdminForbiddenView from '@/views/AdminForbiddenView.vue'

export const constantRoutes = [
  { path: '/', redirect: '/workbench' },
  {
    path: '/login',
    name: 'admin-login',
    component: () => import('@/views/AdminLoginView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/workbench',
    name: 'workbench',
    component: () => import('@/views/WorkbenchView.vue'),
    meta: { title: '工作台', requiresAuth: true, pageRoute: '/workbench' },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { title: '数据监控', requiresAuth: true, pageRoute: '/dashboard' },
  },
  {
    path: '/admin-users',
    name: 'admin-users',
    component: () => import('@/views/AdminUsersView.vue'),
    meta: {
      title: '管理员账号',
      requiresAuth: true,
      superOnly: true,
      pageRoute: '/admin-users',
    },
  },
  {
    path: '/roles',
    name: 'roles',
    component: () => import('@/views/RolesView.vue'),
    meta: {
      title: '角色与页面权限',
      requiresAuth: true,
      superOnly: true,
      pageRoute: '/roles',
    },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/ProductsAdminView.vue'),
    meta: { title: '商品管理', requiresAuth: true, pageRoute: '/products' },
  },
  {
    path: '/products/new',
    name: 'product-new',
    component: () => import('@/views/ProductEditView.vue'),
    meta: { title: '新增商品', requiresAuth: true, pageRoute: '/products' },
  },
  {
    path: '/products/:productId/edit',
    name: 'product-edit',
    component: () => import('@/views/ProductEditView.vue'),
    meta: { title: '编辑商品', requiresAuth: true, pageRoute: '/products' },
  },
  {
    path: '/inventory',
    name: 'inventory',
    component: () => import('@/views/InventoryView.vue'),
    meta: { title: '库存管理', requiresAuth: true, pageRoute: '/inventory' },
  },
  {
    path: '/dictionaries',
    name: 'dictionaries',
    component: () => import('@/views/DictionariesView.vue'),
    meta: { title: '业务字典', requiresAuth: true, pageRoute: '/dictionaries' },
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/views/OrdersAdminView.vue'),
    meta: { title: '订单管理', requiresAuth: true, pageRoute: '/orders' },
  },
  {
    path: '/orders/:orderId',
    name: 'order-detail',
    component: () => import('@/views/OrderAdminDetailView.vue'),
    meta: { title: '订单详情', requiresAuth: true, pageRoute: '/orders' },
  },
  {
    path: '/after-sales',
    name: 'after-sales',
    component: () => import('@/views/AfterSalesAdminView.vue'),
    meta: { title: '售后管理', requiresAuth: true, pageRoute: '/after-sales' },
  },
  {
    path: '/after-sales/:afterSaleId',
    name: 'after-sale-detail',
    component: () => import('@/views/AfterSaleAdminDetailView.vue'),
    meta: { title: '售后详情', requiresAuth: true, pageRoute: '/after-sales' },
  },
  {
    path: '/customers',
    name: 'customers',
    component: () => import('@/views/CustomersView.vue'),
    meta: { title: '顾客管理', requiresAuth: true, pageRoute: '/customers' },
  },
  {
    path: '/coupons',
    name: 'coupons',
    component: () => import('@/views/CouponsAdminView.vue'),
    meta: { title: '优惠券管理', requiresAuth: true, pageRoute: '/coupons' },
  },
  {
    path: '/reviews',
    name: 'reviews',
    component: () => import('@/views/ReviewsAdminView.vue'),
    meta: { title: '评价管理', requiresAuth: true, pageRoute: '/reviews' },
  },
  {
    path: '/content/home',
    name: 'content-home',
    component: () => import('@/views/ContentManagementView.vue'),
    props: { kind: 'home' },
    meta: { title: '首页内容管理', requiresAuth: true, pageRoute: '/content/home' },
  },
  {
    path: '/content/scenes',
    name: 'content-scenes',
    component: () => import('@/views/ContentManagementView.vue'),
    props: { kind: 'scene' },
    meta: { title: '场景专题管理', requiresAuth: true, pageRoute: '/content/scenes' },
  },
  {
    path: '/content/outfits',
    name: 'content-outfits',
    component: () => import('@/views/ContentManagementView.vue'),
    props: { kind: 'outfit' },
    meta: { title: '成套搭配管理', requiresAuth: true, pageRoute: '/content/outfits' },
  },
  {
    path: '/content/announcements',
    name: 'content-announcements',
    component: () => import('@/views/ContentManagementView.vue'),
    props: { kind: 'announcement' },
    meta: { title: '公告管理', requiresAuth: true, pageRoute: '/content/announcements' },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: AdminForbiddenView,
    meta: { title: '403', requiresAuth: true },
  },
  {
    path: '/404',
    name: 'not-found',
    component: () => import('@/views/AdminNotFoundView.vue'),
    meta: { title: '404' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found-catch-all',
    component: () => import('@/views/AdminNotFoundView.vue'),
    meta: { title: '404' },
  },
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const authStore = useAdminAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return `/login?redirect=${encodeURIComponent(to.fullPath)}`
  }
  if (
    to.meta.pageRoute &&
    (!authStore.isPageAllowed(to.meta.pageRoute) ||
      (to.meta.superOnly && !authStore.isSuperAdmin))
  ) {
    authStore.denyRoute(to.fullPath)
    return true
  }
  authStore.clearForbidden()
  return true
})

router.afterEach((to) => {
  document.title = `${to.meta.title ?? '运营管理'} · 正式男士正装运营管理`
})

export default router
