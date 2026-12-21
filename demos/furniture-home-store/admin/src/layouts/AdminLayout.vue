<template>
  <div class="admin-shell" :class="{ 'is-collapsed': isCollapsed }">
    <header class="topbar">
      <div class="brand-panel">
        <router-link class="brand" to="/admin" aria-label="返回管理控制台">
          <span class="brand-mark" aria-hidden="true">
            <Armchair :size="21" :stroke-width="1.8" />
          </span>
          <span class="brand-copy">
            <strong>栖居</strong>
            <small>家具运营</small>
          </span>
        </router-link>
      </div>

      <div class="topbar-main">
        <div class="topbar-heading">
          <button
            class="icon-button mobile-menu-button"
            type="button"
            aria-label="打开导航菜单"
            @click="mobileMenuVisible = true"
          >
            <Menu :size="20" />
          </button>
          <div>
            <p class="eyebrow">FURNITURE OPERATIONS</p>
            <p class="topbar-title">商城管理端</p>
          </div>
        </div>

        <div class="topbar-actions">
          <el-popover trigger="click" placement="bottom-end" :width="340" popper-class="admin-notification-popover">
            <template #reference>
              <el-badge :value="unreadCount" :hidden="!unreadCount" :max="99">
                <button class="icon-button" type="button" aria-label="消息通知">
                  <Bell :size="19" />
                </button>
              </el-badge>
            </template>

            <section class="notification-panel" aria-label="消息通知">
              <header class="notification-panel__header">
                <strong>消息通知</strong>
                <button type="button" :disabled="notificationsLoading" @click="loadNotifications">
                  {{ notificationsLoading ? '刷新中…' : '刷新提醒' }}
                </button>
              </header>
              <p v-if="notificationsError" class="notification-empty" role="alert">
                {{ notificationsError }}
              </p>
              <div v-else-if="notifications.length" class="notification-list">
                <button
                  v-for="item in notifications"
                  :key="item.id"
                  class="notification-item"
                  type="button"
                  @click="openNotification(item)"
                >
                  <span class="notification-dot" :class="item.tone" aria-hidden="true"></span>
                  <span class="notification-copy">
                    <strong>{{ item.title }}</strong>
                    <small>{{ item.description }}</small>
                    <time>{{ item.time }}</time>
                  </span>
                </button>
              </div>
              <p v-else class="notification-empty">
                {{ notificationsLoading ? '正在加载提醒…' : '当前没有待处理提醒' }}
              </p>
            </section>
          </el-popover>
          <span class="topbar-divider" aria-hidden="true"></span>
          <div class="admin-identity">
            <span class="admin-avatar" aria-hidden="true">{{ adminInitial }}</span>
            <span class="admin-copy">
              <strong>{{ adminName }}</strong>
              <small>{{ auth.admin?.username || '商城管理员' }}</small>
            </span>
          </div>
          <el-tooltip content="退出登录" placement="bottom">
            <button class="logout-button" type="button" aria-label="退出登录" @click="logout">
              <LogOut :size="17" />
              <span>退出</span>
            </button>
          </el-tooltip>
        </div>
      </div>
    </header>

    <div class="shell-body">
      <aside class="sidebar" aria-label="管理端主导航">
        <div class="sidebar-toolbar">
          <button
            class="sidebar-collapse-button"
            type="button"
            :aria-label="isCollapsed ? '展开菜单' : '收起菜单'"
            :title="isCollapsed ? '展开菜单' : '收起菜单'"
            @click="isCollapsed = !isCollapsed"
          >
            <PanelLeftOpen v-if="isCollapsed" :size="18" />
            <PanelLeftClose v-else :size="18" />
          </button>
          <span v-if="!isCollapsed">收起菜单</span>
        </div>

        <nav class="menu-scroll">
          <section v-for="group in menuGroups" :key="group.label" class="menu-group">
            <button
              class="menu-group-heading"
              type="button"
              :aria-expanded="isGroupOpen(group.key)"
              @click="toggleGroup(group.key)"
            >
              <span>{{ group.label }}</span>
              <ChevronDown
                :size="15"
                :class="{ 'is-rotated': !isGroupOpen(group.key) }"
              />
            </button>

            <div v-show="isCollapsed || isGroupOpen(group.key)" class="menu-items">
              <el-tooltip
                v-for="item in group.items"
                :key="item.label"
                :content="item.label"
                placement="right"
                :disabled="!isCollapsed"
              >
                <router-link
                  v-if="item.route"
                  class="menu-item"
                  :class="{ 'is-current': isMenuItemActive(item) }"
                  :to="item.route"
                >
                  <component :is="item.icon" :size="18" :stroke-width="1.8" />
                  <span>{{ item.label }}</span>
                </router-link>
                <button
                  v-else
                  class="menu-item"
                  type="button"
                  disabled
                >
                  <component :is="item.icon" :size="18" :stroke-width="1.8" />
                  <span>{{ item.label }}</span>
                </button>
              </el-tooltip>
            </div>
          </section>
        </nav>

        <div class="sidebar-footer">
          <AppFooter compact :collapsed="isCollapsed" />
        </div>
      </aside>

      <main class="workspace">
        <div class="workspace-topline">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
              v-for="item in breadcrumbs"
              :key="item"
            >
              {{ item }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="workspace-content">
          <AdminResultView v-if="isPermissionDenied" :status-code="403" />
          <router-view v-else />
        </div>
      </main>
    </div>

    <el-drawer
      v-model="mobileMenuVisible"
      direction="ltr"
      size="286px"
      :with-header="false"
      class="mobile-nav-drawer"
    >
      <div class="mobile-brand">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            <Armchair :size="21" :stroke-width="1.8" />
          </span>
          <span class="brand-copy">
            <strong>栖居</strong>
            <small>家具运营</small>
          </span>
        </div>
        <button
          class="mobile-close-button"
          type="button"
          aria-label="关闭导航菜单"
          @click="mobileMenuVisible = false"
        >
          <X :size="19" />
        </button>
      </div>

      <nav class="mobile-menu" aria-label="移动端管理导航">
        <section v-for="group in menuGroups" :key="group.label" class="mobile-menu-group">
          <p>{{ group.label }}</p>
          <template v-for="item in group.items" :key="item.label">
            <router-link
              v-if="item.route"
              class="mobile-menu-item"
              :class="{ 'is-current': isMenuItemActive(item) }"
              :to="item.route"
              @click="mobileMenuVisible = false"
            >
              <component :is="item.icon" :size="18" />
              <span>{{ item.label }}</span>
            </router-link>
            <button
              v-else
              class="mobile-menu-item"
              type="button"
              disabled
            >
              <component :is="item.icon" :size="18" />
              <span>{{ item.label }}</span>
            </button>
          </template>
        </section>
      </nav>
    </el-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminLogout } from '@/api/auth/session'
