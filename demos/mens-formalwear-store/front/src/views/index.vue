<template>
  <div ref="homePage" class="home-page">
    <div class="hero-shell">
      <section ref="heroStage" class="hero-stage" aria-labelledby="home-title">
        <div ref="heroMedia" class="hero-media">
          <img :src="homeHeroImage" alt="一位身着深海蓝双排扣西装的职场男士站在清晨办公空间" />
        </div>
        <div class="hero-shade"></div>

        <SiteHeader />

        <div class="hero-inner">
          <div class="hero-edition" aria-hidden="true">
            <span>SEASON 26</span>
            <i></i>
            <span>城市正装提案</span>
          </div>

          <div ref="heroCopy" class="hero-copy">
            <p class="eyebrow"><span></span>都市商务正装</p>
            <h1 id="home-title">
              {{ heroHeadline }}
              <em>{{ heroAccent }}</em>
            </h1>
            <p class="hero-description">
              {{ heroDescription }}
            </p>
            <div class="hero-actions">
              <router-link class="button button-light" to="/products">
                <span>探索本季正装</span>
                <ArrowUpRight :size="18" :stroke-width="1.6" />
              </router-link>
              <router-link class="text-link" to="/scenes/meeting">查看场景指南</router-link>
            </div>
          </div>
        </div>

        <div ref="sceneRail" class="scene-rail" aria-label="场景快捷入口">
          <router-link v-for="scene in heroScenes" :key="scene.code" :to="scene.to">
            <b>{{ scene.code }}</b>
            <span>{{ scene.title }}</span>
            <small>{{ scene.description }}</small>
          </router-link>
        </div>

        <p class="hero-index" aria-hidden="true">TAILORING FOR THE WORKING DAY</p>
      </section>
    </div>

    <section class="manifesto section-pad" aria-labelledby="manifesto-title">
      <div class="section-frame">
        <div class="manifesto-intro" data-reveal>
          <p class="section-label">正装，不止一个场合</p>
          <h2 id="manifesto-title">
            {{ manifestoHeadline }}
            <em>{{ manifestoAccent }}</em>
          </h2>
        </div>

        <div class="manifesto-list" data-reveal>
          <article v-for="item in principles" :key="item.index">
            <span>{{ item.index }}</span>
            <div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
            </div>
            <i aria-hidden="true"></i>
          </article>
        </div>
      </div>
    </section>

    <section id="scenes" class="scene-story" aria-labelledby="scene-title">
      <img :src="scenesImage" alt="同一位男士身穿深海蓝西装，分别出现在通勤、会议与婚礼宴请场景" />
      <div class="scene-story-shade"></div>
      <div class="scene-story-inner">
        <div class="scene-heading" data-reveal>
          <p class="section-label light">场景指南</p>
          <h2 id="scene-title">{{ sceneHeadline }}</h2>
          <p>
            正装不改变你是谁，只帮助你在不同场合里表达得恰如其分。选择场景，找到这一天更适合的穿法。
          </p>
          <router-link class="button button-light" to="/scenes/meeting">
            <span>按场景浏览</span>
            <ArrowUpRight :size="18" :stroke-width="1.6" />
          </router-link>
        </div>
      </div>

      <div class="scene-index" data-reveal>
        <router-link v-for="scene in storyScenes" :key="scene.name" :to="scene.to">
          <time>{{ scene.time }}</time>
          <span>{{ scene.name }}</span>
          <small>{{ scene.note }}</small>
        </router-link>
      </div>
    </section>

    <section id="tailoring" class="tailoring section-pad" aria-labelledby="tailoring-title">
      <div class="tailoring-grid section-frame">
        <figure class="tailoring-figure" data-reveal>
          <div class="image-mask">
            <img :src="tailoringImage" alt="深海蓝羊毛西装的驳领、肩线和手工测量工具" />
          </div>
          <figcaption>
            <span>剪裁说明 / 01</span>
            <p>半麻衬、自然肩与手工驳领共同决定西装的稳定轮廓。</p>
          </figcaption>
        </figure>

        <div class="tailoring-copy" data-reveal>
          <p class="section-label">剪裁与面料</p>
          <h2 id="tailoring-title">
            {{ tailoringHeadline }}
            <em>{{ tailoringAccent }}</em>
          </h2>
          <p class="tailoring-lead">
            一套正装的分寸，先由面料决定，再由结构完成。羊毛的垂坠、肩线的弧度、驳领的宽度，共同构成穿上之后的安静力量。
          </p>

          <div class="spec-list">
            <div v-for="spec in specifications" :key="spec.code">
              <span>{{ spec.code }}</span>
              <b>{{ spec.title }}</b>
              <p>{{ spec.detail }}</p>
            </div>
          </div>

          <router-link class="text-link dark-link" to="/philosophy">阅读品牌理念</router-link>
        </div>
      </div>
    </section>

    <section id="collection" class="collection section-pad" aria-labelledby="collection-title">
      <div class="section-frame">
        <header class="collection-heading" data-reveal>
          <div>
            <p class="section-label">本季精选</p>
            <h2 id="collection-title">{{ collectionTitle }}</h2>
          </div>
          <p>从通勤、会议到宴请，按场合选择更合适的单品。所有搭配以成衣现售为准。</p>
        </header>

        <div class="product-grid">
          <article
            v-for="(product, index) in products"
            :key="product.name"
            class="product-item"
            data-reveal
          >
            <router-link
              class="product-image"
              :to="`/products/${product.id}`"
              :aria-label="`查看${product.name}`"
            >
              <img
                :src="product.image"
                :alt="product.alt"
                :style="{ objectPosition: product.position }"
              />
              <span>0{{ index + 1 }}</span>
            </router-link>
            <div class="product-info">
              <div>
                <p>{{ product.category }}</p>
                <h3>{{ product.name }}</h3>
              </div>
              <span>{{ product.price }}</span>
            </div>
            <p class="product-note">{{ product.note }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="closing section-pad" aria-labelledby="closing-title">
      <div class="closing-inner section-frame" data-reveal>
        <div class="closing-copy">
          <p class="section-label light">为今天，也为每一个重要时刻</p>
          <h2 id="closing-title">找到你的正装分寸</h2>
          <p>
            查看结构化尺码说明，或把身高、体重和穿着偏好告诉我们，获得更接近日常习惯的尺码建议。
          </p>
          <div class="closing-actions">
            <router-link class="button button-orange" to="/products">
              <span>开始挑选</span>
              <ArrowUpRight :size="18" :stroke-width="1.6" />
            </router-link>
          </div>
        </div>

        <aside class="closing-guide" aria-label="尺码指南">
          <p>FIT GUIDE / 尺码建议</p>
          <ol>
            <li>
              <span>01</span>
              <div>
                <strong>填写身高体重</strong>
                <small>输入身高、体重与日常穿着偏好</small>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>查看建议与库存</strong>
                <small>比较主要建议、备选尺码和当前库存</small>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>由你确认尺码</strong>
                <small>建议不会自动选中商品，最终选择仍由你决定</small>
              </div>
            </li>
          </ol>
          <router-link :to="{ path: '/products/1', query: { tab: 'size' }, hash: '#size-guide' }">
            查看尺码说明
            <ArrowUpRight :size="16" :stroke-width="1.6" />
          </router-link>
        </aside>
      </div>
    </section>

    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { getPublicProductsByIds } from '@/api/catalog/products'
import { getHomeContent } from '@/api/marketing/content'
import heroImage from '@/assets/images/home/home-hero-1600.webp'
import scenesImage from '@/assets/images/home/home-scenes-1600.webp'
import tailoringImage from '@/assets/images/home/home-tailoring-1600.webp'

gsap.registerPlugin(ScrollTrigger)

const homePage = ref(null)
const heroStage = ref(null)
const heroMedia = ref(null)
const heroCopy = ref(null)
const sceneRail = ref(null)
const homeEditorial = ref({})
const homeHeroImage = ref(heroImage)

let animationContext

const heroHeadline = computed(() => homeValue('HERO_TITLE', 'title', '把一天'))
const heroAccent = computed(() => homeValue('HERO_TITLE', 'subtitle', '穿在身上'))
const heroDescription = computed(() =>
  homeValue(
    'HERO_DESCRIPTION',
    'summary',
    '从清晨的第一场会议，到傍晚的重要宴请。用剪裁、面料与分寸，让每一套正装自然进入你的生活。',
  ),
)
const manifestoHeadline = computed(() =>
  homeValue('MANIFESTO_TITLE', 'title', '不是为了一次亮相，'),
)
const manifestoAccent = computed(() =>
  homeValue('MANIFESTO_TITLE', 'subtitle', '而是每天穿得正确。'),
)
const sceneHeadline = computed(() => homeValue('SCENE_TITLE', 'title', '一天三幕，分寸各不相同。'))
const tailoringHeadline = computed(() => homeValue('TAILORING_TITLE', 'title', '一分一寸，'))
const tailoringAccent = computed(() => homeValue('TAILORING_TITLE', 'subtitle', '都为了穿得自然。'))
const collectionTitle = computed(() => homeValue('COLLECTION_TITLE', 'title', '进入工作日衣橱'))

const heroScenes = [
  { code: '01', title: '商务通勤', description: '克制而利落', to: '/scenes/commute' },
  { code: '02', title: '正式会议', description: '稳定而清晰', to: '/scenes/meeting' },
  { code: '03', title: '婚礼宴请', description: '从容而有礼', to: '/scenes/wedding' },
]

const principles = [
  {
    index: '01',
    title: '剪裁',
    description: '让肩线、胸线与步态保持稳定，坐下和起身都自然。',
  },
  {
    index: '02',
    title: '面料',
    description: '在会议室冷光与宴会暖光之间，保留清爽而细腻的光泽。',
  },
  {
    index: '03',
    title: '场景',
    description: '一套衣服完成一天的身份切换，不需要反复更换风格。',
  },
]

const storyScenes = [
  { time: '07:40', name: '清晨通勤', note: '城市步行 / 地铁', to: '/scenes/commute' },
  { time: '10:30', name: '正式会议', note: '提案 / 商务会面', to: '/scenes/meeting' },
  { time: '18:30', name: '婚礼宴请', note: '晚宴 / 庆典', to: '/scenes/wedding' },
]

const specifications = [
  {
    code: '01 / 面料',
    title: '高支精纺羊毛',
    detail: '细密、垂顺，长时间穿着仍保持平整。',
  },
  {
    code: '02 / 结构',
    title: '半麻衬与自然肩',
    detail: '让胸前有支撑，肩部却不显生硬。',
  },
  {
    code: '03 / 版型',
    title: '适合日常的合身尺度',
    detail: '留出活动空间，同时保持利落轮廓。',
  },
]

const products = ref([
  {
    id: '1',
    name: '午夜蓝双排扣套装',
    category: '正式会议',
    price: '¥2,880',
    note: '深海军蓝 / 半麻衬 / 标准版型',
    image: heroImage,
    alt: '职场男士穿着午夜蓝双排扣西装',
    position: '54% 38%',
  },
  {
    id: '2',
    name: '石墨灰商务单西',
    category: '商务通勤',
    price: '¥1,680',
    note: '精纺羊毛 / 自然肩 / 两粒扣',
    image: tailoringImage,
    alt: '石墨灰羊毛西装的驳领与手工细节',
    position: '58% 48%',
  },
  {
    id: '3',
    name: '深蓝宴请三件套',
    category: '婚礼宴请',
    price: '¥3,280',
    note: '深海蓝 / 马甲套装 / 修身版型',
    image: scenesImage,
    alt: '男士在婚礼宴请场景穿着深蓝三件套',
    position: '87% 48%',
  },
])

onMounted(async () => {
  if (!homePage.value) {
    return
  }

  await loadHomeEditorial()

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  animationContext = gsap.context(() => {
    if (reduceMotion) {
      return
    }

    gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('.site-header-bar', { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 })
      .fromTo(
        '.hero-copy .eyebrow, .hero-copy h1, .hero-description, .hero-actions',
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.09 },
        '-=0.3',
      )
      .fromTo(
        '.scene-rail a',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.07 },
        '-=0.4',
      )

    const heroTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: '.hero-shell',
        start: 'top top',
        end: '+=78%',
        scrub: 1,
        pin: heroStage.value,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    })

    heroTimeline
      .to(heroMedia.value, { scale: 1.12, ease: 'none' }, 0)
      .to(heroCopy.value, { y: -74, opacity: 0, ease: 'none' }, 0)
      .to(sceneRail.value, { y: 42, opacity: 0, ease: 'none' }, 0)

    gsap.utils.toArray('[data-reveal]').forEach((element, index) => {
      const isImage = element.classList.contains('tailoring-figure')
      gsap.fromTo(
        element,
        {
          y: isImage ? 46 : 34,
          opacity: 0,
          scale: isImage ? 0.985 : 1,
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: isImage ? 0.95 : 0.78,
          delay: Math.min(index * 0.02, 0.12),
          ease: 'power3.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 84%',
            once: true,
          },
        },
      )
    })

    gsap.fromTo(
      '.tailoring-figure img',
      { scale: 1.08 },
      {
        scale: 1,
        ease: 'power3.out',
        duration: 1.1,
        scrollTrigger: {
          trigger: '.tailoring-figure',
          start: 'top 78%',
          once: true,
        },
      },
    )

    gsap.fromTo(
      '.product-image img',
      { scale: 1.06 },
      {
        scale: 1,
        duration: 1.1,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.product-grid',
          start: 'top 82%',
          once: true,
        },
      },
    )
  }, homePage.value)

  requestAnimationFrame(() => ScrollTrigger.refresh())
})

