<template>
  <div ref="pageRoot" class="philosophy-page">
    <section ref="hero" class="philosophy-hero" aria-labelledby="philosophy-title">
      <img :src="heroImage" alt="身穿深海蓝正装的男士站在城市办公空间" />
      <div class="hero-overlay"></div>
      <SiteHeader />

      <div class="hero-content section-frame">
        <p class="hero-kicker">BRAND PHILOSOPHY / 品牌理念</p>
        <h1 id="philosophy-title">
          穿得正确，
          <em>比穿得隆重更重要。</em>
        </h1>
        <div class="hero-bottom">
          <p>
            我们相信，正装不是临时披上的角色，而是让身体、场合与行动保持一致的日常工具。剪裁克制一点，选择就会更长久。
          </p>
          <div class="hero-actions">
            <router-link class="primary-link" to="/products">
              进入本季系列
              <ArrowUpRight :size="18" :stroke-width="1.6" />
            </router-link>
            <router-link class="secondary-link" to="/scenes/meeting">按场景浏览</router-link>
          </div>
        </div>
      </div>

      <div class="hero-seal" aria-hidden="true">
        <span>FORMAL WEAR</span>
        <strong>26</strong>
        <span>FOR THE WORKING DAY</span>
      </div>
    </section>

    <main>
      <section class="belief section-pad" aria-labelledby="belief-title">
        <div class="section-frame belief-grid">
          <div class="section-intro" data-reveal>
            <p class="section-label">我们的判断 / 01</p>
            <h2 id="belief-title">
              正装应该进入日常，
              <em>而不是只出现在少数时刻。</em>
            </h2>
          </div>
          <div class="belief-copy" data-reveal>
            <p>
              一件好的西装，不靠夸张的肩线吸引注意力。它让坐下、起身、提案和赴约都保持自然，让穿着者把注意力留给正在发生的事。
            </p>
            <p>
              因此我们不追逐短期趋势，而是围绕中国都市男性的真实工作节奏，持续整理版型、面料与场景之间的关系。
            </p>
          </div>
        </div>

        <div class="principle-list section-frame">
          <article v-for="principle in principles" :key="principle.index" data-reveal>
            <span>{{ principle.index }}</span>
            <h3>{{ principle.title }}</h3>
            <p>{{ principle.description }}</p>
          </article>
        </div>
      </section>

      <section class="craft" aria-labelledby="craft-title">
        <div class="craft-visual">
          <img :src="tailoringImage" alt="西装驳领、肩线与测量工具细节" />
          <div class="craft-caption">
            <span>STRUCTURE / MATERIAL</span>
            <p>结构与面料共同决定一件西装穿上之后的安静力量。</p>
          </div>
        </div>
        <div class="craft-copy section-frame">
          <p class="section-label light">剪裁与面料 / 02</p>
          <h2 id="craft-title">先让身体自然，<br />再让轮廓成立。</h2>
          <p>
            我们优先选择垂顺、耐穿的精纺羊毛与适合四季通勤的混纺面料；用半麻衬、自然肩和适度收腰保留活动空间，也让长时间穿着后的轮廓仍然清楚。
          </p>
          <dl>
            <div>
              <dt>肩线</dt>
              <dd>自然的肩部弧度，不靠垫肩制造距离感。</dd>
            </div>
            <div>
              <dt>结构</dt>
              <dd>胸前有支撑，活动时仍然轻，让衣服跟随身体。</dd>
            </div>
            <div>
              <dt>尺度</dt>
              <dd>在利落与舒适之间保留余地，适配真实工作日。</dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="service section-pad" aria-labelledby="service-title">
        <div class="section-frame service-grid">
          <div class="service-heading" data-reveal>
            <p class="section-label">长期服务 / 03</p>
            <h2 id="service-title">从选码到售后，<br />把不确定降到更低。</h2>
          </div>
          <div class="service-list" data-reveal>
            <article v-for="item in services" :key="item.title">
              <span>{{ item.index }}</span>
              <div>
                <h3>{{ item.title }}</h3>
                <p>{{ item.description }}</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section class="closing section-pad" aria-labelledby="philosophy-closing-title">
        <div class="section-frame closing-inner" data-reveal>
          <p class="section-label light">从一个工作日开始</p>
          <h2 id="philosophy-closing-title">找到适合你的正装分寸</h2>
          <p>从场景与版型开始收窄选择，再通过结构化尺码信息确认更接近日常习惯的尺码。</p>
          <div class="closing-actions">
            <router-link class="primary-link" to="/products">
              查看本季正装
              <ArrowUpRight :size="18" :stroke-width="1.6" />
            </router-link>
            <router-link class="secondary-link" to="/scenes/commute">查看通勤场景</router-link>
          </div>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import heroImage from '@/assets/images/home/home-hero-1600.webp'
