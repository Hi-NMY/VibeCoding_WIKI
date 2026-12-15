<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import {
  BarChart3,
  Bell,
  BookOpenText,
  Boxes,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Home,
  LogOut,
  Menu,
  PackageSearch,
  PawPrint,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Tags,
  Users,
  Warehouse,
} from '@lucide/vue'
import AdminErrorView from '@/views/admin/system/AdminErrorView.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { useAdminAuthStore } from '@/store/modules/auth'
import { getProducts } from '@/api/catalog/products'
import { getAdminOrders } from '@/api/trade/orders'
import { getAdminUsers } from '@/api/identity/users'
import { getAdminWorkbench } from '@/api/analytics/business'

const route = useRoute()
const router = useRouter()
const authStore = useAdminAuthStore()
const collapsed = ref(window.innerWidth < 720)
const searchKeyword = ref('')
const searchLoading = ref(false)
const searchOpen = ref(false)
const notificationOpen = ref(false)
const searchResults = ref({ products: [], orders: [], users: [] })
const workbench = ref(null)
let searchTimer

const pageTitle = computed(() => route.meta.title || '管理后台')
const breadcrumbs = computed(() => route.meta.breadcrumb || ['首页', pageTitle.value])
const activeMenu = computed(() => route.path)
const adminName = computed(() => authStore.profile?.nickname || '管理员')
const adminInitial = computed(() => adminName.value.slice(0, 1))
const currentDate = computed(() =>
  new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date()),
)

const notificationCount = computed(() => {
  const data = workbench.value || {}
  return (
    Number(data.pendingShipmentOrders || 0) +
    Number(data.pickupPreparingOrders || 0) +
    Number(data.pendingAfterSales || 0) +
    Number(data.lowStockSkus || 0)
  )
})

const notificationItems = computed(() => {
  const data = workbench.value || {}
  return [
    { label: '待发货订单', value: data.pendingShipmentOrders || 0, to: '/admin/orders' },
    { label: '备货中自提', value: data.pickupPreparingOrders || 0, to: '/admin/orders' },
    { label: '待审核售后', value: data.pendingAfterSales || 0, to: '/admin/aftersales' },
    { label: '低库存 SKU', value: data.lowStockSkus || 0, to: '/admin/inventory-records' },
  ]
})

watch(searchKeyword, (keyword) => {
  window.clearTimeout(searchTimer)
  const text = keyword.trim()
  if (text.length < 2) {
    searchResults.value = { products: [], orders: [], users: [] }
    searchOpen.value = false
    return
  }
  searchTimer = window.setTimeout(() => runSearch(text), 260)
})

async function runSearch(keyword) {
  searchLoading.value = true
  searchOpen.value = true
  try {
    const [products, orders, users] = await Promise.all([
      getProducts({ keyword }),
      getAdminOrders({ keyword }),
      getAdminUsers({ keyword }),
    ])
    searchResults.value = {
      products: (products || []).slice(0, 4),
      orders: (orders || []).slice(0, 4),
      users: (users || []).slice(0, 4),
    }
  } catch {
    searchResults.value = { products: [], orders: [], users: [] }
  } finally {
    searchLoading.value = false
  }
}

function openSearchResult(type, item) {
  searchOpen.value = false
  if (type === 'product') {
    router.push(`/admin/products/${item.id}/edit`)
  } else if (type === 'order') {
    router.push(`/admin/orders/${item.id}`)
  } else {
    router.push({ path: '/admin/users', query: { keyword: item.username } })
  }
  searchKeyword.value = ''
}

async function loadNotifications() {
  try {
    workbench.value = await getAdminWorkbench()
  } catch {
    workbench.value = null
  }
}

onMounted(loadNotifications)
onBeforeUnmount(() => window.clearTimeout(searchTimer))

const menuIconMap = {
  'admin:workbench:view': Home,
  'admin:analytics:view': BarChart3,
  'admin:product:manage': PackageSearch,
  'admin:category:view': Tags,
  'admin:tag:view': Tags,
  'admin:product:view': Boxes,
  'admin:inventory:view': Warehouse,
  'admin:trade:manage': ShoppingBag,
  'admin:order:view': ClipboardList,
  'admin:aftersale:view': RotateCcw,
  'admin:user:view': Users,
  'admin:store:view': Settings,
  'admin:article:view': BookOpenText,
}