onBeforeUnmount(() => {
  animationContext?.revert()
})

async function loadHomeEditorial() {
  try {
    const rows = await getHomeContent()
    homeEditorial.value = Object.fromEntries(
      rows.filter((item) => item.positionCode).map((item) => [item.positionCode, item]),
    )
    const heroCover = homeEditorial.value.HERO_IMAGE?.coverUrl
    if (heroCover) {
      homeHeroImage.value = heroCover
    }
    const collectionProductIds = homeEditorial.value.COLLECTION_TITLE?.productIds || []
    if (collectionProductIds.length) {
      try {
        const rows = await getPublicProductsByIds(collectionProductIds)
        if (rows.length) {
          products.value = rows.slice(0, 3).map(normalizeHomeProduct)
        }
      } catch {
        // Keep the approved static product fallback when content products fail.
      }
    }
  } catch {
    homeEditorial.value = {}
  }
}

function homeValue(positionCode, field, fallback) {
  return homeEditorial.value[positionCode]?.[field] || fallback
}

function normalizeHomeProduct(product, index) {
  const fallbackImages = [heroImage, tailoringImage, scenesImage]
  return {
    id: String(product.id),
    name: product.name,
    category: product.sceneNames?.[0] || product.categoryName,
    price: `¥${Number(product.minPrice || 0).toLocaleString('zh-CN')}`,
    note: [product.fabricName, product.fitName].filter(Boolean).join(' / '),
    image: product.mainImage || fallbackImages[index % fallbackImages.length],
    alt: product.name,
    position: 'center center',
  }
}
</script>

