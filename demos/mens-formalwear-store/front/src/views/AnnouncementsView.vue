<template>
  <div class="portal-page notices-page">
    <SiteHeader />
    <main class="portal-container notices-main">
      <header class="notices-heading">
        <div>
          <p class="portal-kicker">SERVICE JOURNAL / 公告中心</p>
          <h1 class="portal-title">来自正式的消息</h1>
          <p class="portal-lead">
            查看当前服务安排、到货通知和内容更新。历史公告仍可访问，登录后会自动记录已读状态。
          </p>
        </div>
        <div class="unread-summary">
          <strong>{{ unreadCount }}</strong>
          <span>条未读消息</span>
        </div>
      </header>

      <div class="notice-toolbar">
        <div role="tablist" aria-label="公告分类">
          <button
            v-for="option in viewOptions"
            :key="option.value"
            type="button"
            role="tab"
            :aria-selected="activeView === option.value"
            :class="{ active: activeView === option.value }"
            @click="activeView = option.value"
          >
            {{ option.label }}
            <small>{{ option.count }}</small>
          </button>
        </div>
        <p>共 {{ filteredAnnouncements.length }} 条公告</p>
      </div>

      <div class="notice-list">
        <article
          v-for="announcement in filteredAnnouncements"
          :key="announcement.id"
          :class="{ unread: announcement.unread && !readIds.has(announcement.id) }"
        >
          <div class="notice-date">
            <strong>{{ formatDay(announcement.publishedAt) }}</strong>
            <span>{{ formatMonth(announcement.publishedAt) }}</span>
          </div>
          <div class="notice-copy">
            <div>
              <span class="portal-badge">{{ announcement.category }}</span>
              <span v-if="announcement.unread && !readIds.has(announcement.id)" class="unread-dot">
                未读
              </span>
            </div>
            <h2>{{ announcement.title }}</h2>
            <p>{{ announcement.summary }}</p>
            <div class="notice-meta">
              <span>{{ announcement.publishedAt }}</span>
              <span>{{ announcement.statusLabel }}</span>
            </div>
          </div>
          <router-link
            :to="`/announcements/${announcement.id}`"
            :aria-label="`查看公告：${announcement.title}`"
            @click="readIds.add(announcement.id)"
          >
            查看详情
            <ArrowUpRight :size="17" :stroke-width="1.6" />
          </router-link>
        </article>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import {
  getAnnouncementHistory,
  getAnnouncements,
  getReadAnnouncementIds,
  getUnreadAnnouncementCount,
} from '@/api/marketing/content'
import { useAuthStore } from '@/store/modules/auth'

const authStore = useAuthStore()
const activeView = ref('current')
const readIds = ref(new Set())
const currentAnnouncements = ref([])
const historyAnnouncements = ref([])
const unreadCount = ref(0)
const filteredAnnouncements = computed(() =>
  activeView.value === 'current' ? currentAnnouncements.value : historyAnnouncements.value,
)
const viewOptions = computed(() => [
  { value: 'current', label: '当前公告', count: currentAnnouncements.value.length },
  { value: 'history', label: '历史公告', count: historyAnnouncements.value.length },
])

document.title = '公告中心 · 正式男士正装'
onMounted(loadAnnouncements)

function formatDay(value) {
  return value ? value.slice(8, 10) : '--'
}

function formatMonth(value) {
  return value ? value.slice(0, 7).replace('-', '.') : ''
}

async function loadAnnouncements() {
  try {
    const [current, history] = await Promise.all([
      getAnnouncements(),
      getAnnouncementHistory(),
    ])
    currentAnnouncements.value = current.map((item) =>
      normalizeAnnouncement(item, 'current'),
    )
    historyAnnouncements.value = history.map((item) =>
      normalizeAnnouncement(item, 'history'),
    )
    if (authStore.isAuthenticated) {
      const [count, ids] = await Promise.all([
        getUnreadAnnouncementCount(),
        getReadAnnouncementIds(),
      ])
      unreadCount.value = count
      readIds.value = new Set(ids)
    }
  } catch {
    currentAnnouncements.value = []
    historyAnnouncements.value = []
  }
}

function normalizeAnnouncement(item, kind) {
  return {
    id: item.id,
    title: item.title,
    summary: item.summary || item.subtitle || '',
    category: '服务公告',
    publishedAt: item.startAt || '',
    statusLabel: kind === 'current' ? '当前有效' : '历史公告',
    unread: kind === 'current',
  }
}
</script>

<style scoped>
.notices-main {
  padding-top: 142px;
  padding-bottom: 120px;
}

.notices-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 50px;
}

.unread-summary {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 8px;
}

.unread-summary strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 48px;
  font-weight: 400;
}

.unread-summary span {
  color: var(--portal-muted);
  font-size: 12px;
}

.notice-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin-top: 56px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--portal-line);
}

.notice-toolbar > div {
  display: flex;
}

.notice-toolbar button {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 0 17px;
  color: var(--portal-muted);
  background: transparent;
  border: 1px solid var(--portal-line);
  border-right: 0;
  font-size: 13px;
}

.notice-toolbar button:last-child {
  border-right: 1px solid var(--portal-line);
}

.notice-toolbar button.active {
  color: #fff;
  background: var(--portal-ink);
  border-color: var(--portal-ink);
}

.notice-toolbar button small {
  display: grid;
  width: 21px;
  height: 21px;
  color: var(--portal-ink);
  background: var(--portal-orange);
  border-radius: 50%;
  font-size: 12px;
  place-items: center;
}

.notice-toolbar > p {
  margin: 0;
  color: var(--portal-muted);
  font-size: 12px;
}

.notice-list article {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr) auto;
  gap: 32px;
  align-items: center;
  padding: 30px 8px;
  border-bottom: 1px solid var(--portal-line);
}

.notice-list article.unread {
  background: rgba(255, 255, 255, 0.58);
}

.notice-date {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.notice-date strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 42px;
  font-weight: 400;
  line-height: 1;
}

.notice-date span {
  color: var(--portal-muted);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

.notice-copy > div:first-child {
  display: flex;
  gap: 8px;
  align-items: center;
}

.unread-dot {
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.notice-copy h2 {
  margin: 15px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(26px, 2vw, 36px);
  font-weight: 600;
}

.notice-copy > p {
  max-width: 850px;
  margin: 12px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.75;
}

.notice-meta {
  display: flex;
  gap: 18px;
  margin-top: 16px;
  color: var(--portal-muted);
  font-size: 12px;
}

.notice-list article > a {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--portal-line);
  font-size: 12px;
  white-space: nowrap;
}

@media (max-width: 900px) {
  .notices-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .notices-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 24px;
  }

  .notice-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .notice-list article {
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 18px;
  }

  .notice-list article > a {
    grid-column: 2;
    justify-self: start;
  }

  .notice-date strong {
    font-size: 34px;
  }
}
</style>