import { getAdminDashboard } from '@/api/operations/dashboard'
import { getRefreshToken } from '@/services/auth-session'
import { useAdminAuthStore } from '@/store/modules/auth'
import AdminResultView from '@/views/admin/AdminResultView.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import {
  Armchair,
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  FolderTree,
  Layers3,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  Shapes,
  ShoppingBag,
  Star,
  Store,
  Users,
  X,
} from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const auth = useAdminAuthStore()
const isCollapsed = ref(false)
const mobileMenuVisible = ref(false)
const dashboard = ref(null)
const notificationsLoading = ref(false)
const notificationsError = ref('')

const openGroups = reactive({})
const menuIconMap = {
  '/admin/dashboard': LayoutGrid,
  '/admin/analytics': BarChart3,
  '/admin/scenes': Store,
  '/admin/space-collections': Layers3,
  '/admin/categories': FolderTree,
  '/admin/attributes': Shapes,
  '/admin/products': Package,
  '/admin/inventory': ClipboardCheck,
  '/admin/care-guides': BookOpen,
  '/admin/orders': ShoppingBag,
  '/admin/after-sales': RotateCcw,
  '/admin/reviews': Star,
  '/admin/diagnoses': CircleHelp,
  '/admin/admin-users': Users,
  '/admin/consumers': Users,
  '/admin/settings': Settings,
}
const menuGroups = computed(() =>
  auth.menuGroups.map((group) => ({
    key: group.routePath?.replace('#', '') || String(group.menuId),
    label: group.menuName,
    items: (group.children ?? []).map((item) => ({
      label: item.menuName,
      icon: menuIconMap[item.routePath] || CircleHelp,
      route: item.routePath,
      key: item.routePath.replace('/admin/', ''),
    })),
  })),
)
const breadcrumbs = computed(() => route.meta.breadcrumb || ['栖居家居', '管理控制台'])
const notifications = computed(() => {
  const data = dashboard.value
  if (!data) return []
  const pending = [
    {
      id: 'fulfillment',
      title: '待安排履约',
      description: `${data.pendingFulfillmentCount || 0} 笔已支付订单等待预约`,
      time: '当前待办',
      route: '/admin/orders?status=2',
      tone: 'pending',
      count: Number(data.pendingFulfillmentCount || 0),
    },
    {
      id: 'cancel-review',
      title: '取消申请待审核',
      description: `${data.cancelReviewCount || 0} 笔取消申请等待处理`,
      time: '当前待办',
      route: '/admin/orders?cancelStatus=REVIEWING',
      tone: 'warning',
      count: Number(data.cancelReviewCount || 0),
    },
    {
      id: 'after-sale-review',
      title: '售后申请待审核',
      description: `${data.afterSaleReviewCount || 0} 笔售后申请等待处理`,
      time: '当前待办',
      route: '/admin/after-sales?status=1',
      tone: 'warning',
      count: Number(data.afterSaleReviewCount || 0),
    },
    {
      id: 'refund',
      title: '售后退款待处理',
      description: `${data.pendingRefundCount || 0} 笔退款等待完成`,
      time: '当前待办',
      route: '/admin/after-sales?status=4',
      tone: 'danger',
      count: Number(data.pendingRefundCount || 0),
    },
    {
      id: 'low-stock',
      title: '低库存提醒',
      description: `${data.lowStockCount || 0} 个 SKU 可用库存低于阈值`,
      time: '当前待办',
      route: '/admin/inventory?lowStockOnly=1',
      tone: 'danger',
      count: Number(data.lowStockCount || 0),
    },
  ].filter((item) => item.count > 0)
  const activities = (data.recentActivities || []).map((item) => ({
    id: `after-sale-${item.afterSaleId}-${item.status}-${item.createdAt}`,
    title: item.title,
    description: `${item.productName} · ${item.quantity} 件`,
    time: formatNotificationTime(item.createdAt),
    route: `/admin/after-sales/${item.afterSaleId}`,
    tone: item.tone || 'pending',
    count: 1,
  }))
  return [...pending, ...activities].slice(0, 10)
})
const unreadCount = computed(() =>
  dashboard.value
    ? Number(dashboard.value.pendingFulfillmentCount || 0)
      + Number(dashboard.value.cancelReviewCount || 0)
      + Number(dashboard.value.afterSaleReviewCount || 0)
      + Number(dashboard.value.pendingRefundCount || 0)
      + Number(dashboard.value.lowStockCount || 0)
    : 0,
)
const adminName = computed(() => auth.admin?.nickname || auth.admin?.username || '商城管理员')
const adminInitial = computed(() => adminName.value.charAt(0) || '管')
const isPermissionDenied = computed(() => auth.accessDeniedPath === route.fullPath)

