<script setup>
import { ref } from 'vue'
import { ArrowRight, ArrowUpRight } from '@lucide/vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import craftImage from '@/assets/images/home/processed/craft-material-1600.webp'
import craftImageSmall from '@/assets/images/home/processed/craft-material-960.webp'
import livingImage from '@/assets/images/home/processed/hero-living-room-1600.webp'
import livingImageSmall from '@/assets/images/home/processed/hero-living-room-960.webp'
import studyImage from '@/assets/images/home/processed/scene-study-1600.webp'
import studyImageSmall from '@/assets/images/home/processed/scene-study-960.webp'

const pageRoot = ref(null)
useReveal(pageRoot)

const principles = [
  {
    index: '01',
    title: '真实材质',
    description: '选择会见好、会变化、会留下使用痕迹的木材与织物，不用表面效果替代真实触感。',
  },
  {
    index: '02',
    title: '人的尺度',
    description: '从坐下、围聚、阅读与通行出发，让家具顺应日常动作，而不是要求生活迁就造型。',
  },
  {
    index: '03',
    title: '长久使用',
    description: '克制线条与稳定结构优先于短期潮流，让一件家具可以陪伴空间继续生长。',
  },
]
</script>

<template>
  <div ref="pageRoot" class="storefront-page about-page">
    <SiteHeader />

    <main class="inner-main">
      <section class="inner-hero storefront-shell">
        <div class="about-hero-grid">
          <div class="inner-hero-copy reveal">
            <p class="storefront-eyebrow">ABOUT QIJU / 关于栖居</p>
            <h1 class="storefront-title">为长久生活，<br />选择真实、安静而耐用的家具</h1>
            <p class="storefront-copy">
              栖居是一家单商家自营家具商城。我们不追逐短暂的新鲜感，
              更关注材质、尺度与日常动作之间的关系，让家具成为生活可以继续发生的地方。
            </p>
          </div>
          <aside class="about-hero-note reveal">
            <span>我们的起点</span>
            <p>
              从客厅到书房，从一只杯子放下的位置到一次长久围坐的距离，
              家具应该理解生活，而不是制造一个静止的样板间。
            </p>
          </aside>
        </div>
      </section>

      <section class="about-story storefront-shell">
        <figure class="about-story-image reveal">
          <img
            :src="craftImage"
            :srcset="`${craftImageSmall} 960w, ${craftImage} 1600w`"
            sizes="(max-width: 1080px) 100vw, 58vw"
            alt="胡桃木、亚麻织物与黄铜组成的家具材质细节"
            width="1600"
            height="900"
          />
          <figcaption>木材、织物与光，构成家的真实触感。</figcaption>
        </figure>

        <div class="about-story-copy reveal">
          <p class="storefront-eyebrow">WHY WE CHOOSE</p>
          <h2>家不必被一次填满，<br />好的家具也不必急着成为中心。</h2>
          <p>
            好的家具知道何时承载，何时退后。它把光线、距离和人的动作留在同一条动线里，
            也允许空间随着生活逐渐完整。
          </p>
          <p>
            我们从空间场景出发组织商品和搭配内容，同时保留每件家具的独立选择。
            消费者先理解自己的房间，再决定材质、尺寸与规格。
          </p>
        </div>
      </section>

      <section class="about-principles storefront-shell">
        <div class="inner-section-heading reveal">
          <div>
            <p class="storefront-eyebrow">OUR PRINCIPLES</p>
            <h2>选择家具，也是选择一种日常</h2>
          </div>
          <p>不制造标准答案，只提供更接近真实生活、可以被长期使用的选择。</p>
        </div>
        <div class="principle-grid">
          <article v-for="principle in principles" :key="principle.index" class="reveal">
            <span>{{ principle.index }}</span>
            <h3>{{ principle.title }}</h3>
            <p>{{ principle.description }}</p>
          </article>
        </div>
      </section>

      <section class="about-room storefront-shell reveal">
        <img
          :src="studyImage"
          :srcset="`${studyImageSmall} 960w, ${studyImage} 1600w`"
          sizes="100vw"
          alt="自然光下的原木书桌、阅读椅和书架"
          width="1600"
          height="900"
          loading="lazy"
        />
        <div class="about-room-copy">
          <p class="storefront-eyebrow">LIVE WITH INTENTION</p>
          <h2>让家具与空间共同生长，<br />而不是制造一个静止的样板间。</h2>
          <RouterLink class="storefront-text-link" to="/scenes">
            从空间开始了解栖居
            <ArrowUpRight :size="17" :stroke-width="1.5" />
          </RouterLink>
        </div>
      </section>

      <section class="about-closing storefront-shell reveal">
        <div>
          <p class="storefront-eyebrow">BEGIN FROM YOUR SPACE</p>
          <h2>先理解房间，<br />再选择真正需要的家具。</h2>
        </div>
        <div class="about-closing-actions">
          <RouterLink class="storefront-button" to="/scenes">
            浏览空间场景
            <ArrowRight :size="17" :stroke-width="1.5" />
          </RouterLink>
          <RouterLink class="storefront-button storefront-button--ghost" to="/products">
            浏览全部家具
          </RouterLink>
        </div>
      </section>

      <section class="about-signature storefront-shell reveal">
        <img
          :src="livingImageSmall"
          :srcset="`${livingImageSmall} 960w, ${livingImage} 1600w`"
          sizes="(max-width: 760px) 100vw, 42vw"
          alt="自然光下的客厅、沙发与原木茶几"
          width="1600"
          height="900"
          loading="lazy"
        />
        <p>栖居 · FURNITURE &amp; LIVING</p>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.about-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 28%, var(--store-porcelain) 82%, var(--store-sand) 100%);
}

