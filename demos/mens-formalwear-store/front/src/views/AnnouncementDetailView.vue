<template>
  <div class="portal-page notice-detail-page">
    <SiteHeader />
    <main class="portal-container notice-detail-main">
      <nav class="notice-breadcrumb" aria-label="面包屑">
        <router-link to="/">首页</router-link>
        <span>/</span>
        <router-link to="/announcements">公告中心</router-link>
        <span>/</span>
        <span>{{ announcement.title }}</span>
      </nav>

      <article class="notice-article">
        <header>
          <div class="notice-title-meta">
            <span class="portal-badge">{{ announcement.category }}</span>
            <span>{{ announcement.statusLabel }}</span>
          </div>
          <h1 class="portal-title">{{ announcement.title }}</h1>
          <p>{{ announcement.summary }}</p>
          <div>
            <span>发布时间 {{ announcement.publishedAt }}</span>
            <span>来源：正式男士正装</span>
          </div>
        </header>

        <div class="notice-body">
          <p v-for="paragraph in announcement.body" :key="paragraph">{{ paragraph }}</p>
        </div>

        <footer>
          <div>
            <strong>已读状态</strong>
            <span>登录顾客打开后会自动记录已读，同一公告不会重复生成记录。</span>
          </div>
          <router-link class="portal-button portal-button-primary" to="/announcements">
            返回公告中心
          </router-link>
        </footer>
      </article>

      <aside class="notice-related">
        <p class="portal-kicker">MORE NOTICES</p>
        <h2>继续阅读</h2>
        <router-link
          v-for="item in relatedAnnouncements"
          :key="item.id"
          :to="`/announcements/${item.id}`"
        >
          <span>{{ item.category }}</span>
          <strong>{{ item.title }}</strong>
          <ArrowUpRight :size="16" :stroke-width="1.6" />
        </router-link>
      </aside>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import {
  getAnnouncement,
  getAnnouncements,
  markAnnouncementRead,
} from '@/api/marketing/content'
import { useAuthStore } from '@/store/modules/auth'

const route = useRoute()
const authStore = useAuthStore()
const announcement = ref({
  id: '',
  title: '正在读取公告',
  summary: '',
  category: '服务公告',
  statusLabel: '',
  publishedAt: '',
  body: [],
})
const relatedAnnouncements = ref([])

watch(
  () => route.params.announcementId,
  loadAnnouncement,
  { immediate: true },
)

async function loadAnnouncement(id) {
  try {
    const [detail, active] = await Promise.all([
      getAnnouncement(id),
      getAnnouncements(),
    ])
    announcement.value = normalizeAnnouncement(detail)
    relatedAnnouncements.value = active
      .filter((item) => String(item.id) !== String(id))
      .slice(0, 3)
      .map(normalizeAnnouncement)
    if (authStore.isAuthenticated) {
      await markAnnouncementRead(id)
    }
  } catch {
    announcement.value = {
      ...announcement.value,
      title: '公告不存在或已下线',
      summary: '请返回公告中心查看当前可用的服务消息。',
      body: [],
    }
  } finally {
    document.title = `${announcement.value.title} · 正式男士正装`
  }
}

function normalizeAnnouncement(item) {
  return {
    id: item.id,
    title: item.title,
    summary: item.summary || item.subtitle || '',
    category: '服务公告',
    statusLabel: item.status === 3 ? '历史公告' : '当前有效',
    publishedAt: item.startAt || '',
    body: String(item.bodyText || item.summary || '')
      .replaceAll('\\n', '\n')
      .split(/\n+/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
  }
}
</script>

<style scoped>
.notice-detail-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: clamp(60px, 7vw, 120px);
  padding-top: 138px;
  padding-bottom: 120px;
}

.notice-breadcrumb {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
  overflow: hidden;
  color: var(--portal-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notice-article header {
  padding-bottom: 36px;
  border-bottom: 1px solid var(--portal-line);
}

.notice-title-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--portal-muted);
  font-size: 12px;
}

.notice-article header .portal-title {
  max-width: 1000px;
}

.notice-article header > p {
  max-width: 760px;
  margin: 24px 0 0;
  color: var(--portal-muted);
  font-size: 16px;
  line-height: 1.8;
}

.notice-article header > div:last-child {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: 24px;
  color: var(--portal-muted);
  font-size: 12px;
}

.notice-body {
  max-width: 900px;
  padding: 52px 0 60px;
}

.notice-body p {
  margin: 0 0 26px;
  color: #303b4c;
  font-size: 17px;
  line-height: 2;
}

.notice-article footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
  padding-top: 26px;
  border-top: 1px solid var(--portal-line);
}

.notice-article footer strong {
  display: block;
  font-size: 13px;
}

.notice-article footer span {
  display: block;
  max-width: 580px;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
  line-height: 1.7;
}

.notice-related {
  align-self: start;
  padding-top: 6px;
}

.notice-related h2 {
  margin: 18px 0 24px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 34px;
  font-weight: 600;
}

.notice-related a {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 16px;
  padding: 18px 0;
  border-top: 1px solid var(--portal-line);
}

.notice-related a:last-child {
  border-bottom: 1px solid var(--portal-line);
}

.notice-related span {
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.notice-related strong {
  grid-column: 1;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 19px;
  font-weight: 600;
  line-height: 1.45;
}

.notice-related svg {
  grid-row: 1 / 3;
  grid-column: 2;
  align-self: center;
}

@media (max-width: 900px) {
  .notice-detail-main {
    grid-template-columns: 1fr;
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .notice-breadcrumb {
    grid-column: auto;
  }

  .notice-body p {
    font-size: 16px;
  }

  .notice-article footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
