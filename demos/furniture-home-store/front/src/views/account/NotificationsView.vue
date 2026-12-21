<script setup>
import { computed, onMounted, ref } from 'vue'
import { Bell, CheckCheck, ChevronLeft, ChevronRight } from '@lucide/vue'
import { useRouter } from 'vue-router'
import AccountShell from '@/components/account/AccountShell.vue'
import { useCommerceStore } from '@/store/modules/commerce'

const commerce = useCommerceStore()
const router = useRouter()
const activeFilter = ref('ALL')
const pageNum = ref(1)
const markingAll = ref(false)
const openError = ref('')
const pageSize = 20

const filters = [
  { id: 'ALL', label: '全部通知' },
  { id: 'UNREAD', label: '未读' },
  { id: 'ORDER', label: '订单' },
  { id: 'AFTER_SALE', label: '售后' },
]

const totalPages = computed(() =>
  Math.max(1, Math.ceil(Number(commerce.notificationsTotal || 0) / pageSize)),
)

function filterParams() {
  if (activeFilter.value === 'UNREAD') {
    return { status: 1, category: null }
  }
  if (activeFilter.value === 'ORDER') {
    return { status: null, category: 'ORDER' }
  }
  if (activeFilter.value === 'AFTER_SALE') {
    return { status: null, category: 'AFTER_SALE' }
  }
  return { status: null, category: null }
}

async function loadCurrentPage() {
  openError.value = ''
  const { status, category } = filterParams()
  try {
    await commerce.loadNotifications({
      pageNum: pageNum.value,
      status,
      category,
    })
  } catch {
    openError.value = commerce.notificationsError
  }
}

function selectFilter(filterId) {
  if (activeFilter.value === filterId) return
  activeFilter.value = filterId
  pageNum.value = 1
  loadCurrentPage()
}

async function markAllRead() {
  if (markingAll.value || !commerce.unreadCount) return
  markingAll.value = true
  openError.value = ''
  try {
    await commerce.markAllNotificationsRead()
    await loadCurrentPage()
  } catch (error) {
    openError.value = error?.message || '全部标记已读失败'
  } finally {
    markingAll.value = false
  }
}

async function openNotification(notification) {
  openError.value = ''
  try {
    if (!notification.read) {
      await commerce.markNotificationRead(notification.notificationId)
    }
    if (notification.targetPath && notification.targetPath !== '/account/notifications') {
      await router.push(notification.targetPath)
    }
  } catch (error) {
    openError.value = error?.message || '通知状态更新失败'
  }
}

function changePage(nextPage) {
  if (nextPage < 1 || nextPage > totalPages.value || nextPage === pageNum.value) return
  pageNum.value = nextPage
  loadCurrentPage()
}

function formatDateTime(value) {
  return value ? String(value).replace('T', ' ') : '-'
}

onMounted(async () => {
  await Promise.all([
    loadCurrentPage(),
    commerce.loadUnreadCount().catch(() => {}),
  ])
})
</script>

