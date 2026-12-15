import { createRouter, createWebHashHistory } from 'vue-router'
import pinia from '@/store'
import { useAdminAuthStore } from '@/store/modules/auth'

const AdminLayout = () => import('@/layouts/AdminLayout.vue')
const AdminLoginView = () => import('@/views/admin/auth/LoginView.vue')
const AdminWorkbenchView = () => import('@/views/admin/operations/WorkbenchView.vue')
const AdminAnalyticsView = () => import('@/views/admin/operations/AnalyticsView.vue')
const AdminCategoriesView = () => import('@/views/admin/catalog/CategoriesView.vue')
const AdminTagsView = () => import('@/views/admin/catalog/TagsView.vue')
const AdminProductsView = () => import('@/views/admin/catalog/ProductsView.vue')
const AdminProductEditView = () => import('@/views/admin/catalog/ProductEditView.vue')
const AdminInventoryRecordsView = () => import('@/views/admin/catalog/InventoryRecordsView.vue')
const AdminUsersView = () => import('@/views/admin/identity/UsersView.vue')
const AdminOrdersView = () => import('@/views/admin/trade/OrdersView.vue')
const AdminOrderDetailView = () => import('@/views/admin/trade/OrderDetailView.vue')
const AdminAftersalesView = () => import('@/views/admin/trade/AftersalesView.vue')
const AdminAftersaleDetailView = () => import('@/views/admin/trade/AftersaleDetailView.vue')
const AdminStoreView = () => import('@/views/admin/operations/StoreView.vue')
const AdminArticlesView = () => import('@/views/admin/content/ArticlesView.vue')
const AdminErrorView = () => import('@/views/admin/system/AdminErrorView.vue')

export const constantRoutes = [
  {
    path: '/',
    redirect: '/admin/workbench',
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: AdminLoginView,
    meta: { guestOnly: true },
  },
  {
    path: '/admin',
    component: AdminLayout,
    redirect: '/admin/workbench',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'workbench',
        name: 'admin-workbench',
        component: AdminWorkbenchView,
        meta: {
          title: '工作台',
          breadcrumb: ['首页', '工作台'],
          permissionCode: 'admin:workbench:view',
        },
      },
      {
        path: 'analytics',
        name: 'admin-analytics',
        component: AdminAnalyticsView,
        meta: {
          title: '数据监控',
          breadcrumb: ['首页', '数据监控'],
          permissionCode: 'admin:analytics:view',
        },
      },
      {
        path: 'categories',
        name: 'admin-categories',
        component: AdminCategoriesView,
        meta: {
          title: '商品分类管理',
          breadcrumb: ['首页', '商品管理', '商品分类'],
          permissionCode: 'admin:category:view',
        },
      },
      {
        path: 'tags',
        name: 'admin-tags',
        component: AdminTagsView,
        meta: {
          title: '适配标签管理',
          breadcrumb: ['首页', '商品管理', '适配标签'],
          permissionCode: 'admin:tag:view',
        },
      },
      {
        path: 'products',
        name: 'admin-products',
        component: AdminProductsView,
        meta: {
          title: '商品管理',
          breadcrumb: ['首页', '商品管理', '商品列表'],
          permissionCode: 'admin:product:view',
        },
      },
      {
        path: 'products/new',
        name: 'admin-product-create',
        component: AdminProductEditView,
        meta: {
          title: '新增商品',
          breadcrumb: ['首页', '商品管理', '新增商品'],
          permissionCode: 'admin:product:view',
        },
      },
      {
        path: 'products/:productId/edit',
        name: 'admin-product-edit',
        component: AdminProductEditView,
        meta: {
          title: '编辑商品',
          breadcrumb: ['首页', '商品管理', '编辑商品'],
          permissionCode: 'admin:product:view',
        },
      },
      {
        path: 'inventory-records',
        name: 'admin-inventory-records',
        component: AdminInventoryRecordsView,
        meta: {
          title: '库存流水',
          breadcrumb: ['首页', '商品管理', '库存流水'],
          permissionCode: 'admin:inventory:view',
        },
      },
      {
        path: 'orders',
        name: 'admin-orders',
        component: AdminOrdersView,
        meta: {
          title: '订单管理',
          breadcrumb: ['首页', '交易管理', '订单管理'],
          permissionCode: 'admin:order:view',
        },
      },
      {
        path: 'orders/:orderId',
        name: 'admin-order-detail',
        component: AdminOrderDetailView,
        meta: {
          title: '订单详情',
          breadcrumb: ['首页', '交易管理', '订单详情'],
          permissionCode: 'admin:order:view',
        },
      },
      {
        path: 'aftersales',
        name: 'admin-aftersales',
        component: AdminAftersalesView,
        meta: {
          title: '售后管理',
          breadcrumb: ['首页', '交易管理', '售后管理'],
          permissionCode: 'admin:aftersale:view',
        },
      },
      {
        path: 'aftersales/:aftersaleId',
        name: 'admin-aftersale-detail',
        component: AdminAftersaleDetailView,
        meta: {
          title: '售后详情',
          breadcrumb: ['首页', '交易管理', '售后详情'],
          permissionCode: 'admin:aftersale:view',
        },
      },
      {
        path: 'users',
        name: 'admin-users',
        component: AdminUsersView,
        meta: {
          title: '用户管理',
          breadcrumb: ['首页', '用户管理'],
          permissionCode: 'admin:user:view',
        },
      },
      {
        path: 'store',
        name: 'admin-store',
        component: AdminStoreView,
        meta: {
          title: '门店设置',
          breadcrumb: ['首页', '门店设置'],
          permissionCode: 'admin:store:view',
        },
      },
      {
        path: 'articles',
        name: 'admin-articles',
        component: AdminArticlesView,
        meta: {
          title: '知识文章',
          breadcrumb: ['首页', '内容管理', '知识文章'],
          permissionCode: 'admin:article:view',
        },
      },
      {
        path: '403',
        name: 'admin-forbidden',
        component: AdminErrorView,
        meta: { title: '403', breadcrumb: ['首页', '403'], code: '403' },
      },
      {
        path: '404',
        name: 'admin-not-found',
        component: AdminErrorView,
        meta: { title: '404', breadcrumb: ['首页', '404'], code: '404' },
      },
      {
        path: ':pathMatch(.*)*',
        name: 'admin-not-found-catch',
        component: AdminErrorView,
        meta: { title: '404', breadcrumb: ['首页', '404'], code: '404' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/admin/404',
  },
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
})

function safeAdminRedirect(value) {
  const target = String(value || '')
  return target.startsWith('/admin/') && !target.startsWith('/admin/login')
    ? target
    : '/admin/workbench'
}

router.beforeEach(async (to) => {
  const authStore = useAdminAuthStore(pinia)

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return safeAdminRedirect(to.query.redirect)
  }

  if (!to.matched.some((record) => record.meta.requiresAuth)) {
    return true
  }

  if (!authStore.isAuthenticated) {
    return { name: 'admin-login', query: { redirect: to.fullPath } }
  }

  try {
    if (!authStore.profile || !authStore.menusLoaded) {
      await authStore.restoreSession()
    }
  } catch {
    return { name: 'admin-login', query: { redirect: to.fullPath } }
  }

  const permissionCode = to.meta.permissionCode
  to.meta.accessDenied = Boolean(
    permissionCode && !authStore.hasPermission(permissionCode),
  )
  return true
})

export default router