<style scoped>
.home-page {
  --ink: #02173e;
  --ink-soft: #0a234d;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --electric: #01249b;
  --orange: #f99418;
  --green: #2f7a54;
  --muted: #6d7480;
  --line: rgba(2, 23, 62, 0.14);
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.home-page * {
  box-sizing: border-box;
}

.home-page a {
  color: inherit;
  text-decoration: none;
}

.home-page button {
  color: inherit;
}

.section-frame {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
}

.section-pad {
  padding-block: clamp(104px, 9.2vw, 152px);
}

.section-label {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  color: rgba(2, 23, 62, 0.58);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.2em;
}

.section-label::before {
  width: 42px;
  height: 1px;
  content: '';
  background: var(--orange);
}

.section-label.light {
  color: rgba(248, 246, 241, 0.62);
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  min-height: 54px;
  padding: 12px 15px 12px 24px;
  border: 0;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms ease,
    color 180ms ease;
}

.button svg {
  box-sizing: content-box;
  padding: 9px;
  border-radius: 50%;
}

.button-light {
  color: var(--ink) !important;
  background: var(--paper);
}

.button-light svg {
  color: #fff;
  background: var(--orange);
}

.button-orange {
  color: var(--ink) !important;
  background: var(--orange);
}

.button-orange svg {
  color: var(--ink);
  background: rgba(255, 255, 255, 0.52);
}

.button:hover {
  transform: translateY(-2px);
}

.button:active {
  transform: scale(0.975);
}

.text-link {
  padding-bottom: 7px;
  color: rgba(248, 246, 241, 0.82) !important;
  font-size: 13px;
  border-bottom: 1px solid rgba(248, 246, 241, 0.28);
  transition:
    color 180ms ease,
    border-color 180ms ease;
}

.text-link:hover {
  color: #fff !important;
  border-color: var(--orange);
}

.dark-link {
  color: var(--ink) !important;
  border-color: rgba(2, 23, 62, 0.28);
}

.light-link {
  color: rgba(248, 246, 241, 0.76) !important;
}

.hero-shell {
  position: relative;
  height: 178vh;
  background: var(--ink);
}

.hero-stage {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 760px;
  overflow: hidden;
  color: var(--paper);
  background: var(--ink);
}

.hero-media {
  position: absolute;
  inset: 0;
  transform-origin: 48% 46%;
}

.hero-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  filter: saturate(0.85) contrast(1.02);
}

