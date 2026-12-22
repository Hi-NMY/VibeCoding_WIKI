<template>
  <div class="portal-page status-page">
    <SiteHeader />
    <main class="status-main">
      <p class="status-code">{{ code }}</p>
      <p class="portal-kicker">{{ eyebrow }}</p>
      <h1 class="portal-title">{{ title }}</h1>
      <p>{{ description }}</p>
      <div class="status-actions">
        <router-link class="portal-button portal-button-primary" :to="primaryTo">
          {{ primaryLabel }}
          <ArrowUpRight :size="17" :stroke-width="1.6" />
        </router-link>
        <button class="portal-button" type="button" @click="goBack">返回上一页</button>
      </div>
      <div class="status-footer">
        <span>FORMAL WEAR / CLIENT SUPPORT</span>
        <router-link to="/products">浏览本季正装</router-link>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { ArrowUpRight } from '@lucide/vue'
import { useRouter } from 'vue-router'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'

defineProps({
  code: {
    type: String,
    required: true,
  },
  eyebrow: {
    type: String,
    default: 'ACCESS STATUS',
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  primaryLabel: {
    type: String,
    default: '返回首页',
  },
  primaryTo: {
    type: String,
    default: '/',
  },
})

const router = useRouter()

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}
</script>

<style scoped>
.status-page {
  min-height: 100vh;
}

.status-main {
  display: flex;
  flex-direction: column;
  width: min(1180px, calc(100% - 48px));
  min-height: 760px;
  margin-inline: auto;
  padding: 170px 0 96px;
}

.status-code {
  margin: 0 0 14px;
  color: #7b8492;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: clamp(120px, 12vw, 230px);
  font-weight: 500;
  line-height: 0.8;
  letter-spacing: -0.08em;
}

.status-main > p:not(.status-code, .portal-kicker) {
  max-width: 620px;
  margin: 24px 0 0;
  color: var(--portal-muted);
  font-size: 16px;
  line-height: 1.85;
}

.status-actions {
  display: flex;
  gap: 12px;
  margin-top: 34px;
}

.status-footer {
  display: flex;
  justify-content: space-between;
  gap: 30px;
  margin-top: auto;
  padding-top: 24px;
  color: var(--portal-muted);
  border-top: 1px solid var(--portal-line);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

@media (max-width: 900px) {
  .status-main {
    min-height: calc(100svh - 80px);
    padding-top: 120px;
  }

  .status-code {
    font-size: clamp(100px, 34vw, 150px);
  }

  .status-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .status-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
