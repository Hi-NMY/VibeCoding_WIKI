import { createRouter, createWebHashHistory } from 'vue-router'
import store from '@/store'
import { useAdminAuthStore } from '@/store/modules/auth'

export const constantRoutes = [
  {
    path: '/',
    redirect: '/admin/dashboard',
  },
  {
    path: '/admin/login',
    name: 'adminLogin',
    component: () => import('@/views/admin/AdminLoginView.vue'),
    meta: {
      title: '管理员登录',
    },
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: {
      requiresAuth: true,
    },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard',
      },
      {
        path: 'dashboard',
        name: 'adminDashboard',
        component: () => import('@/views/admin/DashboardView.vue'),
        meta: {
          title: '工作台',
          menuKey: 'dashboard',
          breadcrumb: ['栖居家居', '总览', '工作台'],
        },
      },
      {
        path: 'analytics',
        name: 'adminAnalytics',
        component: () => import('@/views/admin/AnalyticsView.vue'),
        meta: {
          title: '数据监控',
          menuKey: 'analytics',
          breadcrumb: ['栖居家居', '总览', '数据监控'],
        },
      },
      {
        path: 'scenes',
        name: 'adminScenes',
        component: () => import('@/views/admin/ScenesView.vue'),
        meta: {
          title: '场景管理',
          menuKey: 'scenes',
          breadcrumb: ['栖居家居', '商品与内容', '场景管理'],
        },
      },
      {
        path: 'space-collections',
        name: 'adminSpaceCollections',
        component: () => import('@/views/admin/SpaceCollectionsView.vue'),
        meta: {
          title: '搭配方案管理',
          menuKey: 'space-collections',
          breadcrumb: ['栖居家居', '商品与内容', '搭配方案管理'],
        },
      },
      {
        path: 'categories',
        name: 'adminCategories',
        component: () => import('@/views/admin/CategoriesView.vue'),
        meta: {
          title: '分类管理',
          menuKey: 'categories',
          breadcrumb: ['栖居家居', '商品与内容', '分类管理'],
        },
      },
      {
        path: 'attributes',
        name: 'adminAttributes',
        component: () => import('@/views/admin/AttributesView.vue'),
        meta: {
          title: '风格与材质',
          menuKey: 'attributes',
          breadcrumb: ['栖居家居', '商品与内容', '风格与材质'],
        },
      },
      {
        path: 'products',
        name: 'adminProducts',
        component: () => import('@/views/admin/ProductsView.vue'),
        meta: {
          title: '商品管理',
          menuKey: 'products',
          breadcrumb: ['栖居家居', '商品与内容', '商品管理'],
        },
      },
      {
        path: 'products/:productId/edit',
        name: 'adminProductEdit',
        component: () => import('@/views/admin/ProductEditView.vue'),
        meta: {
          title: '商品编辑',
          menuKey: 'products',
          breadcrumb: ['栖居家居', '商品与内容', '商品管理', '商品编辑'],
        },
      },
      {
        path: 'inventory',
        name: 'adminInventory',
        component: () => import('@/views/admin/InventoryView.vue'),
        meta: {
          title: '库存管理',
          menuKey: 'inventory',
          breadcrumb: ['栖居家居', '商品与内容', '库存管理'],
        },
      },
      {
        path: 'admin-users',
        name: 'adminUsers',
        component: () => import('@/views/admin/AdminUsersView.vue'),
        meta: {
          title: '管理员管理',
          menuKey: 'admin-users',
          breadcrumb: ['栖居家居', '账号与系统', '管理员管理'],
        },
      },
      {
        path: 'consumers',
        name: 'adminConsumers',
        component: () => import('@/views/admin/ConsumersView.vue'),
        meta: {
          title: '消费者用户',
          menuKey: 'consumers',
          breadcrumb: ['栖居家居', '账号与系统', '消费者用户'],
        },
      },
      {
        path: 'orders',
        name: 'adminOrders',
        component: () => import('@/views/admin/OrdersView.vue'),
        meta: {
          title: '订单管理',
          menuKey: 'orders',
          breadcrumb: ['栖居家居', '交易与售后', '订单管理'],
        },
      },
      {
        path: 'orders/:orderId',
        name: 'adminOrderDetail',
        component: () => import('@/views/admin/OrderDetailView.vue'),
        meta: {
          title: '订单详情与履约',
          menuKey: 'orders',
          breadcrumb: ['栖居家居', '交易与售后', '订单管理', '订单详情'],
        },
      },
      {
        path: 'after-sales',
        name: 'adminAfterSales',
        component: () => import('@/views/admin/AfterSalesView.vue'),
        meta: {
          title: '售后管理',
          menuKey: 'after-sales',
          breadcrumb: ['栖居家居', '交易与售后', '售后管理'],
        },
      },
      {
        path: 'after-sales/:afterSaleId',
        name: 'adminAfterSaleDetail',
        component: () => import('@/views/admin/AfterSaleDetailView.vue'),
        meta: {
          title: '售后详情',
          menuKey: 'after-sales',
          breadcrumb: ['栖居家居', '交易与售后', '售后管理', '售后详情'],
        },
      },
      {
        path: 'reviews',
        name: 'adminReviews',
        component: () => import('@/views/admin/ReviewsView.vue'),
        meta: {
          title: '评价管理',
          menuKey: 'reviews',
          breadcrumb: ['栖居家居', '交易与售后', '评价管理'],
        },
      },
      {
        path: 'care-guides',
        name: 'adminCareGuides',
        component: () => import('@/views/admin/CareGuidesView.vue'),
        meta: {
          title: '养护知识管理',
          menuKey: 'care-guides',
          breadcrumb: ['栖居家居', '商品与内容', '养护知识管理'],
        },
      },
      {
        path: 'care-guides/:articleId/edit',
        name: 'adminCareGuideEdit',
        component: () => import('@/views/admin/CareGuideEditView.vue'),
        meta: {
          title: '养护知识编辑',
          menuKey: 'care-guides',
          breadcrumb: ['栖居家居', '商品与内容', '养护知识管理', '文章编辑'],
        },
      },
      {
        path: 'diagnoses',
        name: 'adminDiagnoses',
        component: () => import('@/views/admin/DiagnosesView.vue'),
        meta: {
          title: '售后诊断管理',
          menuKey: 'diagnoses',
          breadcrumb: ['栖居家居', '交易与售后', '售后诊断管理'],
        },
      },
      {
        path: 'settings',
        name: 'adminSettings',
        component: () => import('@/views/admin/SettingsView.vue'),
        meta: {
          title: '系统设置',
          menuKey: 'settings',
          breadcrumb: ['栖居家居', '账号与系统', '系统设置'],
        },
      },
      {
        path: '403',
        name: 'adminForbidden',
        component: () => import('@/views/admin/AdminResultView.vue'),
        meta: {
          title: '无权限',
          statusCode: 403,
          breadcrumb: ['栖居家居', '无权限'],
        },
      },
      {
        path: '404',
        name: 'adminNotFound',
        component: () => import('@/views/admin/AdminResultView.vue'),
        meta: {
          title: '未找到页面',
          statusCode: 404,
          breadcrumb: ['栖居家居', '未找到页面'],
        },
      },
      {
        path: ':pathMatch(.*)*',
        name: 'adminCatchAll',
        redirect: '/admin/404',
      },
    ],
  },
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: constantRoutes,
})

function createLoginLocation(fullPath) {
  return `/admin/login?redirect=${encodeURIComponent(fullPath)}`
}

if (typeof window !== 'undefined') {
  window.addEventListener('admin-auth:expired', () => {
    if (router.currentRoute.value.path === '/admin/login') return
    router.replace(createLoginLocation(router.currentRoute.value.fullPath))
  })
}

router.beforeEach((to) => {
  const auth = useAdminAuthStore(store)

  if (to.path === '/admin/login') {
    return auth.isAuthenticated ? '/admin/dashboard' : true
  }
  if (!to.meta.requiresAuth) return true
  if (!auth.isAuthenticated) {
    return createLoginLocation(to.fullPath)
  }

  if (!auth.canAccess(to.path)) {
    auth.markAccessDenied(to.fullPath)
    return true
  }

  auth.clearAccessDenied()
  return true
})

export default router