.hero-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      180deg,
      rgba(2, 18, 46, 0.45),
      transparent 23%,
      transparent 68%,
      rgba(2, 18, 46, 0.66)
    ),
    linear-gradient(90deg, transparent 0 54%, rgba(2, 23, 62, 0.85) 84%, var(--ink) 100%);
}

.hero-nav {
  position: absolute;
  z-index: 6;
  top: clamp(22px, 2.2vw, 38px);
  left: 50%;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  width: min(1680px, calc(100% - clamp(40px, 6vw, 128px)));
  min-height: 72px;
  padding: 9px 12px 9px 26px;
  color: var(--ink);
  background: rgba(255, 255, 255, 0.94);
  border-radius: 999px;
  box-shadow: 0 16px 42px rgba(1, 15, 40, 0.14);
  transform: translateX(-50%);
  backdrop-filter: blur(18px);
}

.wordmark {
  display: flex;
  align-items: baseline;
  gap: 10px;
  white-space: nowrap;
}

.wordmark span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.wordmark small {
  color: rgba(2, 23, 62, 0.48);
  font-size: 11px;
  letter-spacing: 0.18em;
}

.desktop-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(22px, 2vw, 38px);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.desktop-nav a {
  transition: color 180ms ease;
}

.desktop-nav a:hover {
  color: var(--orange);
}

.nav-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-button,
.mobile-menu-button {
  display: grid;
  width: 44px;
  height: 44px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  place-items: center;
}

.home-page .bag-button {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 0 14px 0 19px;
  color: #fff;
  background: var(--ink);
  border: 0;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.bag-button i {
  display: grid;
  width: 20px;
  height: 20px;
  color: var(--ink);
  background: var(--orange);
  border-radius: 50%;
  font-size: 11px;
  font-style: normal;
  place-items: center;
}

.mobile-menu-button {
  display: none;
}

.hero-inner {
  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(430px, 0.95fr);
  align-items: center;
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  height: 100%;
  margin-inline: auto;
  padding-top: 60px;
}

.hero-edition {
  align-self: end;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 13px;
  padding-bottom: 138px;
  color: rgba(248, 246, 241, 0.55);
  font-size: 11px;
  letter-spacing: 0.2em;
  writing-mode: vertical-rl;
}

.hero-edition i {
  width: 1px;
  height: 62px;
  background: rgba(248, 246, 241, 0.32);
}

.hero-copy {
  align-self: center;
  justify-self: end;
  max-width: 630px;
  padding-top: 56px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 13px;
  margin: 0 0 27px;
  color: rgba(248, 246, 241, 0.68);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.22em;
}

.eyebrow span {
  width: 44px;
  height: 1px;
  background: var(--orange);
}

.hero-copy h1 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif SC', serif;
  font-size: clamp(72px, 6.1vw, 140px);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.075em;
  text-wrap: balance;
}