function toggleGroup(key) {
  if (isCollapsed.value) {
    return
  }
  openGroups[key] = !isGroupOpen(key)
}

function isGroupOpen(key) {
  return openGroups[key] !== false
}

function isMenuItemActive(item) {
  return route.path === item.route || route.path.startsWith(`${item.route}/`)
}

function formatNotificationTime(value) {
  const text = value ? String(value).replace('T', ' ') : ''
  return text ? text.slice(11, 16) : '刚刚'
}

async function loadNotifications() {
  notificationsLoading.value = true
  notificationsError.value = ''
  try {
    dashboard.value = await getAdminDashboard()
  } catch (error) {
    dashboard.value = null
    notificationsError.value = error?.message || '经营提醒加载失败'
  } finally {
    notificationsLoading.value = false
  }
}

function openNotification(item) {
  router.push(item.route)
}

onMounted(loadNotifications)

async function logout() {
  try {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await adminLogout(refreshToken)
    }
  } catch {
    // Local session cleanup must still complete when the server session has already expired.
  } finally {
    auth.logoutLocal()
    await router.replace('/admin/login')
  }
}
</script>

<style scoped>
.admin-shell {
  --sidebar-width: 256px;
  height: 100vh;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f4f0ec;
}

.admin-shell.is-collapsed {
  --sidebar-width: 82px;
}