.about-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.55fr);
  gap: 80px;
  align-items: end;
}

.about-hero-note {
  padding-top: 20px;
  border-top: 1px solid var(--store-line);
}

.about-hero-note span {
  color: var(--store-walnut);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.about-hero-note p {
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.85;
}

.about-story {
  display: grid;
  grid-template-columns: minmax(560px, 1.15fr) minmax(360px, 0.85fr);
  gap: 84px;
  align-items: center;
  padding-block: 80px 108px;
  border-top: 1px solid var(--store-line);
}

.about-story-image {
  margin: 0;
}

.about-story-image img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  background: #e7dfd6;
}

.about-story-image figcaption {
  margin-top: 10px;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.about-story-copy h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(40px, 3.8vw, 58px);
  font-weight: 500;
  line-height: 1.18;
}

.about-story-copy > p:not(.storefront-eyebrow) {
  margin: 22px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.9;
}

.about-principles {
  padding-block: 82px 96px;
  border-top: 1px solid var(--store-line);
}

.principle-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--store-line);
}

.principle-grid article {
  min-height: 230px;
  padding: 26px 30px 30px 0;
}

.principle-grid article + article {
  padding-left: 30px;
  border-left: 1px solid var(--store-line);
}

.principle-grid span {
  color: var(--store-walnut);
  font-size: 10px;
  font-weight: 600;
}

.principle-grid h3 {
  margin: 30px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 30px;
  font-weight: 500;
}

.principle-grid p {
  max-width: 390px;
  margin: 16px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.85;
}

.about-room {
  position: relative;
  min-height: 640px;
  overflow: hidden;
  margin-bottom: 110px;
  color: var(--store-porcelain);
  isolation: isolate;
}

.about-room img {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.about-room::after {
  position: absolute;
  z-index: -1;
  inset: 0;
  background:
    linear-gradient(90deg, rgb(45 35 24 / 68%) 0%, rgb(45 35 24 / 16%) 58%, transparent 100%),
    linear-gradient(0deg, rgb(45 35 24 / 42%) 0%, transparent 45%);
  content: '';
}

.about-room-copy {
  display: flex;
  width: min(760px, 72%);
  min-height: 640px;
  padding: 68px 0 62px 52px;
  flex-direction: column;
  justify-content: flex-end;
}

.about-room-copy h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(44px, 4vw, 66px);
  font-weight: 500;
  line-height: 1.18;
}

.about-room-copy .storefront-eyebrow {
  color: rgb(251 248 244 / 68%);
}

.about-room-copy .storefront-text-link {
  align-self: flex-start;
  margin-top: 30px;
  color: var(--store-porcelain);
}

.about-closing {
  display: grid;
  grid-template-columns: minmax(480px, 1fr) auto;
  gap: 70px;
  align-items: end;
  padding-block: 84px 104px;
  border-top: 1px solid var(--store-line);
}

.about-closing h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(42px, 4vw, 62px);
  font-weight: 500;
  line-height: 1.18;
}

.about-closing-actions {
  display: flex;
  gap: 12px;
}

.about-signature {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  padding-bottom: 110px;
}

.about-signature img {
  width: min(620px, 60%);
  aspect-ratio: 16 / 8;
  object-fit: cover;
}

.about-signature p {
  margin: 0 0 4px;
  color: var(--store-ink-soft);
  font-size: 9px;
  letter-spacing: 0.12em;
}

@media (max-width: 1080px) {
  .about-hero-grid,
  .about-story,
  .about-closing {
    grid-template-columns: 1fr;
    gap: 38px;
  }

  .about-hero-note {
    max-width: 600px;
  }

  .principle-grid {
    grid-template-columns: 1fr;
  }

  .principle-grid article {
    min-height: auto;
    padding: 24px 0;
  }

  .principle-grid article + article {
    padding-left: 0;
    border-top: 1px solid var(--store-line);
    border-left: 0;
  }

  .about-room-copy {
    width: min(720px, 86%);
  }
}

@media (max-width: 760px) {
  .about-story,
  .about-principles {
    padding-block: 58px 70px;
  }

  .about-story-image img {
    aspect-ratio: 4 / 3;
  }

  .about-story-copy h2,
  .about-closing h2 {
    font-size: 39px;
  }

  .about-room {
    min-height: 590px;
    margin-inline: 20px;
    margin-bottom: 78px;
  }

  .about-room-copy {
    width: 100%;
    min-height: 590px;
    padding: 42px 22px 34px;
  }

  .about-room-copy h2 {
    font-size: 39px;
  }

  .about-closing {
    padding-block: 64px 78px;
  }

  .about-closing-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .about-signature {
    align-items: flex-start;
    flex-direction: column;
    padding-bottom: 82px;
  }

  .about-signature img {
    width: 100%;
  }
}
</style>
