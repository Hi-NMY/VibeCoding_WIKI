<template>
  <el-container class="admin-shell">
    <el-aside :width="collapsed ? '72px' : '232px'" class="admin-aside">
      <router-link class="admin-brand" to="/workbench">
        <span>正</span>
        <div v-if="!collapsed">
          <strong>正式</strong>
          <small>运营管理</small>
        </div>
      </router-link>
      <el-scrollbar class="admin-menu-scroll">
        <nav class="admin-nav">
          <div class="admin-nav-group">
            <span v-if="!collapsed">概览</span>
            <router-link
              v-if="authStore.isPageAllowed('/workbench')"
              to="/workbench"
              :class="{ active: route.path === '/workbench' }"
            >
              <LayoutDashboard :size="18" /><span v-if="!collapsed">工作台</span>
            </router-link>
            <router-link
              v-if="authStore.isPageAllowed('/dashboard')"
              to="/dashboard"
              :class="{ active: route.path === '/dashboard' }"
            >
              <ChartNoAxesCombined :size="18" /><span v-if="!collapsed">数据监控</span>
            </router-link>
          </div>
          <div v-for="group in menuGroups" :key="group.name" class="admin-nav-group">
            <span v-if="!collapsed">{{ group.name }}</span>
            <router-link
              v-for="item in group.items"
              :key="item.route"
              :to="item.route"
              :class="{ active: isActive(item.route) }"
            >
              <component :is="item.icon" :size="18" />
              <span v-if="!collapsed">{{ item.label }}</span>
            </router-link>
          </div>
        </nav>
      </el-scrollbar>
      <AdminFooter v-if="!collapsed" />
    </el-aside>

    <el-container class="admin-main-shell">
      <el-header class="admin-header">
        <div class="admin-header-left">
          <el-button text class="collapse-button" @click="collapsed = !collapsed">
            <PanelLeftClose v-if="!collapsed" :size="19" />
            <PanelLeftOpen v-else :size="19" />
          </el-button>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/workbench' }">运营管理</el-breadcrumb-item>
            <el-breadcrumb-item v-if="breadcrumb">{{ breadcrumb }}</el-breadcrumb-item>
            <el-breadcrumb-item>{{ title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="admin-header-tools">
          <div ref="notificationAnchor" class="notification-anchor">
            <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="header-badge">
              <el-button
                ref="notificationButton"
                text
                circle
                aria-label="打开通知"
                aria-controls="admin-notification-panel"
                :aria-expanded="notificationVisible"
                @click="toggleNotifications"
              >
                <Bell :size="18" />
              </el-button>
            </el-badge>
            <Transition name="notification-pop">
              <section
                v-if="notificationVisible"
                id="admin-notification-panel"
                ref="notificationPanel"
                class="notification-panel"
                role="dialog"
                aria-label="通知中心"
                tabindex="-1"
              >
                <header>
                  <div>
                    <strong>通知</strong>
                    <span>{{ unreadCount }} 条未读</span>
                  </div>
                  <el-button link type="primary" :disabled="unreadCount === 0" @click="markAllRead">
                    全部已读
                  </el-button>
                </header>
                <article v-for="item in notifications" :key="item.id">
                  <i :class="{ unread: item.unread }"></i>
                  <div>
                    <strong>{{ item.title }}</strong>
                    <p>{{ item.content }}</p>
                    <time>{{ item.time }}</time>
                  </div>
                </article>
              </section>
            </Transition>
          </div>
          <el-dropdown @command="handleAccountCommand">
            <button class="admin-account" type="button">
              <span>{{ accountInitial }}</span>
              <div v-if="!collapsed">
                <strong>{{ accountName }}</strong><small>{{ authStore.roles[0] }}</small>
              </div>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人设置</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="admin-content">
        <div v-if="$slots.actions" class="admin-page-heading">
          <div class="admin-page-actions"><slot name="actions" /></div>
        </div>
        <slot />
      </el-main>
    </el-container>
  </el-container>

  <el-dialog v-model="profileVisible" title="个人设置" width="520px">
    <el-form label-position="top">
      <el-form-item label="登录用户名">
        <el-input :model-value="authStore.username || '—'" disabled />
      </el-form-item>
      <el-form-item label="显示名称">
        <el-input :model-value="authStore.displayName || accountName" disabled />
      </el-form-item>
      <el-form-item label="所属角色">
        <el-input :model-value="authStore.roles.join('、') || '—'" disabled />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="profileVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  Images,
  LayoutDashboard,
  MessageSquareText,
  PackageSearch,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Tags,
  TicketPercent,
  Truck,
  UsersRound,
} from '@lucide/vue'
import { logoutAdminSession } from '@/api/auth/session'
import { getWorkbench } from '@/api/analytics/workbench'
import { useAdminAuthStore } from '@/store/modules/auth'
import AdminFooter from '@/components/admin/AdminFooter.vue'

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  breadcrumb: { type: String, default: '' },
})