function normalizeMenu(menu) {
  const children = (menu.children || []).map(normalizeMenu).filter(Boolean)
  if (!menu.routePath && !children.length) return null
  return {
    key: menu.menuNo,
    path: menu.routePath,
    label: menu.menuName,
    icon: menuIconMap[menu.permissionCode] || (children.length ? PackageSearch : CircleHelp),
    children: children.length ? children : null,
  }
}

const navigation = computed(() =>
  authStore.menus.map(normalizeMenu).filter(Boolean),
)

async function logout() {
  await authStore.logout()
  await router.replace('/admin/login')
}
</script>

<template>
  <div class="admin-shell" :class="{ 'is-collapsed': collapsed }">
    <header class="admin-header">
      <RouterLink class="brand" to="/admin/workbench" aria-label="毛球研究所管理后台">
        <span class="brand-mark">
          <PawPrint :size="24" stroke-width="2.4" aria-hidden="true" />
        </span>
        <span v-if="!collapsed" class="brand-copy">
          <strong>毛球研究所</strong>
          <small>管理后台</small>
        </span>
      </RouterLink>

      <div class="header-main">
        <button
          class="header-icon-button collapse-button"
          type="button"
          :aria-label="collapsed ? '展开菜单' : '收起菜单'"
          @click="collapsed = !collapsed"
        >
          <Menu :size="19" aria-hidden="true" />
        </button>

        <div class="top-search" @focusin="searchOpen = Boolean(searchKeyword.trim())">
          <el-input v-model="searchKeyword" clearable placeholder="搜索商品、订单或用户">
            <template #prefix>
              <Search :size="17" aria-hidden="true" />
            </template>
          </el-input>
          <div v-if="searchOpen" class="global-search-results">
            <div v-if="searchLoading" class="search-state">正在搜索…</div>
            <template v-else>
              <section v-if="searchResults.products.length">
                <strong>商品</strong>
                <button
                  v-for="item in searchResults.products"
                  :key="`product-${item.id}`"
                  type="button"
                  @click="openSearchResult('product', item)"
                >
                  <span>{{ item.productName }}</span>
                  <small>{{ item.categoryName }}</small>
                </button>
              </section>
              <section v-if="searchResults.orders.length">
                <strong>订单</strong>
                <button
                  v-for="item in searchResults.orders"
                  :key="`order-${item.id}`"
                  type="button"
                  @click="openSearchResult('order', item)"
                >
                  <span>{{ item.orderNo }}</span>
                  <small>{{ item.statusLabel || `状态 ${item.status}` }}</small>
                </button>
              </section>
              <section v-if="searchResults.users.length">
                <strong>用户</strong>
                <button
                  v-for="item in searchResults.users"
                  :key="`user-${item.id}`"
                  type="button"
                  @click="openSearchResult('user', item)"
                >
                  <span>{{ item.nickname }}</span>
                  <small>{{ item.username }}</small>
                </button>
              </section>
              <div
                v-if="
                  !searchResults.products.length &&
                  !searchResults.orders.length &&
                  !searchResults.users.length
                "
                class="search-state"
              >
                没有匹配结果
              </div>
            </template>
          </div>
        </div>

        <div class="header-actions">
          <el-badge :value="notificationCount" :max="99" :hidden="!notificationCount" class="notification-badge">
            <button
              class="header-icon-button"
              type="button"
              aria-label="通知"
              :aria-expanded="notificationOpen"
              @click="notificationOpen = !notificationOpen"
            >
              <Bell :size="19" aria-hidden="true" />
            </button>
          </el-badge>
          <div v-if="notificationOpen" class="notification-popover">
            <header>
              <strong>待办通知</strong>
              <span>{{ notificationCount }} 项</span>
            </header>
            <RouterLink
              v-for="item in notificationItems"
              :key="item.label"
              :to="item.to"
              @click="notificationOpen = false"
            >
              <span>{{ item.label }}</span>
              <b>{{ item.value }}</b>
            </RouterLink>
          </div>

          <el-dropdown trigger="click">
            <button class="account-trigger" type="button">
              <span class="account-avatar">{{ adminInitial }}</span>
              <span class="account-copy">
                <strong>{{ adminName }}</strong>
                <small>{{ authStore.profile?.identityNo || '运营账号' }}</small>
              </span>
              <ChevronDown :size="15" aria-hidden="true" />
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="logout">
                  <LogOut :size="15" aria-hidden="true" />
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </header>

    <div class="admin-body">
      <aside class="sidebar">
        <el-scrollbar class="sidebar-scroll">
          <el-menu
            :default-active="activeMenu"
            :collapse="collapsed"
            :collapse-transition="false"
            router
            class="side-menu"
          >
            <template v-for="item in navigation" :key="item.path || item.key">
              <el-sub-menu v-if="item.children?.length" :index="item.key">
                <template #title>
                  <el-icon><component :is="item.icon" /></el-icon>
                  <span>{{ item.label }}</span>
                </template>
                <el-menu-item
                  v-for="child in item.children"
                  :key="child.path"
                  :index="child.path"
                >
                  <el-icon><component :is="child.icon" /></el-icon>
                  <template #title>{{ child.label }}</template>
                </el-menu-item>
              </el-sub-menu>
              <el-menu-item v-else :index="item.path">
                <el-icon><component :is="item.icon" /></el-icon>
                <template #title>{{ item.label }}</template>
              </el-menu-item>
            </template>
            <div v-if="!navigation.length && !collapsed" class="menu-empty">
              暂无可访问菜单
            </div>
          </el-menu>
        </el-scrollbar>

        <AppFooter class="sidebar-app-footer" />
      </aside>

      <main class="workspace">
        <div class="workspace-topbar">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item v-for="crumb in breadcrumbs" :key="crumb">
              {{ crumb }}
            </el-breadcrumb-item>
          </el-breadcrumb>
          <span class="workspace-date">{{ currentDate }}</span>
        </div>

        <section class="workspace-stage">
          <AdminErrorView v-if="route.meta.accessDenied" code="403" />
          <RouterView v-else />
        </section>
      </main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.admin-shell {
  --sidebar-width: 236px;
  --header-height: 68px;
  background: var(--admin-page-bg);
  color: var(--admin-text-primary);
  min-height: 100vh;
}

