<script setup>
import { ArrowLeft, Home, PawPrint } from '@lucide/vue'
import { useRouter } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'

defineProps({
  code: {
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
  image: {
    type: String,
    required: true,
  },
  imageAlt: {
    type: String,
    default: '',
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

<template>
  <div class="system-page">
    <AppHeader />
    <main class="system-main">
      <section class="system-copy">
        <div class="status-line">
          <PawPrint :size="18" aria-hidden="true" />
          <span>{{ code }}</span>
        </div>
        <strong class="status-code">{{ code }}</strong>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
        <div class="system-actions">
          <button class="primary-action" type="button" @click="goBack">
            <ArrowLeft :size="16" aria-hidden="true" />
            返回上一页
          </button>
          <RouterLink class="secondary-action" to="/">
            <Home :size="16" aria-hidden="true" />
            回到首页
          </RouterLink>
        </div>
      </section>
      <figure class="system-visual">
        <img :src="image" :alt="imageAlt" />
        <figcaption>{{ code === '403' ? '这里暂时不开放' : '这条小路没有玩具' }}</figcaption>
      </figure>
    </main>
  </div>
</template>

<style scoped>
.system-page {
  background: var(--canvas);
  min-height: 100svh;
}

.system-main {
  align-items: center;
  display: grid;
  gap: clamp(46px, 7vw, 140px);
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  margin: 0 auto;
  max-width: var(--content-max);
  min-height: calc(100svh - 86px);
  padding: clamp(54px, 6vw, 104px) var(--page-gutter);
}

.system-copy {
  position: relative;
}

.status-line {
  align-items: center;
  color: var(--coral-ink);
  display: flex;
  font-size: 11px;
  font-weight: 900;
  gap: 8px;
  letter-spacing: 3px;
}

.status-code {
  color: rgba(37, 54, 69, 0.08);
  display: block;
  font-size: clamp(150px, 14vw, 320px);
  font-weight: 950;
  letter-spacing: -18px;
  line-height: 0.75;
  margin-left: -9px;
  margin-top: 34px;
  pointer-events: none;
  user-select: none;
}

h1 {
  font-size: clamp(55px, 4.8vw, 108px);
  letter-spacing: -5px;
  line-height: 1.08;
  margin: -20px 0 0;
  max-width: 760px;
}

.system-copy > p {
  color: var(--muted-ink);
  font-size: 16px;
  line-height: 1.8;
  margin: 26px 0 0;
  max-width: 620px;
}

.system-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 32px;
}

.primary-action,
.secondary-action {
  align-items: center;
  border-radius: 8px;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  min-height: 46px;
  padding: 0 17px;
  text-decoration: none;
}

.primary-action {
  background: var(--ink);
  border: 0;
  color: #fff;
  cursor: pointer;
}

.secondary-action {
  background: #fffdf8;
  color: var(--ink);
}

.system-visual {
  border-radius: 28px 28px 120px 28px;
  box-shadow: 0 30px 74px rgba(37, 54, 69, 0.17);
  height: min(72vh, 790px);
  margin: 0;
  min-height: 520px;
  overflow: hidden;
  position: relative;
  transform: rotate(1.5deg);
}

.system-visual img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.system-visual figcaption {
  background: var(--sun);
  bottom: 28px;
  color: var(--ink);
  font-size: 14px;
  font-weight: 900;
  left: 28px;
  padding: 12px 16px;
  position: absolute;
  transform: rotate(-3deg);
}

@media (max-width: 960px) {
  .system-main {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .system-visual {
    height: 520px;
    min-height: 0;
  }
}

@media (max-width: 620px) {
  .system-main {
    gap: 42px;
    padding-block: 48px 64px;
  }

  .status-code {
    font-size: 150px;
    letter-spacing: -12px;
    margin-top: 30px;
  }

  h1 {
    font-size: 55px;
    letter-spacing: -4px;
    margin-top: -12px;
  }

  .system-visual {
    border-radius: 22px 22px 76px 22px;
    height: 410px;
  }
}
</style>