import tailoringImage from '@/assets/images/home/home-tailoring-1600.webp'

gsap.registerPlugin(ScrollTrigger)

const pageRoot = ref(null)
const hero = ref(null)
let animationContext

const principles = [
  {
    index: '01',
    title: '合身，不紧绷',
    description: '给肩背与步态留下活动空间，让正装跟得上一天的工作，而不是要求身体迁就衣服。',
  },
  {
    index: '02',
    title: '克制，不单调',
    description: '通过颜色深浅、面料肌理和领型变化建立层次，不依赖醒目标识制造存在感。',
  },
  {
    index: '03',
    title: '长期，不将就',
    description: '优先选择可反复穿着、容易打理的结构与面料，让一件衣服真正进入日常衣橱。',
  },
]

const services = [
  {
    index: 'A',
    title: '真实尺码信息',
    description: '每件商品提供结构化测量值、建议身高体重与版型说明，不用猜测判断合身程度。',
  },
  {
    index: 'B',
    title: '场景化选择',
    description: '从通勤、正式会议和婚礼宴请进入，先明确场合，再比较颜色、面料与版型。',
  },
  {
    index: 'C',
    title: '完整售后记录',
    description: '订单、物流与售后进度可追踪，退款、退货和换货按统一规则处理。',
  },
]

onMounted(() => {
  if (!pageRoot.value) {
    return
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    return
  }

  animationContext = gsap.context(() => {
    gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('.philosophy-hero img', { scale: 1.08 }, { scale: 1, duration: 1.4 })
      .fromTo(
        '.hero-kicker, .philosophy-hero h1, .hero-bottom',
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 },
        '-=0.9',
      )
      .fromTo('.hero-seal', { opacity: 0 }, { opacity: 1, duration: 0.7 }, '-=0.3')

    gsap.utils.toArray('[data-reveal]').forEach((element, index) => {
      gsap.fromTo(
        element,
        { y: 38, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.78,
          delay: Math.min(index * 0.02, 0.12),
          scrollTrigger: {
            trigger: element,
            start: 'top 84%',
            once: true,
          },
        },
      )
    })

    gsap.fromTo(
      '.craft-visual img',
      { yPercent: -5, scale: 1.08 },
      {
        yPercent: 5,
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '.craft',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
        },
      },
    )
  }, pageRoot.value)

  requestAnimationFrame(() => ScrollTrigger.refresh())
})

onBeforeUnmount(() => {
  animationContext?.revert()
})
</script>

<style scoped>
.philosophy-page {
  --ink: #02173e;
  --ink-soft: #0a234d;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --muted: #5b6470;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.philosophy-page * {
  box-sizing: border-box;
}

.section-frame {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
}

.section-pad {
  padding-block: clamp(104px, 9vw, 150px);
}

.section-label {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  color: rgba(2, 23, 62, 0.62);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.18em;
}

.section-label::before {
  width: 42px;
  height: 1px;
  content: '';
  background: var(--orange);
}

.section-label.light {
  color: rgba(248, 246, 241, 0.72);
}

.philosophy-hero {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  color: var(--paper);
  background: var(--ink);
}