.admin-shell.is-collapsed {
  --sidebar-width: 78px;
}

.admin-header {
  background: #ffffff;
  border-bottom: 1px solid var(--admin-border-base);
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  height: var(--header-height);
  left: 0;
  position: sticky;
  right: 0;
  top: 0;
  transition: grid-template-columns 180ms ease;
  z-index: 20;
}

.brand {
  align-items: center;
  border-right: 1px solid var(--admin-border-base);
  color: var(--admin-text-primary);
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 0 22px;
  text-decoration: none;
}

.brand-mark {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 12px;
  color: #ffffff;
  display: flex;
  flex: 0 0 40px;
  height: 40px;
  justify-content: center;
  transform: rotate(-3deg);
  width: 40px;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-copy strong {
  font-size: 18px;
  line-height: 1.15;
  white-space: nowrap;
}

.brand-copy small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.header-main {
  align-items: center;
  display: flex;
  gap: 18px;
  min-width: 0;
  padding: 0 24px;
}

.collapse-button {
  flex-shrink: 0;
}

.header-icon-button,
.account-trigger {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--admin-text-regular);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
}

.header-icon-button {
  border-radius: 9px;
  height: 38px;
  justify-content: center;
  transition:
    background 150ms ease,
    color 150ms ease;
  width: 38px;
}