.hero-copy h1 em {
  display: block;
  margin-left: clamp(24px, 3vw, 72px);
  color: transparent;
  font-style: normal;
  -webkit-text-stroke: 1px rgba(248, 246, 241, 0.78);
}

.hero-description {
  max-width: 460px;
  margin: clamp(26px, 2.2vw, 38px) 0 0 auto;
  color: rgba(248, 246, 241, 0.7);
  font-size: clamp(15px, 0.95vw, 17px);
  line-height: 1.9;
  letter-spacing: 0.02em;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 28px;
  margin-top: 38px;
  padding-left: clamp(0px, 6vw, 146px);
}

.scene-rail {
  position: absolute;
  z-index: 4;
  right: clamp(36px, 5vw, 94px);
  bottom: 28px;
  display: grid;
  grid-template-columns: repeat(3, minmax(170px, 210px));
  border-top: 1px solid rgba(248, 246, 241, 0.2);
}

.scene-rail a {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 16px;
  min-height: 86px;
  padding: 18px 22px 16px;
  color: rgba(248, 246, 241, 0.72);
  border-left: 1px solid rgba(248, 246, 241, 0.2);
  transition:
    color 180ms ease,
    background-color 180ms ease;
}

.scene-rail a:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.05);
}

.scene-rail b {
  color: var(--orange);
  font-family: 'Bodoni 72', 'Didot', serif;
  font-size: 13px;
  font-weight: 400;
}

.scene-rail span {
  display: block;
  margin-bottom: 5px;
  color: #fff;
  font-size: 12px;
}

.scene-rail small {
  grid-column: 2;
  color: rgba(248, 246, 241, 0.44);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.hero-index {
  position: absolute;
  z-index: 3;
  top: 190px;
  right: 25px;
  margin: 0;
  color: rgba(248, 246, 241, 0.32);
  font-size: 11px;
  letter-spacing: 0.28em;
  writing-mode: vertical-rl;
}

.manifesto {
  background: var(--paper);
}

.manifesto .section-frame {
  display: grid;
  grid-template-columns: minmax(320px, 0.85fr) minmax(520px, 1.15fr);
  gap: clamp(70px, 9vw, 160px);
  align-items: start;
}

.manifesto-intro h2,
.tailoring-copy h2,
.collection-heading h2,
.closing h2 {
  margin: 30px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(48px, 4.2vw, 82px);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.055em;
}

.manifesto-intro h2 {
  max-width: 650px;
  font-size: clamp(46px, 3.05vw, 66px);
  line-height: 1.24;
  text-wrap: balance;
}

.manifesto-intro h2 em,
.tailoring-copy h2 em {
  display: block;
  color: var(--electric);
  font-style: normal;
}

.manifesto-list {
  padding-top: 46px;
}

.manifesto-list article {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) 10px;
  gap: 24px;
  align-items: start;
  padding: 30px 0;
  border-top: 1px solid var(--line);
}

.manifesto-list article:last-child {
  border-bottom: 1px solid var(--line);
}

.manifesto-list article > span {
  color: var(--orange);
  font-family: 'Bodoni 72', 'Didot', serif;
  font-size: 17px;
}

.manifesto-list h3 {
  margin: 0 0 10px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 25px;
  font-weight: 600;
}

.manifesto-list p {
  max-width: 520px;
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.8;
}

.manifesto-list article > i {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  background: var(--ink);
  border-radius: 50%;
  transition:
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 220ms ease;
}

.manifesto-list article:hover > i {
  background: var(--orange);
  transform: scale(1.55);
}

.scene-story {
  position: relative;
  min-height: min(920px, 92vh);
  overflow: hidden;
  color: var(--paper);
  background: var(--ink);
}

.scene-story > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.74) contrast(1.03);
}

.scene-story-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(5, 13, 24, 0.9), rgba(5, 13, 24, 0.3) 52%, rgba(5, 13, 24, 0.55)),
    linear-gradient(180deg, rgba(5, 13, 24, 0.36), transparent 32%, rgba(5, 13, 24, 0.76));
}

.scene-story-inner {
  position: relative;
  z-index: 2;
  width: 100%;
  min-height: min(920px, 92vh);
  margin-inline: 0;
  padding: clamp(76px, 7vw, 116px) clamp(30px, 5vw, 96px) 192px;
}

.scene-heading {
  max-width: 720px;
}

.scene-heading h2 {
  margin: 29px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(58px, 5.5vw, 108px);
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.075em;
}

.scene-heading > p:not(.section-label) {
  max-width: 500px;
  margin: 28px 0 0;
  color: rgba(248, 246, 241, 0.7);
  font-size: 15px;
  line-height: 1.85;
}

.scene-heading .button {
  margin-top: 34px;
}

