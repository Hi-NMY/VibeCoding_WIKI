<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { ArrowLeft, PawPrint } from '@lucide/vue'
import heroImage from '@/assets/images/hero-pets-toys.webp'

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

onMounted(() => {
  document.documentElement.classList.add('auth-viewport-lock')
  document.body.classList.add('auth-viewport-lock')
})

onBeforeUnmount(() => {
  document.documentElement.classList.remove('auth-viewport-lock')
  document.body.classList.remove('auth-viewport-lock')
})
</script>

<template>
  <div class="auth-page">
    <RouterLink class="auth-brand" to="/">
      <span class="brand-mark" aria-hidden="true">毛</span>
      <span>毛球研究所</span>
    </RouterLink>

    <main class="auth-shell">
      <section class="auth-visual">
        <img :src="heroImage" alt="毛球研究所的宠物与玩具" />
        <div class="visual-shade"></div>
        <div class="visual-copy">
          <p><PawPrint :size="20" aria-hidden="true" />先懂它，再挑玩具</p>
          <h2>让每一件玩具，<br />都有它的理由。</h2>
          <span>从宠物档案出发，找到真正适合的那一件。</span>
        </div>
      </section>

      <section class="auth-form-panel">
        <div class="auth-form-inner">
          <RouterLink class="back-link" to="/">
            <ArrowLeft :size="17" aria-hidden="true" />
            返回首页
          </RouterLink>
          <p class="auth-eyebrow">{{ eyebrow }}</p>
          <h1>{{ title }}</h1>
          <p class="auth-description">{{ description }}</p>
          <slot />
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.auth-page {
  --auth-brand-size: clamp(32px, 2.3vw, 45px);
  --auth-control-font-size: 15px;
  --auth-control-height: 48px;
  --auth-page-pad: clamp(24px, 3vw, 48px);
  --auth-shell-gap: clamp(28px, 3.8vw, 64px);
  --auth-title-size: clamp(48px, 3.4vw, 68px);
  background: var(--canvas);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  padding: var(--auth-page-pad) var(--page-gutter);
}

.auth-brand {
  align-items: center;
  color: var(--ink);
  display: inline-flex;
  font-size: clamp(21px, 1.5vw, 30px);
  font-weight: 900;
  gap: 12px;
  height: var(--auth-brand-size);
  letter-spacing: -1px;
  text-decoration: none;
}

.brand-mark {
  align-items: center;
  background: var(--ink);
  border-radius: 10px;
  color: var(--sun);
  display: inline-flex;
  font-size: 0.72em;
  height: 1.55em;
  justify-content: center;
  transform: rotate(-6deg);
  width: 1.55em;
}

.auth-shell {
  background: #fffdf8;
  border-radius: 28px;
  box-shadow: 0 28px 80px rgba(37, 54, 69, 0.12);
  display: grid;
  flex: none;
  grid-template-columns: minmax(0, 44%) minmax(0, 56%);
  height: calc(
    100svh - var(--auth-page-pad) - var(--auth-page-pad) - var(--auth-brand-size) -
      var(--auth-shell-gap)
  );
  margin: var(--auth-shell-gap) auto 0;
  max-width: 1740px;
  min-height: 0;
  overflow: hidden;
  width: 100%;
}

.auth-visual {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

.auth-visual img {
  height: 100%;
  inset: 0;
  object-fit: cover;
  object-position: 57% center;
  position: absolute;
  width: 100%;
}

.visual-shade {
  background: linear-gradient(180deg, transparent 28%, rgba(25, 39, 49, 0.78) 100%);
  inset: 0;
  position: absolute;
}

.visual-copy {
  bottom: clamp(34px, 5vw, 74px);
  color: #fff;
  left: clamp(30px, 4vw, 64px);
  max-width: 560px;
  position: absolute;
  right: clamp(30px, 4vw, 64px);
}

.visual-copy p {
  align-items: center;
  color: var(--sun);
  display: flex;
  font-size: 13px;
  font-weight: 900;
  gap: 9px;
  letter-spacing: 1.5px;
  margin: 0 0 15px;
}

.visual-copy h2 {
  font-size: clamp(38px, 3vw, 58px);
  letter-spacing: -2.5px;
  line-height: 1.18;
  margin: 0;
}

.visual-copy > span {
  color: rgba(255, 255, 255, 0.76);
  display: block;
  font-size: 15px;
  line-height: 1.7;
  margin-top: 18px;
}

.auth-form-panel {
  align-items: center;
  display: flex;
  padding: clamp(36px, 4.7vw, 76px);
}

.auth-form-inner {
  margin: auto;
  max-width: 560px;
  width: 100%;
}

.back-link {
  align-items: center;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 13px;
  font-weight: 800;
  gap: 7px;
  margin-bottom: clamp(36px, 5vh, 64px);
  text-decoration: none;
}

.auth-eyebrow {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 14px;
}

.auth-form-inner h1 {
  font-size: var(--auth-title-size);
  letter-spacing: -3px;
  line-height: 1.05;
  margin: 0;
}

.auth-description {
  color: var(--muted-ink);
  font-size: 14px;
  line-height: 1.65;
  margin: 16px 0 0;
  max-width: 470px;
}

@media (max-width: 980px) {
  .auth-page {
    padding: 22px;
  }

  .auth-shell {
    flex: 1 1 auto;
    grid-template-columns: 1fr;
    height: auto;
  }

  .auth-visual {
    display: none;
  }

  .auth-form-panel {
    align-items: flex-start;
    padding: 28px 26px 32px;
  }

  .back-link {
    margin-bottom: 28px;
  }

  .auth-form-inner h1 {
    font-size: 44px;
    letter-spacing: -2.5px;
  }
}

@media (max-height: 1100px) and (min-width: 981px) {
  .auth-page {
    --auth-control-font-size: 14px;
    --auth-control-height: 46px;
    --auth-page-pad: 24px;
    --auth-shell-gap: 28px;
    --auth-title-size: clamp(44px, 3.15vw, 60px);
  }

  .auth-form-panel {
    padding-block: 36px;
  }

  .back-link {
    margin-bottom: 24px;
  }

  .auth-form-inner h1 {
    letter-spacing: -2.5px;
  }

  .auth-description {
    margin-top: 14px;
  }
}

@media (max-height: 900px) and (min-width: 981px) {
  .auth-page {
    --auth-brand-size: 30px;
    --auth-control-font-size: 14px;
    --auth-control-height: 42px;
    --auth-page-pad: 12px;
    --auth-shell-gap: 14px;
    --auth-title-size: 38px;
  }

  .auth-brand {
    font-size: 20px;
  }

  .auth-shell {
    border-radius: 22px;
  }

  .auth-form-panel {
    padding: 16px 40px;
  }

  .back-link {
    margin-bottom: 12px;
  }

  .auth-eyebrow {
    margin-bottom: 8px;
  }

  .auth-form-inner h1 {
    letter-spacing: -2.5px;
  }

  .auth-description {
    font-size: 13px;
    line-height: 1.5;
    margin-top: 8px;
  }
}
</style>