.topbar {
  z-index: 20;
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 74px;
  border-bottom: 1px solid #dfd5cb;
  background: #fbf8f4;
  transition: grid-template-columns 180ms ease;
}

.brand-panel {
  display: flex;
  align-items: center;
  min-width: 0;
  padding: 0 22px;
  overflow: hidden;
  color: #fbf8f4;
  background: #2d2318;
}

.brand,
.mobile-brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.brand-mark {
  display: inline-grid;
  place-items: center;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(251, 248, 244, 0.24);
  border-radius: 9px;
  color: #fbf8f4;
  background: #7a563d;
}

.brand-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
  white-space: nowrap;
}

.brand-copy strong {
  font-size: 17px;
  font-weight: 650;
  letter-spacing: 0.04em;
}

.brand-copy small {
  color: #cdbfb2;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.is-collapsed .brand-panel {
  justify-content: center;
  padding: 0;
}

.is-collapsed .brand-copy {
  display: none;
}

.topbar-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding: 0 28px;
  background: #fbf8f4;
}

.topbar-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.eyebrow {
  margin-bottom: 1px;
  color: #6e6258;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.13em;
}

.topbar-title {
  color: #2d2318;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: 0.02em;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.logout-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 66px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid #dfd5cb;
  border-radius: 7px;
  color: #665a50;
  background: transparent;
  font-size: 12px;
  cursor: pointer;
}

.logout-button:hover {
  color: #9c3936;
  border-color: #d9b9b5;
  background: #fbf3f2;
}

.logout-button:focus-visible {
  outline: 2px solid #7a563d;
  outline-offset: 2px;
}

:global(.admin-notification-popover) {
  padding: 0 !important;
}

.notification-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #e9e1d9;
}

.notification-panel__header strong {
  color: #2d2318;
  font-size: 13px;
}

.notification-panel__header button {
  padding: 0;
  color: #7a563d;
  background: transparent;
  font-size: 11px;
  cursor: pointer;
}

.notification-panel__header button:disabled {
  cursor: default;
  opacity: 0.5;
}

.notification-list {
  display: grid;
  max-height: 330px;
  overflow-y: auto;
}

.notification-item {
  display: flex;
  gap: 10px;
  width: 100%;
  padding: 12px 16px;
  border-bottom: 1px solid #f0e9e2;
  background: #fbf8f4;
  text-align: left;
  cursor: pointer;
}

.notification-item:hover {
  background: #f4f0ec;
}

.notification-dot {
  flex: 0 0 7px;
  width: 7px;
  height: 7px;
  margin-top: 6px;
  border-radius: 50%;
  background: #c7b8aa;
}

.notification-dot.pending {
  background: #846100;
}

.notification-dot.warning {
  background: #9a6b20;
}

.notification-dot.danger {
  background: #9c3936;
}

.notification-dot.success {
  background: #3f6a55;
}

.notification-copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.notification-copy strong {
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
}

.notification-copy small,
.notification-copy time {
  overflow: hidden;
  color: #5f544a;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notification-copy time {
  color: #5f544a;
}

.notification-empty {
  padding: 30px 16px;
  color: #6f6257;
  font-size: 12px;
  text-align: center;
}

.icon-button {
  display: inline-grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  color: #665a50;
  background: transparent;
  cursor: pointer;
  transition:
    color 160ms ease,
    border-color 160ms ease,
    background-color 160ms ease;
}