const route = useRoute()
const router = useRouter()
const authStore = useAdminAuthStore()
const collapsed = ref(false)
const notificationVisible = ref(false)
const notificationAnchor = ref(null)
const notificationButton = ref(null)
const notificationPanel = ref(null)
const unreadCount = ref(0)
const profileVisible = ref(false)
const accountName = computed(() => authStore.displayName || authStore.username || '管理员')
const accountInitial = computed(() => accountName.value.slice(0, 1))

const notifications = ref([])

const menuGroups = computed(() =>
  [
    {
      name: '系统管理',
      items: [
        { label: '管理员账号', route: '/admin-users', icon: ShieldCheck },
        { label: '角色与权限', route: '/roles', icon: UsersRound },
      ],
    },
    {
      name: '商品与库存',
      items: [
        { label: '商品管理', route: '/products', icon: PackageSearch },
        { label: '库存管理', route: '/inventory', icon: Boxes },
        { label: '业务字典', route: '/dictionaries', icon: Tags },
      ],
    },
    {
      name: '交易与售后',
      items: [
        { label: '订单管理', route: '/orders', icon: ClipboardList },
        { label: '售后管理', route: '/after-sales', icon: Truck },
      ],
    },
    {
      name: '用户与营销',
      items: [
        { label: '顾客管理', route: '/customers', icon: UsersRound },
        { label: '优惠券管理', route: '/coupons', icon: TicketPercent },
        { label: '评价管理', route: '/reviews', icon: MessageSquareText },
      ],
    },
    {
      name: '内容管理',
      items: [
        { label: '首页内容', route: '/content/home', icon: FileText },
        { label: '场景专题', route: '/content/scenes', icon: Images },
        { label: '成套搭配', route: '/content/outfits', icon: Images },
        { label: '公告管理', route: '/content/announcements', icon: FileText },
      ],
    },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => authStore.isPageAllowed(item.route)),
    }))
    .filter((group) => group.items.length > 0),
)

const activePath = computed(() => route.path)

function isActive(path) {
  return activePath.value === path || activePath.value.startsWith(`${path}/`)
}

async function handleAccountCommand(command) {
  if (command === 'profile') {
    profileVisible.value = true
    return
  }
  if (command === 'logout') {
    await logoutAdminSession().catch(() => undefined)
    authStore.clearSession()
    ElMessage.success('已退出登录')
    await router.push('/login')
  }
}

function markAllRead() {
  notifications.value.forEach((item) => {
    item.unread = false
  })
  unreadCount.value = 0
  ElMessage.success('通知已全部标记为已读')
}

async function loadNotifications() {
  try {
    const data = await getWorkbench()
    const items = []
    if (data.pendingShipmentCount > 0) {
      items.push({
        id: 'pending-shipment',
        title: `有 ${data.pendingShipmentCount} 个订单待发货`,
        content: '可进入订单管理查看并安排发货。',
        time: '当前',
        unread: true,
      })
    }
    if (data.pendingAfterSaleCount > 0) {
      items.push({
        id: 'pending-after-sale',
        title: `有 ${data.pendingAfterSaleCount} 条售后待处理`,
        content: '包含待审核、待收货、待退款和待补发。',
        time: '当前',
        unread: true,
      })
    }
    if (data.lowStockCount > 0) {
      items.push({
        id: 'low-stock',
        title: `${data.lowStockCount} 个 SKU 低于库存阈值`,
        content: '请结合低库存列表安排补货或盘点。',
        time: '当前',
        unread: true,
      })
    }
    if (data.activeAnnouncementCount > 0) {
      items.push({
        id: 'active-announcement',
        title: `${data.activeAnnouncementCount} 条公告正在展示`,
        content: '公告内容与已读统计可在公告管理中查看。',
        time: '当前',
        unread: true,
      })
    }
    notifications.value = items
    unreadCount.value = items.length
  } catch {
    notifications.value = []
    unreadCount.value = 0
  }
}

function closeNotifications(restoreFocus = false) {
  if (!notificationVisible.value) {
    return
  }
  notificationVisible.value = false
  if (restoreFocus) {
    nextTick(() => notificationButton.value?.$el?.focus())
  }
}

async function toggleNotifications() {
  if (notificationVisible.value) {
    closeNotifications()
    return
  }
  notificationVisible.value = true
  await loadNotifications()
  if (notificationVisible.value) {
    await nextTick()
    notificationPanel.value?.focus()
  }
}

function handleNotificationPointerDown(event) {
  if (notificationVisible.value && !notificationAnchor.value?.contains(event.target)) {
    closeNotifications()
  }
}

function handleNotificationKeydown(event) {
  if (event.key === 'Escape' && notificationVisible.value) {
    event.preventDefault()
    closeNotifications(true)
  }
}