.scene-index {
  position: absolute;
  z-index: 3;
  right: 0;
  bottom: 0;
  left: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  width: 100%;
  border-top: 1px solid rgba(248, 246, 241, 0.24);
  background: linear-gradient(180deg, rgba(5, 13, 24, 0.04), rgba(5, 13, 24, 0.56));
}

.scene-index a {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 20px;
  padding: 22px clamp(26px, 3.6vw, 64px) 18px;
  border-left: 1px solid rgba(248, 246, 241, 0.24);
  transition:
    color 180ms ease,
    background-color 180ms ease;
}

.scene-index a:hover {
  background: rgba(255, 255, 255, 0.06);
}

.scene-index time {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.scene-index span {
  display: block;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 18px;
}

.scene-index small {
  grid-column: 2;
  color: rgba(248, 246, 241, 0.48);
  font-size: 11px;
  letter-spacing: 0.06em;
}

.tailoring {
  background: var(--paper-deep);
}

.tailoring-grid {
  display: grid;
  grid-template-columns: minmax(440px, 1.08fr) minmax(420px, 0.92fr);
  gap: clamp(70px, 8vw, 144px);
  align-items: center;
}

.tailoring-figure {
  margin: 0;
}

.image-mask {
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #dad7cf;
}

.image-mask img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 55% center;
}

.tailoring-figure figcaption {
  display: grid;
  grid-template-columns: 142px 1fr;
  gap: 28px;
  padding-top: 18px;
  color: rgba(2, 23, 62, 0.52);
  font-size: 11px;
  line-height: 1.7;
  border-top: 1px solid var(--line);
}

.tailoring-figure figcaption span {
  font-family: 'SFMono-Regular', Consolas, monospace;
  letter-spacing: 0.08em;
}

.tailoring-figure figcaption p {
  margin: 0;
}

.tailoring-lead {
  max-width: 520px;
  margin: 30px 0 0;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.85;
}

.spec-list {
  margin-top: 44px;
}

.spec-list > div {
  display: grid;
  grid-template-columns: 118px 1fr;
  gap: 9px 24px;
  padding: 22px 0;
  border-top: 1px solid var(--line);
}

.spec-list > div:last-child {
  border-bottom: 1px solid var(--line);
}

.spec-list span {
  grid-row: 1 / 3;
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.spec-list b {
  font-size: 15px;
  font-weight: 600;
}

.spec-list p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.spec-list + .text-link {
  display: inline-block;
  margin-top: 32px;
}

.collection {
  background: #f3f1ec;
}

.collection-heading {
  display: grid;
  grid-template-columns: 1fr minmax(320px, 0.62fr);
  gap: 80px;
  align-items: end;
}

.collection-heading h2 {
  margin-top: 24px;
}

.collection-heading > p {
  max-width: 430px;
  margin: 0 0 8px auto;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.8;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(26px, 2.8vw, 52px);
  margin-top: clamp(56px, 5vw, 84px);
}

.product-item {
  min-width: 0;
}

.product-image {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #d9d7d1;
}

.product-image::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(180deg, transparent 62%, rgba(2, 18, 46, 0.26));
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.product-image:hover img {
  transform: scale(1.035);
}

.product-image > span {
  position: absolute;
  z-index: 2;
  top: 18px;
  left: 18px;
  display: grid;
  width: 32px;
  height: 32px;
  color: var(--ink);
  background: rgba(248, 246, 241, 0.88);
  border-radius: 50%;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  place-items: center;
}

.product-info {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 20px 0 12px;
  border-bottom: 1px solid var(--line);
}

.product-info p {
  margin: 0 0 7px;
  color: var(--orange);
  font-size: 11px;
  letter-spacing: 0.12em;
}

.product-info h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(19px, 1.4vw, 26px);
  font-weight: 600;
}

.product-info > span {
  padding-top: 19px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  white-space: nowrap;
}

.product-note {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.04em;
}

.closing {
  color: var(--paper);
  background: var(--ink);
}

.closing-inner {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(360px, 0.65fr);
  gap: clamp(64px, 8vw, 150px);
  align-items: end;
  min-height: 520px;
  padding-block: clamp(72px, 7vw, 112px);
}

.closing h2 {
  max-width: 1000px;
  font-size: clamp(64px, 6.5vw, 126px);
  line-height: 0.98;
}

.closing-copy > p:not(.section-label) {
  max-width: 540px;
  margin: 32px 0 0;
  color: rgba(248, 246, 241, 0.64);
  font-size: 15px;
  line-height: 1.85;
}

.closing-actions {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-top: 38px;
}

.closing-guide {
  padding: 24px 0 2px 30px;
  border-left: 1px solid rgba(248, 246, 241, 0.22);
}

.closing-guide > p {
  margin: 0;
  color: rgba(248, 246, 241, 0.62);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
}

.closing-guide ol {
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}

.closing-guide li {
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 13px;
  padding: 17px 0;
  border-top: 1px solid rgba(248, 246, 241, 0.14);
}

.closing-guide li > span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
}

.closing-guide li strong,
.closing-guide li small {
  display: block;
}