.icon-button:hover {
  color: #2d2318;
  border-color: #dfd5cb;
  background: #f4f0ec;
}

.icon-button-static,
.icon-button-static:hover {
  color: #665a50;
  border-color: transparent;
  background: transparent;
  cursor: default;
}

.icon-button:focus-visible,
.menu-group-heading:focus-visible,
.menu-item:focus-visible {
  outline: 2px solid #7a563d;
  outline-offset: 2px;
}

.mobile-menu-button {
  display: none;
}

.topbar-divider {
  width: 1px;
  height: 28px;
  background: #e2d9cf;
}

.admin-identity {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.admin-avatar {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: #fbf8f4;
  background: #3f6a55;
  font-size: 13px;
  font-weight: 700;
}

.admin-copy {
  display: grid;
  gap: 1px;
  white-space: nowrap;
}

.admin-copy strong {
  color: #2d2318;
  font-size: 13px;
  font-weight: 650;
}

.admin-copy small {
  color: #6e6258;
  font-size: 11px;
}

.shell-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.sidebar {
  display: flex;
  flex: 0 0 var(--sidebar-width);
  flex-direction: column;
  width: var(--sidebar-width);
  min-width: 0;
  min-height: 0;
  color: #d7cbbf;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.025), transparent 34%),
    #2d2318;
  transition:
    width 180ms ease,
    flex-basis 180ms ease;
}

.menu-scroll {
  flex: 1;
  min-height: 0;
  padding: 18px 12px 24px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(251, 248, 244, 0.2) transparent;
}

.sidebar-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 10px 12px 4px;
  color: #b7aa9e;
  font-size: 11px;
}

.sidebar-collapse-button {
  display: inline-grid;
  place-items: center;
  flex: 0 0 34px;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(251, 248, 244, 0.14);
  border-radius: 7px;
  color: #d7cbbf;
  background: rgba(251, 248, 244, 0.035);
  cursor: pointer;
  transition:
    color 160ms ease,
    border-color 160ms ease,
    background-color 160ms ease;
}

.sidebar-collapse-button:hover {
  color: #fbf8f4;
  border-color: rgba(251, 248, 244, 0.28);
  background: rgba(251, 248, 244, 0.075);
}

.sidebar-collapse-button:focus-visible {
  outline: 2px solid #d9c2ae;
  outline-offset: 2px;
}

.is-collapsed .sidebar-toolbar {
  justify-content: center;
  padding-inline: 10px;
}

.is-collapsed .sidebar-toolbar > span {
  display: none;
}

.menu-group + .menu-group {
  margin-top: 18px;
}

.menu-group-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 9px 10px;
  border-radius: 7px;
  color: #c4b7aa;
  background: transparent;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-align: left;
  cursor: pointer;
  transition:
    color 160ms ease,
    background-color 160ms ease,
    opacity 100ms ease;
}

.menu-group-heading:hover {
  color: #fbf8f4;
  background: rgba(251, 248, 244, 0.05);
}

.menu-group-heading:active {
  opacity: 0.72;
}

.menu-group-heading svg {
  transition: transform 160ms ease;
}

.menu-group-heading svg.is-rotated {
  transform: rotate(-90deg);
}

.menu-items {
  display: grid;
  gap: 3px;
  margin-top: 4px;
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 42px;
  padding: 0 11px;
  border-radius: 8px;
  color: #d7cbbf;
  background: transparent;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition:
    color 160ms ease,
    background-color 160ms ease;
}

.menu-item:disabled {
  opacity: 1;
  cursor: default;
}

.menu-item:not(:disabled):hover {
  color: #fbf8f4;
  background: rgba(251, 248, 244, 0.07);
}

.menu-item.is-current {
  color: #fbf8f4;
  background: #7a563d;
}

.menu-item.is-current::before {
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: -12px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: #d9c2ae;
  content: "";
}

.menu-item > span:nth-child(2) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-collapsed .menu-scroll {
  padding-inline: 10px;
}

