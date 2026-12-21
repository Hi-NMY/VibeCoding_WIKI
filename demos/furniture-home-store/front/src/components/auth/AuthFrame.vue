<script setup>
import { ArrowLeft } from '@lucide/vue'

defineProps({
  eyebrow: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <div class="auth-page">
    <aside class="auth-visual">
      <RouterLink class="auth-brand" to="/">
        <span>栖居</span>
        <small>FURNITURE &amp; LIVING</small>
      </RouterLink>
      <div class="auth-visual-copy">
        <p>2026 · SPACE &amp; LIVING</p>
        <h2>家具不是生活的背景，<br />而是日常发生的容器。</h2>
      </div>
    </aside>

    <main class="auth-main">
      <RouterLink class="auth-back" to="/">
        <ArrowLeft :size="16" :stroke-width="1.5" />
        返回首页
      </RouterLink>

      <div class="auth-panel">
        <p class="storefront-eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="auth-description">{{ description }}</p>
        <slot />
      </div>

      <p class="auth-footnote">© 2026 栖居家居 · 单商家自营家具商城</p>
    </main>
  </div>
</template>

<style scoped>
.auth-page {
  display: grid;
  grid-template-columns: minmax(520px, 1.05fr) minmax(520px, 0.95fr);
  min-height: 100svh;
  color: var(--store-ink);
  background: var(--store-porcelain);
}

.auth-visual {
  position: relative;
  display: flex;
  min-height: 100svh;
  padding: 36px 42px;
  align-items: flex-end;
  color: var(--store-porcelain);
  background:
    linear-gradient(0deg, rgb(45 35 24 / 74%) 0%, rgb(45 35 24 / 4%) 62%),
    url('@/assets/images/home/processed/hero-living-room-1600.webp') center / cover;
}

.auth-brand {
  position: absolute;
  top: 36px;
  left: 42px;
  display: inline-flex;
  flex-direction: column;
  color: inherit;
  text-decoration: none;
}

.auth-brand span {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 27px;
  font-weight: 600;
  line-height: 1;
}

.auth-brand small {
  margin-top: 7px;
  font-size: 10px;
  letter-spacing: 0.18em;
}

.auth-visual-copy {
  max-width: 720px;
}

.auth-visual-copy p {
  margin: 0;
  color: rgb(251 248 244 / 72%);
  font-size: 10px;
  letter-spacing: 0.14em;
}

.auth-visual-copy h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(42px, 4vw, 68px);
  font-weight: 500;
  line-height: 1.22;
}

.auth-main {
  display: flex;
  min-height: 100svh;
  padding: 34px clamp(32px, 6vw, 100px);
  flex-direction: column;
}

.auth-back {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  align-self: flex-start;
  color: var(--store-ink-soft);
  font-size: 12px;
  text-decoration: none;
}

.auth-panel {
  width: min(560px, 100%);
  margin: auto;
  padding-block: 54px;
}

.auth-panel h1 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(46px, 4vw, 64px);
  font-weight: 500;
  line-height: 1.1;
}

.auth-description {
  margin: 20px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.8;
}

.auth-footnote {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
}

@media (max-width: 1080px) {
  .auth-page {
    grid-template-columns: 1fr;
  }

  .auth-visual {
    min-height: 44svh;
    padding: 28px 24px;
  }

  .auth-brand {
    top: 28px;
    left: 24px;
  }

  .auth-visual-copy h2 {
    font-size: 42px;
  }

  .auth-main {
    min-height: 56svh;
    padding: 26px 24px 34px;
  }

  .auth-panel {
    margin-block: 44px;
    padding: 0;
  }
}

@media (max-width: 760px) {
  .auth-visual {
    min-height: 38svh;
  }

  .auth-visual-copy h2 {
    font-size: 32px;
  }

  .auth-main {
    padding-inline: 20px;
  }

  .auth-panel h1 {
    font-size: 42px;
  }
}
</style>