.header-icon-button:hover {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

.top-search {
  max-width: 390px;
  min-width: 220px;
  position: relative;
  width: 34%;
}

.top-search :deep(.el-input__wrapper) {
  background: var(--admin-page-bg);
  box-shadow: none;
}

.top-search :deep(.el-input__prefix) {
  color: var(--admin-text-secondary);
}

.global-search-results {
  background: #ffffff;
  border: 1px solid var(--admin-border-base);
  border-radius: 10px;
  box-shadow: 0 16px 40px rgba(38, 50, 56, 0.14);
  left: 0;
  max-height: 520px;
  overflow-y: auto;
  padding: 8px;
  position: absolute;
  right: 0;
  top: 46px;
  z-index: 30;
}

.global-search-results section {
  display: grid;
  gap: 2px;
  padding: 6px 0;
}

.global-search-results section + section {
  border-top: 1px solid var(--admin-border-lighter);
}

.global-search-results section > strong {
  color: var(--admin-text-secondary);
  font-size: 11px;
  padding: 5px 8px;
}

.global-search-results button {
  background: transparent;
  border: 0;
  border-radius: 7px;
  color: var(--admin-text-primary);
  cursor: pointer;
  display: flex;
  font: inherit;
  justify-content: space-between;
  padding: 9px 8px;
  text-align: left;
}

.global-search-results button:hover {
  background: var(--el-color-primary-light-9);
}

.global-search-results button small,
.search-state {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.search-state {
  padding: 16px 10px;
  text-align: center;
}

.header-actions {
  align-items: center;
  display: flex;
  gap: 8px;
  margin-left: auto;
  position: relative;
}

.notification-badge :deep(.el-badge__content) {
  border: 2px solid #ffffff;
}

.notification-popover {
  background: #ffffff;
  border: 1px solid var(--admin-border-base);
  border-radius: 10px;
  box-shadow: 0 16px 40px rgba(38, 50, 56, 0.16);
  min-width: 260px;
  padding: 10px;
  position: absolute;
  right: 0;
  top: 48px;
  z-index: 30;
}

.notification-popover header,
.notification-popover a {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.notification-popover header {
  border-bottom: 1px solid var(--admin-border-lighter);
  margin-bottom: 4px;
  padding: 5px 7px 10px;
}

.notification-popover header span {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.notification-popover a {
  border-radius: 7px;
  color: var(--admin-text-regular);
  font-size: 12px;
  padding: 9px 7px;
  text-decoration: none;
}

.notification-popover a:hover {
  background: var(--el-color-primary-light-9);
}

.notification-popover a b {
  color: var(--el-color-danger);
}

.account-trigger {
  border-left: 1px solid var(--admin-border-base);
  gap: 10px;
  margin-left: 8px;
  padding: 0 0 0 16px;
}

.account-avatar {
  align-items: center;
  background: var(--el-color-primary-light-8);
  border-radius: 50%;
  color: var(--el-color-primary-dark-2);
  display: flex;
  font-size: 13px;
  font-weight: 700;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.account-copy {
  display: flex;
  flex-direction: column;
  text-align: left;
}

.account-copy strong {
  font-size: 13px;
}

.account-copy small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 1px;
}

.admin-body {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: calc(100vh - var(--header-height));
  transition: grid-template-columns 180ms ease;
}

.sidebar {
  background: var(--admin-sidebar-bg);
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - var(--header-height));
  position: sticky;
  top: var(--header-height);
  height: calc(100vh - var(--header-height));
}

.sidebar-scroll {
  flex: 1;
}

.side-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: #c9d1d6;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.06);
  --el-menu-active-color: #263238;
  border-right: 0;
  padding: 14px 10px;
  width: 100%;
}

.side-menu:not(.el-menu--collapse) {
  width: var(--sidebar-width);
}

.side-menu :deep(.el-menu-item),
.side-menu :deep(.el-sub-menu__title) {
  border-radius: 8px;
  height: 46px;
  line-height: 46px;
  margin: 3px 0;
}

.side-menu :deep(.el-menu-item.is-active) {
  background: var(--el-color-primary);
  color: #263238;
}

.side-menu :deep(.el-sub-menu .el-menu-item) {
  min-width: 0;
  padding-left: 46px !important;
}

.side-menu :deep(.el-sub-menu__icon-arrow) {
  right: 14px;
}

.menu-empty {
  color: #7e8d93;
  font-size: 12px;
  line-height: 1.6;
  padding: 24px 16px;
  text-align: center;
}

.sidebar-app-footer {
  flex: none;
  margin-top: auto;
  overflow: hidden;
}

.is-collapsed :deep(.sidebar-app-footer.site-footer) {
  font-size: 0;
  line-height: 1;
  padding: 14px 8px;
}

.is-collapsed .sidebar-app-footer :deep(.site-footer__name),
.is-collapsed .sidebar-app-footer :deep(.site-footer__account) {
  display: none;
}

.is-collapsed .sidebar-app-footer :deep(.site-footer__id) {
  gap: 0;
}

.workspace {
  min-width: 0;
  padding: 20px 24px 32px;
}

.workspace-topbar {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 18px;
  min-height: 24px;
}

.workspace-date {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.workspace-stage {
  min-width: 0;
}

@media (max-width: 1200px) {
  .account-copy,
  .account-trigger > svg {
    display: none;
  }

  .top-search {
    width: 28%;
  }
}

@media (max-width: 720px) {
  .admin-shell {
    --sidebar-width: 64px;
    --header-height: 60px;
  }

  .brand {
    justify-content: center;
    padding: 0;
  }

  .brand-mark {
    flex-basis: 36px;
    height: 36px;
    width: 36px;
  }

  .header-main {
    gap: 6px;
    padding: 0 8px;
  }

  .top-search {
    display: none;
  }

  .header-actions {
    gap: 4px;
    margin-left: auto;
  }

  .sidebar-app-footer {
    display: none;
  }

  .workspace {
    padding: 12px 10px 24px;
  }

  .workspace-topbar {
    display: none;
  }

  .side-menu {
    padding-inline: 6px;
  }
}
</style>