.is-collapsed .menu-group-heading {
  justify-content: center;
  height: 18px;
  padding: 0;
  overflow: hidden;
  pointer-events: none;
}

.is-collapsed .menu-group-heading span,
.is-collapsed .menu-group-heading svg {
  display: none;
}

.is-collapsed .menu-group-heading::after {
  width: 24px;
  height: 1px;
  background: #56493e;
  content: "";
}

.is-collapsed .menu-item {
  justify-content: center;
  padding: 0;
}

.is-collapsed .menu-item > span {
  display: none;
}

.is-collapsed .menu-item.is-current::before {
  left: -10px;
}

.sidebar-footer {
  flex: 0 0 auto;
  min-width: 0;
}

.workspace {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: #f4f0ec;
}

.workspace-topline {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-height: 54px;
  padding: 0 28px;
  border-bottom: 1px solid #e5ddd4;
  background: rgba(251, 248, 244, 0.72);
}

.workspace-content {
  flex: 1;
  min-height: 0;
  padding: 30px 32px 36px;
  overflow: auto;
}

.mobile-brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 18px;
  color: #fbf8f4;
  background: #2d2318;
}

.mobile-close-button {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(251, 248, 244, 0.18);
  border-radius: 7px;
  color: #d7cbbf;
  background: transparent;
  cursor: pointer;
}

.mobile-close-button:hover {
  color: #fbf8f4;
  border-color: rgba(251, 248, 244, 0.34);
}

:global(.mobile-nav-drawer .el-drawer__body) {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  background: #fbf8f4;
}

.mobile-menu {
  flex: 1;
  min-height: 0;
  padding: 14px 12px 22px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: #c7b8aa transparent;
  scrollbar-width: thin;
  box-shadow: inset 0 -28px 24px -28px rgba(45, 35, 24, 0.42);
}

.mobile-menu-group + .mobile-menu-group {
  margin-top: 14px;
}

.mobile-menu-group p {
  margin-bottom: 5px;
  padding: 0 9px;
  color: #6f6257;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.07em;
}

.mobile-menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 34px;
  padding: 0 9px;
  border-radius: 8px;
  color: #5d5147;
  background: transparent;
  text-align: left;
}

.mobile-menu-item.is-current {
  color: #fbf8f4;
  background: #7a563d;
}

.mobile-menu-item:disabled {
  color: #a3998e;
}

@media (max-width: 1100px) and (min-width: 901px) {
  .admin-shell:not(.is-collapsed) {
    --sidebar-width: 224px;
  }
}

@media (max-width: 900px) {
  .topbar {
    grid-template-columns: 72px minmax(0, 1fr);
  }

  .brand-panel {
    justify-content: center;
    padding: 0;
  }

  .brand-copy {
    display: none;
  }

  .topbar-main {
    padding: 0 18px;
  }

  .mobile-menu-button {
    display: inline-grid;
  }

  .sidebar,
  .collapse-button,
  .eyebrow {
    display: none;
  }

  .workspace-topline {
    padding: 0 18px;
  }

  .workspace-content {
    padding: 22px 18px 28px;
  }

  .admin-copy {
    display: none;
  }

  .logout-button {
    min-width: 36px;
    width: 36px;
    padding: 0;
  }

  .logout-button span {
    display: none;
  }
}

@media (max-width: 560px) {
  .topbar {
    min-height: 66px;
    grid-template-columns: 62px minmax(0, 1fr);
  }

  .topbar-main {
    padding: 0 12px;
  }

  .topbar-title {
    font-size: 15px;
  }

  .topbar-actions {
    gap: 5px;
  }

  .topbar-divider {
    display: none;
  }

  .workspace-topline {
    min-height: 50px;
    padding: 0 14px;
  }

  .workspace-content {
    padding: 18px 14px 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .topbar,
  .sidebar,
  .menu-group-heading,
  .menu-group-heading svg {
    transition: none;
  }

  :global(.el-overlay.is-drawer .el-drawer) {
    transform: none !important;
    transition: opacity 160ms ease !important;
  }

  :global(.el-loading-spinner .circular) {
    animation: none !important;
  }
}
</style>