.philosophy-hero > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 53% 34%;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      90deg,
      rgba(1, 15, 40, 0.92) 0%,
      rgba(1, 15, 40, 0.54) 46%,
      rgba(1, 15, 40, 0.16) 80%
    ),
    linear-gradient(0deg, rgba(1, 15, 40, 0.82) 0%, transparent 50%);
}

.hero-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 100svh;
  padding-top: 160px;
  padding-bottom: clamp(54px, 5vw, 82px);
}

.hero-kicker {
  margin: 0 0 24px;
  color: #bfdbfe;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.16em;
}

.philosophy-hero h1 {
  max-width: 1280px;
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(64px, 7.6vw, 126px);
  font-weight: 600;
  line-height: 1.04;
  letter-spacing: 0;
}

.philosophy-hero h1 em {
  display: block;
  color: var(--orange);
  font-style: normal;
}

.hero-bottom {
  display: grid;
  grid-template-columns: minmax(0, 680px) auto;
  gap: 56px;
  align-items: end;
  justify-content: space-between;
  margin-top: 42px;
}

.hero-bottom > p {
  margin: 0;
  color: rgba(248, 246, 241, 0.82);
  font-size: 16px;
  line-height: 1.85;
}

.hero-actions,
.closing-actions {
  display: flex;
  align-items: center;
  gap: 22px;
}

.primary-link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  min-height: 54px;
  padding: 12px 15px 12px 24px;
  color: var(--ink);
  background: var(--paper);
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}

.primary-link svg {
  box-sizing: content-box;
  padding: 9px;
  color: #fff;
  background: var(--orange);
  border-radius: 50%;
}

.secondary-link {
  color: inherit;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  text-underline-offset: 5px;
}

.secondary-link:hover {
  text-decoration: underline;
}

.hero-seal {
  position: absolute;
  right: clamp(28px, 4vw, 68px);
  bottom: clamp(34px, 4vw, 72px);
  z-index: 2;
  display: grid;
  gap: 2px;
  justify-items: center;
  color: rgba(248, 246, 241, 0.74);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
}

.hero-seal strong {
  color: var(--orange);
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 34px;
  font-weight: 600;
}

.belief {
  background: var(--paper);
}

.belief-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.72fr);
  gap: clamp(60px, 9vw, 160px);
  align-items: end;
}

.section-intro h2,
.craft-copy h2,
.service-heading h2,
.closing h2 {
  margin: 28px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(48px, 5.2vw, 88px);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: 0;
}

.section-intro h2 em {
  display: block;
  color: #844500;
  font-style: normal;
}

.belief-copy {
  display: grid;
  gap: 20px;
}

.belief-copy p {
  margin: 0;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.9;
}

.principle-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: clamp(72px, 7vw, 118px);
  border-top: 1px solid rgba(2, 23, 62, 0.16);
}

.principle-list article {
  min-height: 300px;
  padding: 32px 34px 12px 0;
  border-right: 1px solid rgba(2, 23, 62, 0.16);
}

.principle-list article + article {
  padding-left: 34px;
}

.principle-list article:last-child {
  border-right: 0;
}

.principle-list span,
.service-list span {
  color: #844500;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

.principle-list h3 {
  margin: 72px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(28px, 2.4vw, 42px);
  font-weight: 600;
}

.principle-list p {
  max-width: 380px;
  margin: 18px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.8;
}

.craft {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  min-height: 880px;
  color: var(--paper);
  background: var(--ink);
}

.craft-visual {
  position: relative;
  min-height: 720px;
  overflow: hidden;
}

.craft-visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.craft-visual::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(0deg, rgba(1, 15, 40, 0.72), transparent 55%);
}

.craft-caption {
  position: absolute;
  right: 42px;
  bottom: 42px;
  left: 42px;
  z-index: 1;
}

.craft-caption span {
  color: #bfdbfe;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.12em;
}

.craft-caption p {
  max-width: 560px;
  margin: 12px 0 0;
  color: rgba(248, 246, 241, 0.84);
  font-size: 15px;
  line-height: 1.75;
}