<template>
  <AccountShell
    active="notifications"
    title="通知中心"
    description="订单、配送、售后和退款状态变化会及时通知你，可逐条或一键标为已读。"
  >
    <div class="notifications-toolbar">
      <div class="segmented" aria-label="通知筛选">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          :class="{ 'is-active': activeFilter === filter.id }"
          @click="selectFilter(filter.id)"
        >
          {{ filter.label }}
        </button>
      </div>
      <button
        class="text-button"
        type="button"
        :disabled="!commerce.unreadCount || markingAll"
        @click="markAllRead"
      >
        <CheckCheck :size="15" :stroke-width="1.5" />
        {{ markingAll ? '处理中…' : '全部标记已读' }}
      </button>
    </div>

    <p v-if="openError" class="page-error" role="alert">{{ openError }}</p>

    <div v-if="commerce.notificationsLoading" class="loading-state" aria-live="polite">
      正在加载通知…
    </div>

    <div v-else-if="commerce.notifications.length" class="notification-list">
      <button
        v-for="notification in commerce.notifications"
        :key="notification.notificationId"
        type="button"
        :class="{ 'is-unread': !notification.read }"
        @click="openNotification(notification)"
      >
        <span class="notification-dot" aria-hidden="true"></span>
        <div class="notification-type">{{ notification.typeLabel }}</div>
        <div class="notification-copy">
          <div>
            <h2>{{ notification.title }}</h2>
            <span>{{ formatDateTime(notification.createdAt) }}</span>
          </div>
          <p>{{ notification.content }}</p>
        </div>
        <ChevronRight :size="18" :stroke-width="1.4" />
      </button>
    </div>

    <div v-else class="empty-state">
      <Bell :size="36" :stroke-width="1.3" />
      <h2>{{ activeFilter === 'UNREAD' ? '没有未读通知' : '当前没有通知' }}</h2>
      <p>切换其他分类查看，或等待新的订单与售后状态变化。</p>
    </div>

    <nav v-if="commerce.notificationsTotal > pageSize" class="pagination" aria-label="通知分页">
      <button type="button" :disabled="pageNum <= 1" @click="changePage(pageNum - 1)">
        <ChevronLeft :size="15" :stroke-width="1.5" />
        上一页
      </button>
      <span>第 {{ pageNum }} / {{ totalPages }} 页 · 共 {{ commerce.notificationsTotal }} 条</span>
      <button
        type="button"
        :disabled="pageNum >= totalPages"
        @click="changePage(pageNum + 1)"
      >
        下一页
        <ChevronRight :size="15" :stroke-width="1.5" />
      </button>
    </nav>
  </AccountShell>
</template>

<style scoped>
.notifications-toolbar {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.notifications-toolbar button:disabled {
  cursor: default;
  opacity: 0.42;
}

.page-error {
  margin: 18px 0 0;
  padding: 12px 14px;
  color: #8f3933;
  background: #fbefec;
  border: 1px solid #efd6d0;
  font-size: 12px;
}

.loading-state {
  padding: 42px 8px;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.notification-list {
  display: grid;
  padding-top: 10px;
}

.notification-list > button {
  position: relative;
  display: grid;
  grid-template-columns: 10px 78px minmax(0, 1fr) 20px;
  gap: 18px;
  align-items: center;
  width: 100%;
  padding: 22px 10px;
  color: var(--store-ink);
  text-align: left;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--store-line);
  font: inherit;
  cursor: pointer;
}

.notification-list > button.is-unread {
  background: linear-gradient(90deg, rgb(122 86 61 / 7%), transparent);
}

.notification-dot {
  width: 7px;
  height: 7px;
  background: transparent;
  border-radius: 50%;
}

.notification-list > button.is-unread .notification-dot {
  background: var(--store-walnut);
}

.notification-type {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.notification-copy {
  min-width: 0;
}

.notification-copy > div {
  display: flex;
  gap: 20px;
  align-items: baseline;
  justify-content: space-between;
}

.notification-copy h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 21px;
  font-weight: 500;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.notification-copy > div span {
  color: var(--store-ink-soft);
  font-size: 9px;
  white-space: nowrap;
}

.notification-copy p {
  margin: 8px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 24px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.pagination button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  font: inherit;
  cursor: pointer;
}

.pagination button:disabled {
  cursor: default;
  opacity: 0.35;
}

@media (max-width: 760px) {
  .notifications-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .notifications-toolbar .segmented {
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
  }

  .notifications-toolbar .segmented button {
    flex: 0 0 auto;
  }

  .notification-list > button {
    grid-template-columns: 8px minmax(0, 1fr) 18px;
    gap: 12px;
  }

  .notification-type {
    display: none;
  }

  .notification-copy > div {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .pagination span {
    text-align: center;
  }
}
</style>