.closing-guide li strong {
  color: #fff;
  font-size: 14px;
}

.closing-guide li small {
  margin-top: 5px;
  color: rgba(248, 246, 241, 0.62);
  font-size: 12px;
  line-height: 1.6;
}

.closing-guide > a {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding-bottom: 5px;
  color: #fff;
  border-bottom: 1px solid rgba(248, 246, 241, 0.42);
  font-size: 12px;
  text-decoration: none;
}

.mobile-menu {
  position: fixed;
  z-index: 30;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 28px 24px 36px;
  color: var(--paper);
  background: var(--ink);
}

.mobile-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 26px;
  border-bottom: 1px solid rgba(248, 246, 241, 0.2);
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 20px;
}

.mobile-menu-head button {
  display: grid;
  width: 42px;
  height: 42px;
  padding: 0;
  color: var(--paper);
  background: transparent;
  border: 1px solid rgba(248, 246, 241, 0.2);
  border-radius: 50%;
  place-items: center;
}

.mobile-menu nav {
  display: flex;
  flex-direction: column;
  margin-top: 42px;
}

.mobile-menu nav a {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 18px;
  align-items: center;
  padding: 19px 0;
  border-bottom: 1px solid rgba(248, 246, 241, 0.16);
}

.mobile-menu nav small {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
}

.mobile-menu nav span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(28px, 8vw, 42px);
}

.home-page .mobile-bag {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 52px;
  margin-top: auto;
  color: var(--ink);
  background: var(--paper);
  border: 0;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity 220ms ease,
    transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-16px);
}

.menu-leave-active {
  transition-duration: 160ms;
}

@media (max-width: 1180px) {
  .desktop-nav {
    gap: 18px;
  }

  .desktop-nav a:nth-child(4) {
    display: none;
  }

  .hero-inner {
    grid-template-columns: minmax(0, 0.85fr) minmax(400px, 1.15fr);
  }

  .hero-copy h1 {
    font-size: clamp(64px, 7vw, 94px);
  }

  .scene-rail {
    left: clamp(36px, 5vw, 94px);
    grid-template-columns: repeat(3, 1fr);
  }

  .scene-rail a {
    min-width: 0;
  }

  .manifesto .section-frame,
  .tailoring-grid {
    gap: 58px;
  }
}

@media (max-width: 900px) {
  .section-frame {
    width: calc(100% - 40px);
  }

  .section-pad {
    padding-block: 84px;
  }

  .hero-shell {
    height: auto;
  }

  .hero-stage {
    height: 100svh;
    min-height: 680px;
  }

  .hero-media img {
    object-position: 48% center;
  }

  .hero-shade {
    background:
      linear-gradient(
        180deg,
        rgba(2, 18, 46, 0.42),
        transparent 26%,
        rgba(2, 18, 46, 0.36) 50%,
        rgba(2, 18, 46, 0.92) 100%
      ),
      linear-gradient(90deg, rgba(2, 18, 46, 0.24), transparent 65%);
  }

  .hero-nav {
    top: 16px;
    width: calc(100% - 28px);
    min-height: 62px;
    padding: 8px 8px 8px 18px;
  }

  .wordmark span {
    font-size: 21px;
  }

  .wordmark small,
  .desktop-nav,
  .icon-button,
  .bag-button {
    display: none;
  }

  .mobile-menu-button {
    display: grid;
  }

  .hero-inner {
    display: flex;
    align-items: flex-end;
    width: calc(100% - 40px);
    padding: 0 0 48px;
  }

  .hero-edition {
    display: none;
  }

  .hero-copy {
    width: 100%;
    max-width: none;
    padding: 0;
  }

  .eyebrow {
    margin-bottom: 20px;
  }

  .hero-copy h1 {
    font-size: clamp(54px, 15vw, 82px);
    line-height: 1.02;
  }

  .hero-copy h1 em {
    margin-left: 22px;
  }

  .hero-description {
    margin-left: 0;
    font-size: 14px;
    line-height: 1.75;
  }

  .hero-actions {
    gap: 20px;
    margin-top: 26px;
    padding-left: 0;
  }

  .scene-rail,
  .hero-index {
    display: none;
  }

  .manifesto .section-frame,
  .tailoring-grid,
  .collection-heading {
    grid-template-columns: 1fr;
    gap: 42px;
  }

  .manifesto-intro h2,
  .tailoring-copy h2,
  .collection-heading h2 {
    font-size: clamp(40px, 11vw, 58px);
  }

  .manifesto-list {
    padding-top: 0;
  }

  .manifesto-list article {
    grid-template-columns: 40px minmax(0, 1fr) 8px;
    gap: 16px;
  }

  .scene-story,
  .scene-story-inner {
    min-height: 820px;
  }

  .scene-story-inner {
    width: 100%;
    padding: 76px 20px 290px;
  }

  .scene-story > img {
    object-position: 50% center;
  }

  .scene-heading h2 {
    font-size: clamp(44px, 12vw, 70px);
  }

  .scene-index {
    grid-template-columns: 1fr;
  }

  .scene-index a {
    padding: 16px 20px 14px;
    border-left: 0;
    border-bottom: 1px solid rgba(248, 246, 241, 0.16);
  }

  .tailoring-figure {
    order: 2;
  }

  .tailoring-copy {
    order: 1;
  }

  .image-mask {
    aspect-ratio: 4 / 4.7;
  }

  .tailoring-figure figcaption {
    grid-template-columns: 112px 1fr;
  }

  .spec-list > div {
    grid-template-columns: 100px 1fr;
  }

  .collection-heading > p {
    margin-left: 0;
  }

  .product-grid {
    grid-template-columns: 1fr;
    gap: 50px;
  }

  .product-image {
    aspect-ratio: 4 / 4.8;
  }

  .closing-inner {
    grid-template-columns: 1fr;
    gap: 42px;
    align-items: start;
    min-height: 480px;
  }

  .closing-guide {
    padding: 24px 0 0;
    border-top: 1px solid rgba(248, 246, 241, 0.22);
    border-left: 0;
  }

  .closing h2 {
    font-size: clamp(52px, 14vw, 78px);
  }
}

