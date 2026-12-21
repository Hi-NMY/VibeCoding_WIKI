<script setup>
import { ArrowRight, Home, Search } from '@lucide/vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
</script>

<template>
  <div class="storefront-page not-found-page">
    <SiteHeader />

    <main class="not-found-main storefront-shell">
      <div class="not-found-mark">404</div>
      <div class="not-found-copy">
        <p class="storefront-eyebrow">PAGE NOT FOUND</p>
        <h1>这一页，暂时不在家里。</h1>
        <p>
          访问地址可能已经变化，或内容尚未公开。可以回到首页，也可以从空间场景重新开始浏览。
        </p>
        <div>
          <RouterLink class="storefront-button" to="/">
            <Home :size="16" :stroke-width="1.5" />
            返回首页
          </RouterLink>
          <RouterLink class="storefront-button storefront-button--ghost" to="/scenes">
            <Search :size="16" :stroke-width="1.5" />
            进入场景选品
            <ArrowRight :size="16" :stroke-width="1.5" />
          </RouterLink>
        </div>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.not-found-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 45%, var(--store-sand) 100%);
}

.not-found-main {
  display: grid;
  grid-template-columns: minmax(320px, 0.8fr) minmax(420px, 1.2fr);
  gap: 80px;
  align-items: center;
  min-height: 72vh;
  padding-block: 90px 120px;
}

.not-found-mark {
  color: rgb(122 86 61 / 18%);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(160px, 18vw, 300px);
  font-weight: 500;
  line-height: 0.8;
}

.not-found-copy h1 {
  max-width: 760px;
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(50px, 5vw, 82px);
  font-weight: 500;
  line-height: 1.1;
}

.not-found-copy > p:nth-of-type(2) {
  max-width: 620px;
  margin: 24px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.85;
}

.not-found-copy > div {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 34px;
}

@media (max-width: 1080px) {
  .not-found-main {
    grid-template-columns: 1fr;
    gap: 34px;
    padding-block: 70px 100px;
  }

  .not-found-mark {
    font-size: 180px;
  }
}

@media (max-width: 760px) {
  .not-found-main {
    min-height: 70vh;
    padding-block: 58px 82px;
  }

  .not-found-mark {
    font-size: 128px;
  }

  .not-found-copy h1 {
    font-size: 42px;
  }

  .not-found-copy > div {
    flex-direction: column;
  }

  .not-found-copy .storefront-button {
    width: 100%;
  }
}
</style>
