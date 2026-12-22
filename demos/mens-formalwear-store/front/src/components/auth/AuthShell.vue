<template>
  <main class="auth-shell">
    <section class="auth-visual">
      <img :src="heroImage" alt="都市职场男士正装" />
      <div class="auth-visual-shade"></div>
      <router-link class="auth-wordmark" to="/" aria-label="正式男士正装首页">
        <strong>正式</strong>
        <span>男士正装</span>
      </router-link>
      <div class="auth-visual-copy">
        <p>PRIVATE WARDROBE / 2026</p>
        <h2>让每一次出现，<br />都保持得体。</h2>
        <span>都市商务正装 · 标准成衣</span>
      </div>
    </section>

    <section class="auth-form-panel">
      <div class="auth-form-inner">
        <router-link class="auth-mobile-brand" to="/">正式 · 男士正装</router-link>
        <p class="auth-eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="auth-subtitle">{{ subtitle }}</p>
        <slot />
      </div>
      <footer>
        <span>FORMAL WEAR / 2026</span>
        <router-link to="/">返回首页</router-link>
      </footer>
    </section>
  </main>
</template>

<script setup>
import heroImage from '@/assets/images/home/home-hero-1600.webp'

defineProps({
  eyebrow: {
    type: String,
    default: 'MEMBER ACCESS',
  },
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    required: true,
  },
})
</script>

<style scoped>
.auth-shell {
  --ink: #02173e;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --portal-ink: #02173e;
  --portal-paper: #f8f6f1;
  --portal-paper-deep: #ece9e1;
  --portal-orange: #f99418;
  --portal-orange-ink: #8a4b00;
  --portal-muted: #5b6470;
  --portal-line: rgba(2, 23, 62, 0.14);
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(480px, 0.85fr);
  min-height: 100vh;
  min-height: 100svh;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.auth-shell * {
  box-sizing: border-box;
}

.auth-visual {
  position: relative;
  min-height: 100vh;
  min-height: 100svh;
  overflow: hidden;
  color: #fff;
  background: #02173e;
}

.auth-visual > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 48% 35%;
}

.auth-visual-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(2, 12, 32, 0.38), transparent 30%, rgba(2, 12, 32, 0.78)),
    linear-gradient(90deg, rgba(2, 12, 32, 0.22), transparent 58%);
}

.auth-wordmark {
  position: absolute;
  top: 32px;
  left: 36px;
  display: flex;
  align-items: baseline;
  gap: 10px;
  color: #fff;
  text-decoration: none;
}

.auth-wordmark strong {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 24px;
  letter-spacing: 0.08em;
}

.auth-wordmark span {
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  letter-spacing: 0.14em;
}

.auth-visual-copy {
  position: absolute;
  right: 42px;
  bottom: 42px;
  left: 42px;
}

.auth-visual-copy p {
  margin: 0;
  color: rgba(255, 255, 255, 0.72);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
}

.auth-visual-copy h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(48px, 4vw, 72px);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.06em;
}

.auth-visual-copy > span {
  display: block;
  margin-top: 18px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 13px;
}

.auth-form-panel {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  padding: 48px clamp(40px, 5vw, 90px) 30px;
}

.auth-form-inner {
  width: min(460px, 100%);
  margin: auto;
  padding-block: 50px;
}

.auth-mobile-brand {
  display: none;
}

.auth-eyebrow {
  margin: 0;
  color: #5b6470;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
}

.auth-form-inner h1 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 54px;
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: 0;
  white-space: nowrap;
}

.auth-subtitle {
  margin: 18px 0 0;
  color: #5b6470;
  font-size: 15px;
  line-height: 1.75;
}

.auth-form-panel footer {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  color: #5b6470;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

.auth-form-panel footer a {
  color: #4e5866;
  text-decoration: none;
}

@media (max-width: 900px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }

  .auth-visual {
    display: none;
  }

  .auth-form-panel {
    min-height: 100vh;
    min-height: 100svh;
    padding: 24px 20px;
  }

  .auth-form-inner {
    padding-block: 34px;
  }

  .auth-mobile-brand {
    display: inline-block;
    margin-bottom: 42px;
    font-family: 'Songti SC', 'STSong', serif;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  .auth-form-inner h1 {
    font-size: 40px;
  }
}
</style>