@media (max-width: 560px) {
  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .hero-description {
    max-width: 330px;
  }

  .button {
    min-height: 50px;
  }

  .scene-story,
  .scene-story-inner {
    min-height: 760px;
  }

  .tailoring-figure figcaption {
    grid-template-columns: 1fr;
    gap: 7px;
  }

  .spec-list > div {
    grid-template-columns: 1fr;
  }

  .spec-list span {
    grid-row: auto;
  }

  .product-info {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .product-info > span {
    padding-top: 0;
  }

  .closing-actions {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-page *,
  .home-page *::before,
  .home-page *::after {
    scroll-behavior: auto !important;
  }

  .hero-shell {
    height: auto;
  }

  .button,
  .product-image img,
  .menu-enter-active,
  .menu-leave-active {
    transform: none;
  }

  .button {
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }

  .product-image img {
    transition: none;
  }

  .menu-enter-active,
  .menu-leave-active {
    transition: opacity 160ms ease;
  }

  .menu-enter-from,
  .menu-leave-to {
    opacity: 0;
    transform: none;
  }

  .button:hover,
  .button:active {
    transform: none;
  }
}

/* Typography and contrast normalization */
.home-page {
  --muted: var(--text-secondary);
}

.section-label,
.eyebrow,
.hero-edition,
.hero-index,
.scene-rail span,
.scene-rail small,
.scene-index time,
.scene-index small,
.tailoring-figure figcaption,
.spec-list span,
.product-info p,
.product-note {
  font-size: var(--type-caption);
}

.section-label,
.tailoring-figure figcaption,
.product-note {
  color: var(--text-secondary);
}

.section-label.light,
.scene-rail small,
.scene-index small {
  color: var(--text-on-dark-secondary);
}

.hero-index {
  color: rgba(248, 246, 241, 0.68);
}

.spec-list span,
.manifesto-list article > span,
.product-info p {
  color: var(--text-accent-readable);
}

.spec-list p {
  color: var(--text-secondary-strong);
  font-size: var(--type-compact);
}

.hero-description,
.scene-heading > p:not(.section-label),
.tailoring-lead,
.closing-copy > p:not(.section-label) {
  color: var(--text-secondary);
  font-size: var(--type-body);
  line-height: 1.8;
}

.hero-description {
  color: var(--text-on-dark-secondary);
}

.scene-heading > p:not(.section-label),
.closing-copy > p:not(.section-label) {
  color: var(--text-on-dark-secondary);
}

.hero-copy h1 {
  font-size: clamp(56px, 4.6vw, 120px);
  line-height: 1.02;
  letter-spacing: -0.06em;
}

.manifesto-intro h2 {
  font-size: clamp(44px, 3vw, 60px);
}

.tailoring-copy h2,
.collection-heading h2 {
  font-size: clamp(44px, 3.5vw, 68px);
}

.scene-heading h2 {
  font-size: clamp(54px, 4.4vw, 88px);
  line-height: 1.08;
}

.closing h2 {
  font-size: clamp(58px, 4.8vw, 96px);
}

.product-info h3 {
  font-size: clamp(20px, 1.25vw, 24px);
}

.product-info > span {
  font-size: 14px;
}

.product-image > span {
  font-size: var(--type-caption);
}

.button {
  font-size: 14px;
}

.text-link,
.scene-switcher span,
.scene-index span,
.manifesto-list h3 {
  font-size: var(--type-compact);
}

.scene-index span,
.manifesto-list h3 {
  font-size: 20px;
}

@media (max-width: 900px) {
  .hero-copy h1 {
    font-size: clamp(52px, 14vw, 78px);
  }

  .manifesto-intro h2,
  .tailoring-copy h2,
  .collection-heading h2 {
    font-size: clamp(38px, 10.5vw, 54px);
  }

  .scene-heading h2 {
    font-size: clamp(44px, 12vw, 68px);
  }

  .closing h2 {
    font-size: clamp(48px, 13vw, 72px);
  }
}
</style>
