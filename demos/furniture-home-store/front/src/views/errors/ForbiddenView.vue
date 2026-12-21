<script setup>
import { ArrowLeft, LockKeyhole } from '@lucide/vue'
import { useRouter } from 'vue-router'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'

const router = useRouter()
</script>

<template>
  <div class="storefront-page">
    <SiteHeader />
    <main class="result-main">
      <section class="result-card">
        <LockKeyhole :size="38" :stroke-width="1.3" />
        <p class="storefront-eyebrow">ACCESS DENIED / 403</p>
        <h1>当前账户无权访问此页面</h1>
        <p>请返回个人空间，或确认当前登录状态后重试。</p>
        <div class="result-actions">
          <button class="storefront-button storefront-button--ghost" type="button" @click="router.back()">
            <ArrowLeft :size="16" :stroke-width="1.5" />
            返回上一页
          </button>
          <RouterLink class="storefront-button" to="/account">进入个人中心</RouterLink>
        </div>
      </section>
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.result-main {
  display: grid;
  min-height: 62vh;
  padding: 96px 24px;
  place-items: center;
}

.result-card {
  width: min(760px, 100%);
  padding: 56px;
  text-align: center;
  background: rgb(251 248 244 / 72%);
  border: 1px solid var(--store-line);
}

.result-card h1 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(38px, 4vw, 58px);
  font-weight: 500;
  line-height: 1.15;
}

.result-card > p:not(.storefront-eyebrow) {
  margin: 18px auto 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.8;
}

.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  margin-top: 32px;
}

@media (max-width: 760px) {
  .result-main {
    padding: 64px 20px;
  }

  .result-card {
    padding: 36px 24px;
  }
}
</style>