.craft-copy {
  align-self: center;
  width: auto;
  padding-inline: clamp(48px, 7vw, 126px);
}

.craft-copy > p:not(.section-label) {
  max-width: 620px;
  margin: 30px 0 0;
  color: rgba(248, 246, 241, 0.76);
  font-size: 16px;
  line-height: 1.9;
}

.craft-copy dl {
  margin: 52px 0 0;
  border-top: 1px solid rgba(248, 246, 241, 0.2);
}

.craft-copy dl > div {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 24px;
  padding: 20px 0;
  border-bottom: 1px solid rgba(248, 246, 241, 0.2);
}

.craft-copy dt {
  color: var(--orange);
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 20px;
}

.craft-copy dd {
  margin: 0;
  color: rgba(248, 246, 241, 0.78);
  font-size: 14px;
  line-height: 1.7;
}

.service {
  background: var(--paper-deep);
}

.service-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(520px, 1.1fr);
  gap: clamp(64px, 9vw, 160px);
}

.service-heading h2 {
  font-size: clamp(48px, 5vw, 82px);
}

.service-list {
  border-top: 1px solid rgba(2, 23, 62, 0.16);
}

.service-list article {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  gap: 18px;
  padding: 28px 0;
  border-bottom: 1px solid rgba(2, 23, 62, 0.16);
}

.service-list h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 28px;
  font-weight: 600;
}

.service-list p {
  max-width: 600px;
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.75;
}

.closing {
  color: var(--paper);
  background: var(--ink);
}

.closing-inner {
  max-width: 1160px;
  text-align: center;
}

.closing .section-label {
  justify-content: center;
}

.closing h2 {
  font-size: clamp(56px, 6vw, 100px);
}

.closing-inner > p:not(.section-label) {
  max-width: 760px;
  margin: 26px auto 0;
  color: rgba(248, 246, 241, 0.78);
  font-size: 16px;
  line-height: 1.85;
}

.closing-actions {
  justify-content: center;
  margin-top: 38px;
}

.closing .primary-link {
  color: var(--ink);
}

@media (max-width: 1100px) {
  .hero-bottom,
  .belief-grid,
  .service-grid {
    grid-template-columns: 1fr;
  }

  .hero-seal {
    display: none;
  }

  .principle-list {
    grid-template-columns: 1fr;
  }

  .principle-list article,
  .principle-list article + article {
    min-height: 0;
    padding: 32px 0;
    border-right: 0;
    border-bottom: 1px solid rgba(2, 23, 62, 0.16);
  }

  .principle-list article:last-child {
    border-bottom: 0;
  }

  .principle-list h3 {
    margin-top: 26px;
  }

  .craft {
    grid-template-columns: 1fr;
  }

  .craft-visual {
    min-height: 620px;
  }

  .craft-copy {
    padding-block: 96px;
  }
}

@media (max-width: 900px) {
  .section-frame {
    width: calc(100% - 40px);
  }

  .hero-content {
    padding-top: 124px;
    padding-bottom: 42px;
  }

  .philosophy-hero h1 {
    font-size: clamp(48px, 13vw, 68px);
  }

  .hero-bottom {
    gap: 28px;
    margin-top: 30px;
  }

  .hero-bottom > p,
  .belief-copy p,
  .craft-copy > p:not(.section-label),
  .closing-inner > p:not(.section-label) {
    font-size: 14px;
  }

  .hero-actions,
  .closing-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .craft-visual {
    min-height: 500px;
  }

  .craft-caption {
    right: 20px;
    bottom: 24px;
    left: 20px;
  }

  .craft-copy {
    padding: 74px 20px;
  }

  .craft-copy dl > div {
    grid-template-columns: 72px 1fr;
    gap: 16px;
  }

  .service-grid {
    gap: 48px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .philosophy-page *,
  .philosophy-page *::before,
  .philosophy-page *::after {
    scroll-behavior: auto !important;
  }
}
</style>