onMounted(() => {
  loadNotifications()
  document.addEventListener('pointerdown', handleNotificationPointerDown)
  window.addEventListener('keydown', handleNotificationKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleNotificationPointerDown)
  window.removeEventListener('keydown', handleNotificationKeydown)
})
</script>

<style scoped>
.admin-shell {
  height: 100vh;
  min-height: 0;
  overflow: hidden;
  background: var(--admin-page-bg);
}

.admin-aside {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-height: 0;
  overflow: hidden;
  color: #d7dce4;
  background: var(--admin-sidebar-bg);
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 64px;
  padding: 0 16px;
  color: #fff;
  text-decoration: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

.admin-brand > span {
  display: grid;
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  color: var(--admin-sidebar-bg);
  background: #fff;
  border-radius: 8px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 20px;
  font-weight: 700;
  place-items: center;
}

.admin-brand strong,
.admin-brand small {
  display: block;
  white-space: nowrap;
}

.admin-brand strong {
  font-size: 16px;
}

.admin-brand small {
  margin-top: 2px;
  color: #9ca3af;
  font-size: 12px;
}

.admin-menu-scroll {
  flex: 1;
}

.admin-nav {
  padding: 12px 8px 24px;
}

.admin-nav-group {
  display: grid;
  gap: 3px;
  margin-top: 12px;
}

.admin-nav-group > span {
  padding: 7px 10px;
  color: #a5afbd;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.admin-nav-group a {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 42px;
  padding: 0 12px;
  overflow: hidden;
  color: #c4cad4;
  border-radius: 6px;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color 150ms ease,
    background-color 150ms ease;
}

.admin-nav-group a:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.07);
}

.admin-nav-group a.active {
  color: #fff;
  background: var(--admin-sidebar-active-bg);
}

.admin-main-shell {
  height: 100vh;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  flex: 0 0 64px;
  padding: 0 20px;
  background: #fff;
  border-bottom: 1px solid var(--admin-border-base);
}

.admin-header-left,
.admin-header-tools {
  display: flex;
  align-items: center;
  gap: 12px;
}

.collapse-button {
  font-size: 18px;
}

.global-search {
  width: 300px;
}

.header-badge {
  margin-right: 4px;
}

.notification-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.notification-panel {
  position: absolute;
  z-index: 30;
  top: calc(100% + 16px);
  right: -10px;
  display: grid;
  gap: 8px;
  width: 380px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 96px);
  overflow-y: auto;
  padding: 18px;
  background: #fff;
  border: 1px solid var(--admin-border-base);
  border-radius: 8px;
  box-shadow: 0 18px 48px rgba(31, 41, 55, 0.14);
}

.notification-pop-enter-active,
.notification-pop-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.notification-pop-leave-active {
  transition-duration: 150ms;
}

.notification-pop-enter-from,
.notification-pop-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.notification-panel header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--admin-border-base);
}

.notification-panel header > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.notification-panel header strong {
  color: var(--admin-text-primary);
  font-size: 15px;
}

.notification-panel header span {
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.notification-panel article {
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr);
  gap: 10px;
  padding: 12px 8px;
  border-bottom: 1px solid var(--admin-border-lighter);
}

.notification-panel article:last-child {
  border-bottom: 0;
}

.notification-panel article > i {
  width: 7px;
  height: 7px;
  margin-top: 6px;
  background: transparent;
  border-radius: 50%;
}

.notification-panel article > i.unread {
  background: var(--el-color-primary);
}

.notification-panel article strong {
  color: var(--admin-text-primary);
  font-size: 13px;
}

.notification-panel article p {
  margin: 5px 0 0;
  color: var(--admin-text-secondary);
  font-size: 12px;
  line-height: 1.55;
}

.notification-panel article time {
  display: block;
  margin-top: 6px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.admin-account {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.admin-account:active {
  transform: scale(0.97);
}

.admin-account > span {
  display: grid;
  width: 36px;
  height: 36px;
  color: #fff;
  background: var(--el-color-primary);
  border-radius: 50%;
  place-items: center;
}

.admin-account strong,
.admin-account small {
  display: block;
  text-align: left;
}

.admin-account strong {
  color: var(--admin-text-primary);
  font-size: 13px;
}

.admin-account small {
  margin-top: 2px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.admin-content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 20px;
  background: var(--admin-page-bg);
}

:deep(.el-breadcrumb__separator) {
  color: var(--admin-text-secondary);
}

@media (max-width: 1000px) {
  .global-search {
    display: none;
  }

  .admin-aside {
    width: 72px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .notification-pop-enter-active,
  .notification-pop-leave-active {
    transition: opacity 150ms ease;
  }

  .notification-pop-enter-from,
  .notification-pop-leave-to {
    transform: none;
  }

  .admin-account,
  .admin-account:active {
    transform: none;
    transition: none;
  }
}
</style>
