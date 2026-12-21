<template>
  <div ref="homeRoot" class="home-page">
    <SiteHeader transparent />

    <main id="top">
      <section class="hero" aria-labelledby="hero-title">
        <img
          class="hero-image"
          :src="heroImage"
          :srcset="`${heroImageSmall} 960w, ${heroImage} 1600w`"
          sizes="100vw"
          width="1600"
          height="900"
          alt="自然光下的米白沙发、原木茶几与绿植组成的客厅"
          fetchpriority="high"
        />
        <div class="hero-wash" aria-hidden="true"></div>

        <div class="hero-content">
          <p class="hero-kicker">2026 · 空间生活提案</p>
          <h1 id="hero-title" class="hero-title">
            <span class="hero-line hero-line-one">让家，</span>
            <span class="hero-line hero-line-two">回到生活</span>
            <span class="hero-line hero-line-three">本身</span>
          </h1>
          <p class="hero-copy">
            从客厅到书房，以天然材质、克制线条与经得起时间的家具，
            重新组织日常的尺度、光线与相聚方式。
          </p>
          <div class="hero-actions">
            <a
              class="button button-primary"
              :class="{ 'is-pressed': primaryPressed }"
              href="#spaces"
              @click="handlePrimaryAction"
            >
              探索空间场景
              <ArrowRight :size="17" :stroke-width="1.7" />
            </a>
            <a class="text-link" href="#care">
              阅读养护指南
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div class="hero-meta">
          <p>
            <span>本期空间</span>
            温润客厅 · 原木与亚麻
          </p>
          <a class="scroll-cue" href="#spaces" aria-label="向下浏览空间场景">
            <span>SCROLL</span>
            <span class="scroll-line" aria-hidden="true"></span>
          </a>
        </div>
      </section>

      <section id="spaces" class="spaces-section">
        <div class="section-heading reveal">
          <p class="eyebrow">按空间探索</p>
          <h2>让每个房间<br />都有自己的节奏</h2>
          <p class="section-intro">从日常动作出发，找到真正适合你的家具与尺度。</p>
        </div>

        <div class="scene-grid">
          <a
            v-for="(scene, index) in scenes"
            :key="scene.title"
            class="scene-card reveal"
            :href="scene.href"
            :style="{ '--reveal-delay': `${index * 70}ms` }"
          >
            <figure>
              <img
                v-image-state
                :src="scene.image"
                :srcset="`${scene.imageSmall} 960w, ${scene.image} 1600w`"
                sizes="(max-width: 760px) 100vw, (max-width: 1280px) 50vw, 25vw"
                :width="scene.width"
                :height="scene.height"
                :alt="scene.alt"
                loading="lazy"
              />
              <span class="scene-index">0{{ index + 1 }}</span>
            </figure>
            <div class="scene-meta">
              <div>
                <p>{{ scene.english }}</p>
                <h3>{{ scene.title }}</h3>
              </div>
              <ArrowUpRight class="scene-arrow" :size="21" :stroke-width="1.4" />
            </div>
            <p class="scene-description">{{ scene.description }}</p>
          </a>
        </div>

        <a class="section-link reveal" href="/scenes">
          <span>查看全部空间场景</span>
          <ArrowRight :size="18" :stroke-width="1.6" />
        </a>
      </section>

      <section id="selection" class="selection-section" aria-labelledby="selection-title">
        <div class="selection-heading">
          <div>
            <p class="eyebrow">本季家具精选</p>
            <h2 id="selection-title">每天都会用到，<br />才值得留下。</h2>
          </div>
          <p>不追逐短暂的新鲜感。更克制的轮廓、更耐看的材质， 以及适合长时间使用的坐感与尺度。</p>
        </div>

        <div class="product-grid">
          <a
            v-for="(product, index) in products"
            :key="product.name"
            class="product-card"
            :href="product.href"
          >
            <figure>
              <img
                v-image-state
                :src="product.image"
                :srcset="`${product.imageSmall} 960w, ${product.image} 1600w`"
                sizes="(max-width: 760px) 100vw, (max-width: 1180px) 50vw, 33vw"
                width="1600"
                height="900"
                :alt="product.alt"
                loading="lazy"
              />
              <span class="product-index">0{{ index + 1 }}</span>
            </figure>
            <div class="product-meta">
              <div>
                <p>{{ product.category }}</p>
                <h3>{{ product.name }}</h3>
              </div>
              <ArrowUpRight :size="20" :stroke-width="1.4" />
            </div>
            <p class="product-description">{{ product.description }}</p>
          </a>
        </div>

        <a class="section-link" href="/products">
          <span>浏览全部家具</span>
          <ArrowRight :size="18" :stroke-width="1.6" />
        </a>
      </section>

      <section id="collections" class="collection-band" aria-labelledby="collection-title">
        <div class="collection-intro reveal">
          <p class="eyebrow">空间搭配提案</p>
          <h2 id="collection-title">让家具进入生活<br />而不是停留在陈列里</h2>
          <p>从空间、材质与真实使用习惯出发，让每一件家具都在日常里找到恰当的位置。</p>
        </div>

        <div class="collection-canvas reveal">
          <img
            class="collection-image"
            :src="sceneImages.dining"
            :srcset="`${sceneImages.diningSmall} 960w, ${sceneImages.dining} 1600w`"
            sizes="100vw"
            width="1600"
            height="900"
            alt="午后自然光下的原木餐桌与米白餐椅"
            loading="lazy"
          />
          <div class="collection-overlay" aria-hidden="true"></div>
          <div class="collection-caption">
            <p>栖居搭配提案 · 餐厅</p>
            <h3>为日常留白，也为相聚留位置。</h3>
            <a class="button button-light" href="/space-collections">
              浏览空间搭配
              <ArrowUpRight :size="18" :stroke-width="1.6" />
            </a>
          </div>
          <p class="collection-note">LIVE WITH INTENTION · 01</p>
        </div>

        <div class="collection-thread">
          <span>继续向下，理解家具的材质与触感</span>
          <i aria-hidden="true"></i>
        </div>
      </section>

      <section id="craft" ref="craftSection" class="craft-section" aria-labelledby="craft-title">
        <div class="craft-stage">
          <div class="craft-visual" aria-live="polite">
            <img
              v-for="(chapter, index) in craftChapterItems"
              v-image-state
              :key="chapter.title"
              :class="{ 'is-active': activeCraftChapter === index }"
              :src="chapter.image"
              :srcset="`${chapter.imageSmall} 960w, ${chapter.image} 1600w`"
              sizes="(max-width: 1080px) 100vw, 58vw"
              width="1600"
              height="900"
              :alt="chapter.alt"
              :aria-hidden="activeCraftChapter !== index"
              loading="eager"
            />
            <p class="craft-visual-caption">
              <span>0{{ activeCraftChapter + 1 }}</span>
              {{ craftChapterItems[activeCraftChapter].title }}
            </p>
          </div>
          <div ref="craftChapters" class="craft-layout">
            <header class="craft-heading">
              <p class="eyebrow">材质与工艺</p>
              <h2 id="craft-title">木、布与光，<br />组成家的触感。</h2>
              <p>我们让材料保留自己的纹理与呼吸， 也用经得起触碰的细节，回应每一天的使用。</p>
            </header>

            <div class="craft-chapters">
              <article
                v-for="(chapter, index) in craftChapterItems"
                :key="chapter.title"
                class="craft-chapter"
                :class="{ 'is-active': activeCraftChapter === index }"
                tabindex="0"
                :aria-label="`查看${chapter.title}对应材质`"
                @mouseenter="activeCraftChapter = index"
                @focusin="activeCraftChapter = index"
              >
                <span>{{ chapter.index }}</span>
                <div>
                  <h3>{{ chapter.title }}</h3>
                  <p>{{ chapter.description }}</p>
                </div>
              </article>
            </div>
          </div>
          <div class="craft-progress" aria-hidden="true">
            <span>0{{ activeCraftChapter + 1 }} / 03</span>
            <i class="craft-progress-line">
              <b
                class="craft-progress-fill"
                :style="{ transform: `scaleX(${(activeCraftChapter + 1) / 3})` }"
              ></b>
            </i>
          </div>
        </div>
      </section>

      <section id="care" class="care-section">
        <div class="care-intro reveal">
          <p class="eyebrow">养护与理解</p>
          <h2>器物需要被理解，<br />家也是。</h2>
          <p>从木材的湿度到织物的日照，了解材质如何回应时间， 也了解怎样让喜欢的家具陪伴得更久。</p>
          <a class="section-link" href="/care-guides">
            <span>进入养护知识库</span>
            <ArrowRight :size="18" :stroke-width="1.6" />
          </a>
        </div>

        <div class="care-list" aria-label="精选养护文章">
          <RouterLink
            v-for="(article, index) in careArticles"
            :key="article.title"
            class="care-item reveal"
            :to="`/care-guides/${article.id}`"
            :style="{ '--reveal-delay': `${index * 80}ms` }"
          >
            <span class="care-number">0{{ index + 1 }}</span>
            <div class="care-copy">
              <p>{{ article.materialNames?.[0] || article.categoryNames?.[0] || '家居养护' }}</p>
              <h3>{{ article.title }}</h3>
            </div>
            <ArrowUpRight class="care-arrow" :size="20" :stroke-width="1.4" />
          </RouterLink>
        </div>
      </section>

      <section id="about" class="manifesto-section">
        <p class="manifesto-mark reveal" aria-hidden="true">栖</p>
        <div class="manifesto-content reveal">
          <p class="eyebrow">关于栖居</p>
          <h2>我们相信，家不必被一次填满。</h2>
          <p class="manifesto-lead">
            好的家具不急着成为空间的中心。它知道何时承载，何时退后，
            在光线、距离和人的动作之间，留下可以继续生活的余地。
          </p>
          <div class="principles">
            <div>
              <span>01</span>
              <p>选择真实、耐用且会随时间留下痕迹的材质。</p>
            </div>
            <div>
              <span>02</span>
              <p>以人的动作和空间尺度为先，不以短期潮流决定形状。</p>
            </div>
            <div>
              <span>03</span>
              <p>让家具与空间共同生长，而不是制造一个静止的样板间。</p>
            </div>
          </div>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, ArrowUpRight } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { listConsumerProducts } from '@/api/catalog/products'
import { listConsumerScenes } from '@/api/catalog/scenes'
import { listConsumerCareArticles } from '@/api/content/care-articles'
import {
  normalizeCareArticle,
  normalizeProduct,
  normalizeScene,
} from '@/lib/catalog-presenter'
import heroImage from '@/assets/images/home/processed/hero-living-room-1600.webp'
import heroImageSmall from '@/assets/images/home/processed/hero-living-room-960.webp'
import bedroomImage from '@/assets/images/home/processed/scene-bedroom-1600.webp'
import bedroomImageSmall from '@/assets/images/home/processed/scene-bedroom-960.webp'
import diningImage from '@/assets/images/home/processed/scene-dining-1600.webp'
import diningImageSmall from '@/assets/images/home/processed/scene-dining-960.webp'
import studyImage from '@/assets/images/home/processed/scene-study-1600.webp'
import studyImageSmall from '@/assets/images/home/processed/scene-study-960.webp'
import craftMaterialImage from '@/assets/images/home/processed/craft-material-1600.webp'
import craftMaterialImageSmall from '@/assets/images/home/processed/craft-material-960.webp'

gsap.registerPlugin(ScrollTrigger)

const primaryPressed = ref(false)
const homeRoot = ref(null)
const craftSection = ref(null)
const craftChapters = ref(null)
const activeCraftChapter = ref(0)
let revealObserver
let primaryPressTimer
let scrollMatchMedia

const sceneImages = {
  living: heroImage,
  livingSmall: heroImageSmall,
  bedroom: bedroomImage,
  bedroomSmall: bedroomImageSmall,
  dining: diningImage,
  diningSmall: diningImageSmall,
  study: studyImage,
  studySmall: studyImageSmall,
}

const scenes = ref([])
const products = ref([])
const careArticles = ref([])

async function loadHomeCatalog() {
  const [sceneResult, productResult, careResult] = await Promise.allSettled([
    listConsumerScenes(),
    listConsumerProducts({ pageNum: 1, pageSize: 3, sortBy: 'default' }),
    listConsumerCareArticles({ pageNum: 1, pageSize: 3 }),
  ])
  if (sceneResult.status === 'fulfilled') {
    scenes.value = sceneResult.value.map((scene) => {
      const normalized = normalizeScene(scene)
      return {
        ...normalized,
        title: normalized.name,
        href: `/scenes?scene=${normalized.id}`,
        width: 1600,
        height: 900,
      }
    })
  }
  if (productResult.status === 'fulfilled') {
    products.value = (productResult.value.content || []).map((product) => {
      const normalized = normalizeProduct(product)
      return {
        ...normalized,
        category: `${normalized.style} · ${normalized.categoryName}`,
        description: normalized.summary,
        href: `/products/${normalized.id}`,
      }
    })
  }
  if (careResult.status === 'fulfilled') {
    careArticles.value = (careResult.value.content || [])
      .map(normalizeCareArticle)
      .slice(0, 3)
  }
}

const craftChapterItems = [
  {
    index: '01',
    title: '木的温度',
    description: '从木材的纹理、含水率到连接方式，让每一道触感都稳定而自然。',
    image: craftMaterialImage,
    imageSmall: craftMaterialImageSmall,
    alt: '胡桃木、亚麻织物与哑光黄铜组成的家具材质细节',
  },
  {
    index: '02',
    title: '织物的呼吸',
    description: '选择耐磨、亲肤且会随时间变柔软的面料，让坐卧更接近日常。',
    image: bedroomImage,
    imageSmall: bedroomImageSmall,
    alt: '柔和晨光下的米色软包床与亚麻织物',
  },
  {
    index: '03',
    title: '光线的尺度',
    description: '用克制的表面处理回应自然光，让家具在一天中呈现不同层次。',
    image: studyImage,
    imageSmall: studyImageSmall,
    alt: '暖光落在原木书桌、阅读椅与书架上的书房细节',
  },
]

function handlePrimaryAction(event) {
  event.preventDefault()
  primaryPressed.value = true
  window.clearTimeout(primaryPressTimer)
  primaryPressTimer = window.setTimeout(() => {
    primaryPressed.value = false
    document.querySelector('#spaces')?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }, 220)
}

function setupScrollNarrative() {
  if (!homeRoot.value || !craftSection.value || !craftChapters.value) {
    return
  }

  scrollMatchMedia = gsap.matchMedia()
  scrollMatchMedia.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      reduceMotion: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { reduceMotion } = context.conditions

      if (reduceMotion) {
        return
      }

      gsap.to('.hero-content', {
        y: -54,
        autoAlpha: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      })

      const selectionHeading = homeRoot.value.querySelector('.selection-heading')
      const selectionHeadingChildren = selectionHeading ? [...selectionHeading.children] : []
      const selectionCards = [...homeRoot.value.querySelectorAll('.product-card')]
      const selectionCardFigures = [...homeRoot.value.querySelectorAll('.product-card figure')]
      const selectionLink = homeRoot.value.querySelector('.selection-section > .section-link')

      gsap.set(selectionHeadingChildren, { autoAlpha: 0, y: 46 })
      gsap.set(selectionCards, { autoAlpha: 0, y: 82 })
      gsap.set(selectionCardFigures, { clipPath: 'inset(18% 0 0 0)' })
      gsap.set(selectionLink, { autoAlpha: 0, y: 26 })

      if (selectionHeading) {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: selectionHeading,
              start: 'top 86%',
              once: true,
            },
          })
          .to(selectionHeadingChildren, {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.11,
            ease: 'power3.out',
          })
      }

      if (selectionCards.length) {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '.product-grid',
              start: 'top 94%',
              once: true,
            },
          })
          .to(selectionCards, {
            autoAlpha: 1,
            y: 0,
            duration: 1.05,
            stagger: 0.13,
            ease: 'power3.out',
          })
          .to(
            selectionCardFigures,
            {
              clipPath: 'inset(0% 0 0 0)',
              duration: 1.08,
              stagger: 0.13,
              ease: 'power4.out',
            },
            0,
          )
      }

      if (selectionLink) {
        gsap.to(selectionLink, {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: selectionLink,
            start: 'top 92%',
            once: true,
          },
        })
      }

      gsap.utils.toArray('.scene-card').forEach((card, index) => {
        const image = card.querySelector('img')
        gsap.fromTo(
          image,
          { scale: 1.1, yPercent: -2 },
          {
            scale: 1.02,
            yPercent: 2,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1 + index * 0.08,
            },
          },
        )
      })

      gsap.fromTo(
        '.collection-image',
        { scale: 1.08, yPercent: -2 },
        {
          scale: 1,
          yPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.collection-band',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.2,
          },
        },
      )

      gsap.fromTo(
        '.collection-caption',
        { y: 38 },
        {
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.collection-canvas',
            start: 'top 68%',
            once: true,
          },
        },
      )
    },
    homeRoot.value,
  )
}

function setupCraftChapterTracking() {
  if (!craftSection.value) return

  const setChapterFromProgress = (progress) => {
    const index = Math.min(
      craftChapterItems.length - 1,
      Math.floor(progress * craftChapterItems.length),
    )
    activeCraftChapter.value = Math.max(0, index)
  }

  scrollMatchMedia.add(
    {
      craftDesktop: '(min-width: 1081px)',
      craftMobile: '(max-width: 1080px)',
      reduceMotion: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { craftDesktop, reduceMotion } = context.conditions

      const trigger = ScrollTrigger.create({
        trigger: craftSection.value,
        start: craftDesktop && !reduceMotion ? 'top 20%' : 'top 72%',
        end: craftDesktop && !reduceMotion ? 'bottom 80%' : 'bottom 28%',
        onEnter: () => setChapterFromProgress(0),
        onUpdate: (self) => setChapterFromProgress(self.progress),
        onEnterBack: () => setChapterFromProgress(1),
        onLeaveBack: () => setChapterFromProgress(0),
        onLeave: () => setChapterFromProgress(1),
      })

      return () => trigger.kill()
    },
  )
}

if (
  typeof window !== 'undefined' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  'IntersectionObserver' in window
) {
  document.documentElement.classList.add('motion-enabled')
}

onMounted(async () => {
  await loadHomeCatalog()
  if (document.documentElement.classList.contains('motion-enabled')) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          revealObserver.unobserve(entry.target)
        })
      },
      { threshold: 0.16, rootMargin: '0px 0px -6% 0px' },
    )

    document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element))
  } else {
    document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'))
  }

  setupScrollNarrative()
  setupCraftChapterTracking()
  nextTick(() => ScrollTrigger.refresh())
})

onBeforeUnmount(() => {
  revealObserver?.disconnect()
  scrollMatchMedia?.revert()
  window.clearTimeout(primaryPressTimer)
  document.documentElement.classList.remove('motion-enabled')
})
</script>

<style scoped>
.home-page {
  --ink: #2d2318;
  --ink-soft: #66594d;
  --sand: #f4f0ec;
  --porcelain: #fbf8f4;
  --walnut: #7a563d;
  --moss: #3f6a55;
  --amber: #846100;
  --terracotta: #9c3936;
  --line: rgb(45 35 24 / 16%);
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  color: var(--ink);
  background: var(--sand);
  font-family: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
}

.site-header {
  position: absolute;
  z-index: 30;
  top: 0;
  left: 0;
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto minmax(220px, 1fr);
  align-items: center;
  width: 100%;
  padding: 28px 42px;
  color: var(--ink);
}

.brand {
  position: relative;
  z-index: 25;
  display: inline-flex;
  flex-direction: column;
  justify-self: start;
  color: inherit;
  text-decoration: none;
}

.brand-name {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 26px;
  font-weight: 600;
  line-height: 1;
}

.brand-caption {
  margin-top: 7px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.19em;
}

.desktop-nav {
  display: flex;
  align-items: center;
  gap: 34px;
  justify-self: center;
}

.desktop-nav a,
.account-link {
  position: relative;
  color: inherit;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}

.desktop-nav a::after {
  position: absolute;
  right: 0;
  bottom: -7px;
  left: 0;
  height: 1px;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 420ms var(--ease-editorial);
}

.desktop-nav a:hover::after,
.desktop-nav a:focus-visible::after {
  transform: scaleX(1);
  transform-origin: left;
}

.header-actions {
  position: relative;
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 18px;
  justify-self: end;
}

.icon-link,
.menu-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.account-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.menu-toggle {
  display: none;
}

.mobile-menu {
  position: fixed;
  z-index: 20;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  padding: 118px 24px calc(120px + env(safe-area-inset-bottom));
  background: var(--sand);
}

.mobile-menu nav {
  display: flex;
  flex-direction: column;
}

.mobile-menu nav a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 20px 0;
  color: var(--ink);
  border-bottom: 1px solid var(--line);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  text-decoration: none;
}

.mobile-menu nav small {
  color: var(--ink-soft);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.mobile-menu-footer {
  position: absolute;
  right: 24px;
  bottom: 32px;
  left: 24px;
  display: grid;
  gap: 18px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.6;
}

.mobile-menu-footer p {
  margin: 0;
}

.mobile-menu-footer a {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ink);
  text-decoration: none;
}

.menu-fade-enter-active,
.menu-fade-leave-active {
  transition: opacity 260ms var(--ease-editorial);
}

.menu-fade-enter-from,
.menu-fade-leave-to {
  opacity: 0;
}

.hero {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  overflow: hidden;
  isolation: isolate;
}

.hero-image {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  animation: hero-image-in 1600ms var(--ease-editorial) both;
}

.hero-wash {
  position: absolute;
  z-index: -1;
  inset: 0;
  background:
    linear-gradient(90deg, rgb(244 240 236 / 88%) 0%, rgb(244 240 236 / 54%) 35%, transparent 68%),
    linear-gradient(0deg, rgb(45 35 24 / 24%) 0%, transparent 24%);
}

.hero-content {
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: min(720px, calc(100% - 84px));
  min-height: 100vh;
  min-height: 100dvh;
  margin-left: max(42px, calc((100vw - 1680px) / 2));
  padding: 132px 0 126px;
}

.hero-kicker,
.eyebrow {
  margin: 0;
  color: var(--walnut);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.hero-kicker {
  animation: hero-copy-in 900ms var(--ease-editorial) 120ms both;
}

.hero-title {
  display: flex;
  flex-direction: column;
  margin: 26px 0 24px;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 112px;
  font-weight: 500;
  line-height: 0.98;
  text-wrap: balance;
}

.hero-line {
  display: block;
  animation: hero-title-in 1100ms var(--ease-editorial) both;
}

.hero-line-one {
  animation-delay: 180ms;
}

.hero-line-two {
  padding-left: 72px;
  animation-delay: 280ms;
}

.hero-line-three {
  padding-left: 172px;
  animation-delay: 380ms;
}

.hero-copy {
  width: min(520px, 100%);
  margin: 0;
  color: var(--ink-soft);
  font-size: 17px;
  line-height: 1.8;
  text-wrap: pretty;
  animation: hero-copy-in 900ms var(--ease-editorial) 520ms both;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-top: 34px;
  animation: hero-copy-in 900ms var(--ease-editorial) 640ms both;
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 22px;
  border: 1px solid transparent;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition:
    color 260ms var(--ease-editorial),
    background-color 260ms var(--ease-editorial),
    border-color 260ms var(--ease-editorial),
    transform 150ms ease;
}

.button svg {
  transition: transform 360ms var(--ease-editorial);
}

.button:hover svg,
.button:focus-visible svg {
  transform: translateX(4px);
}

.button:active {
  opacity: 0.86;
  transform: translateY(2px) scale(0.975);
}

.button.is-pressed {
  filter: brightness(0.92);
  transform: translateY(2px) scale(0.975);
}

.button-primary {
  color: var(--porcelain);
  background: var(--ink);
}

.button-primary:hover,
.button-primary:focus-visible {
  background: var(--walnut);
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--ink);
  font-size: 14px;
  text-underline-offset: 5px;
}

.text-link span {
  transition: transform 300ms var(--ease-editorial);
}

.text-link:hover span {
  transform: translate(3px, -3px);
}

.icon-link:active,
.menu-toggle:active,
.text-link:active {
  opacity: 0.68;
}

.hero-meta {
  position: absolute;
  right: 42px;
  bottom: 34px;
  left: 42px;
  display: flex;
  align-items: end;
  justify-content: space-between;
  color: var(--ink);
  animation: hero-copy-in 900ms var(--ease-editorial) 760ms both;
}

.hero-meta p {
  display: flex;
  gap: 18px;
  margin: 0;
  font-size: 12px;
}

.hero-meta p span {
  color: var(--ink-soft);
}

.scroll-cue {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-decoration: none;
}

.scroll-line {
  width: 56px;
  height: 1px;
  overflow: hidden;
  background: rgb(45 35 24 / 28%);
}

.scroll-line::after {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ink);
  content: '';
  animation: scroll-line 2.2s ease-in-out infinite;
}

.spaces-section,
.care-section,
.manifesto-section {
  padding: 126px max(42px, calc((100vw - 1680px) / 2));
}

.section-heading h2,
.care-intro h2,
.manifesto-content h2,
.collection-intro h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 58px;
  font-weight: 500;
  line-height: 1.16;
  text-wrap: balance;
}

.section-heading {
  max-width: 920px;
  margin: 0 auto;
  text-align: center;
}

.section-heading h2 {
  margin-top: 28px;
}

.section-intro {
  max-width: 520px;
  margin: 22px auto 0;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.8;
  text-wrap: pretty;
}

.scene-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 62px;
}

.scene-card {
  display: block;
  color: inherit;
  text-decoration: none;
}

.scene-card figure {
  position: relative;
  aspect-ratio: 4 / 5;
  margin: 0;
  overflow: hidden;
  background: #e5ddd5;
}

.scene-card figure::after {
  position: absolute;
  inset: 0;
  background: rgb(45 35 24 / 0%);
  content: '';
  transition: background-color 500ms var(--ease-editorial);
}

.scene-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scene-card:hover figure::after,
.scene-card:focus-visible figure::after {
  background: rgb(45 35 24 / 16%);
}

.scene-index {
  position: absolute;
  top: 14px;
  left: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--porcelain);
  background: rgb(45 35 24 / 70%);
  font-size: 11px;
  letter-spacing: 0.08em;
  backdrop-filter: blur(8px);
}

.scene-meta {
  display: flex;
  align-items: start;
  justify-content: space-between;
  padding: 19px 0 0;
}

.scene-meta p {
  margin: 0 0 3px;
  color: var(--walnut);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.scene-meta h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 26px;
  font-weight: 500;
}

.scene-arrow {
  margin-top: 7px;
  transition: transform 360ms var(--ease-editorial);
}

.scene-card:hover .scene-arrow,
.scene-card:focus-visible .scene-arrow {
  transform: translate(4px, -4px);
}

.scene-description {
  max-width: 280px;
  margin: 10px 0 0;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.65;
}

.section-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 44px;
  padding: 0 0 8px;
  color: var(--ink);
  border-bottom: 1px solid var(--ink);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}

.section-link svg {
  transition: transform 360ms var(--ease-editorial);
}

.section-link:hover svg,
.section-link:focus-visible svg {
  transform: translateX(4px);
}

.selection-section {
  padding: 126px max(42px, calc((100vw - 1680px) / 2));
  background: linear-gradient(
    180deg,
    var(--sand) 0%,
    var(--porcelain) 10%,
    var(--porcelain) 88%,
    var(--sand) 100%
  );
}

.selection-heading {
  display: grid;
  grid-template-columns: minmax(460px, 1fr) minmax(300px, 0.48fr);
  gap: 90px;
  align-items: end;
}

.selection-heading h2 {
  margin: 26px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 56px;
  font-weight: 500;
  line-height: 1.16;
  text-wrap: balance;
}

.selection-heading > p {
  max-width: 390px;
  margin: 0 0 6px;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.8;
  text-wrap: pretty;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  align-items: start;
  margin-top: 64px;
}

.product-card {
  display: block;
  color: inherit;
  text-decoration: none;
}

.product-card:nth-child(2) {
  margin-top: 64px;
}

.product-card figure {
  position: relative;
  aspect-ratio: 4 / 5;
  margin: 0;
  overflow: hidden;
  background: #e8e0d8;
}

.product-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 900ms var(--ease-editorial);
}

.product-card:hover img,
.product-card:focus-visible img {
  transform: scale(1.035);
}

.product-index {
  position: absolute;
  top: 14px;
  left: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--porcelain);
  background: rgb(45 35 24 / 68%);
  font-size: 11px;
  letter-spacing: 0.08em;
  backdrop-filter: blur(8px);
}

.product-meta {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;
  padding-top: 19px;
}

.product-meta p {
  margin: 0 0 4px;
  color: var(--walnut);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.product-meta h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 27px;
  font-weight: 500;
}

.product-meta svg {
  margin-top: 7px;
  transition: transform 360ms var(--ease-editorial);
}

.product-card:hover .product-meta svg,
.product-card:focus-visible .product-meta svg {
  transform: translate(4px, -4px);
}

.product-description {
  max-width: 330px;
  margin: 10px 0 0;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.7;
}

.collection-band {
  padding: 126px max(42px, calc((100vw - 1680px) / 2)) 112px;
  overflow: clip;
  background: var(--sand);
}

.collection-intro {
  max-width: 900px;
  margin: 0 auto;
  text-align: center;
}

.collection-intro h2 {
  margin: 26px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 62px;
  font-weight: 500;
  line-height: 1.16;
  text-wrap: balance;
}

.collection-intro > p:not(.eyebrow) {
  max-width: 560px;
  margin: 22px auto 0;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.8;
  text-wrap: pretty;
}

.collection-canvas {
  position: relative;
  aspect-ratio: 16 / 7.2;
  margin-top: 62px;
  overflow: hidden;
  isolation: isolate;
  color: var(--porcelain);
}

.collection-image,
.collection-overlay {
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    #000 12%,
    #000 88%,
    transparent 100%
  );
  mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%);
}

.collection-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.collection-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgb(45 35 24 / 82%) 0%, rgb(45 35 24 / 42%) 42%, transparent 74%),
    linear-gradient(0deg, rgb(45 35 24 / 24%) 0%, transparent 45%);
}

.collection-caption {
  position: absolute;
  bottom: 15%;
  left: max(32px, 6%);
  width: min(620px, 52%);
}

.collection-caption > p {
  margin: 0;
  color: rgb(251 248 244 / 72%);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.collection-caption h3 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 55px;
  font-weight: 500;
  line-height: 1.18;
  text-wrap: balance;
}

.button-light {
  margin-top: 34px;
  color: var(--ink);
  background: var(--porcelain);
}

.button-light:hover,
.button-light:focus-visible {
  color: var(--porcelain);
  background: var(--walnut);
}

.collection-note {
  position: absolute;
  right: 42px;
  bottom: 13%;
  margin: 0;
  padding: 7px 10px;
  color: var(--ink);
  background: rgb(251 248 244 / 78%);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.18em;
  backdrop-filter: blur(8px);
}

.collection-thread {
  display: flex;
  align-items: center;
  gap: 20px;
  width: min(620px, 100%);
  margin: 48px auto 0;
  color: var(--ink-soft);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-align: center;
}

.collection-thread::before,
.collection-thread::after {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--line));
  content: '';
}

.collection-thread::after {
  background: linear-gradient(90deg, var(--line), transparent);
}

.collection-thread i {
  display: block;
  width: 7px;
  height: 7px;
  border: 1px solid var(--walnut);
  border-radius: 50%;
}

.craft-section {
  position: relative;
  min-height: 220svh;
  background: var(--sand);
}

.craft-stage {
  position: sticky;
  top: max(16px, calc((100svh - 900px) / 2));
  display: flex;
  align-items: center;
  min-height: clamp(760px, 82svh, 900px);
  overflow: hidden;
  isolation: isolate;
  color: var(--ink);
  background: var(--sand);
}

.craft-visual {
  position: absolute;
  z-index: -2;
  top: 0;
  right: 0;
  bottom: 0;
  width: 58%;
  overflow: hidden;
  -webkit-mask-image:
    linear-gradient(to right, transparent 0%, #000 24%, #000 100%),
    linear-gradient(to bottom, transparent 0%, #000 9%, #000 91%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(to right, transparent 0%, #000 24%, #000 100%),
    linear-gradient(to bottom, transparent 0%, #000 9%, #000 91%, transparent 100%);
  mask-composite: intersect;
}

.craft-visual img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  opacity: 0;
  transform: scale(1.035);
  transition:
    opacity 380ms var(--ease-editorial),
    transform 720ms var(--ease-editorial);
}

.craft-visual img.is-active {
  opacity: 1;
  transform: scale(1);
}

.craft-visual-caption {
  position: absolute;
  right: 42px;
  bottom: 34px;
  display: flex;
  gap: 12px;
  margin: 0;
  padding: 7px 10px;
  color: var(--ink);
  background: rgb(251 248 244 / 80%);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  backdrop-filter: blur(8px);
}

.craft-visual-caption span {
  color: var(--walnut);
}

.craft-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 44px;
  align-items: center;
  width: min(700px, calc(50% - 42px));
  margin-left: max(42px, calc((100vw - 1680px) / 2));
  padding: 68px 0 72px;
}

.craft-heading h2 {
  margin: 25px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 68px;
  font-weight: 500;
  line-height: 1.12;
  text-wrap: balance;
}

.craft-heading > p:not(.eyebrow) {
  max-width: 520px;
  margin: 28px 0 0;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.8;
  text-wrap: pretty;
}

.craft-chapters {
  border-top: 1px solid var(--line);
}

.craft-chapter {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  width: 100%;
  padding: 26px 0;
  color: var(--ink-soft);
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  transform: translateX(0);
  transition:
    color 260ms ease,
    background-color 260ms ease,
    transform 420ms var(--ease-editorial);
}

.craft-chapter.is-active {
  color: var(--ink);
  background: rgb(251 248 244 / 42%);
  transform: translateX(8px);
}

.craft-chapter > span {
  padding-top: 5px;
  color: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
  transition: color 260ms ease;
}

.craft-chapter.is-active > span {
  color: var(--walnut);
}

.craft-chapter h3 {
  margin: 0;
  color: inherit;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 28px;
  font-weight: 500;
}

.craft-chapter p {
  max-width: 430px;
  margin: 10px 0 0;
  color: inherit;
  font-size: 14px;
  line-height: 1.75;
  opacity: 1;
  text-wrap: pretty;
}

.craft-progress {
  position: absolute;
  right: 42px;
  top: 34px;
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--ink-soft);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.craft-progress-line {
  display: block;
  width: 74px;
  height: 1px;
  overflow: hidden;
  background: var(--line);
}

.craft-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--walnut);
  transform-origin: left center;
  transition: transform 520ms var(--ease-editorial);
}

.care-section {
  display: grid;
  grid-template-columns: minmax(320px, 0.72fr) minmax(500px, 1.28fr);
  gap: 110px;
  background: linear-gradient(180deg, var(--sand) 0%, var(--porcelain) 22%);
}

.care-intro h2 {
  margin-top: 26px;
  font-size: 52px;
}

.care-intro > p:not(.eyebrow) {
  max-width: 430px;
  margin: 25px 0 0;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.8;
  text-wrap: pretty;
}

.care-list {
  align-self: end;
  border-top: 1px solid var(--line);
}

.care-item {
  display: grid;
  grid-template-columns: 50px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 30px 0;
  color: var(--ink);
  border-bottom: 1px solid var(--line);
  text-decoration: none;
}

.care-number {
  color: var(--walnut);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.care-copy p {
  margin: 0 0 8px;
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.care-copy h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 500;
  line-height: 1.42;
  text-wrap: pretty;
}

.care-arrow {
  transition: transform 360ms var(--ease-editorial);
}

.care-item:hover .care-arrow,
.care-item:focus-visible .care-arrow {
  transform: translate(4px, -4px);
}

.manifesto-section {
  position: relative;
  display: grid;
  grid-template-columns: minmax(220px, 0.42fr) minmax(520px, 1.08fr);
  gap: 86px;
  overflow: hidden;
  background: linear-gradient(180deg, var(--porcelain) 0%, var(--sand) 24%);
}

.manifesto-mark {
  align-self: start;
  margin: -22px 0 0;
  color: rgb(122 86 61 / 11%);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 320px;
  line-height: 0.8;
}

.manifesto-content {
  max-width: 960px;
}

.manifesto-content h2 {
  max-width: 900px;
  margin-top: 24px;
  font-size: 62px;
}

.manifesto-lead {
  max-width: 720px;
  margin: 36px 0 0;
  color: var(--ink-soft);
  font-size: 18px;
  line-height: 1.85;
  text-wrap: pretty;
}

.principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 42px;
  margin-top: 74px;
  padding-top: 28px;
  border-top: 1px solid var(--line);
}

.principles div {
  display: grid;
  gap: 18px;
}

.principles span {
  color: var(--moss);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.principles p {
  margin: 0;
  color: var(--ink-soft);
  font-size: 14px;
  line-height: 1.75;
}

:global(html.motion-enabled) .reveal {
  opacity: 0;
  transform: translateY(26px);
  transition:
    opacity 760ms var(--ease-editorial) var(--reveal-delay, 0ms),
    transform 760ms var(--ease-editorial) var(--reveal-delay, 0ms);
}

:global(html.motion-enabled) .reveal.is-visible {
  opacity: 1;
  transform: translateY(0);
}

@keyframes hero-image-in {
  from {
    opacity: 0.45;
    transform: scale(1.035);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes hero-title-in {
  from {
    opacity: 0;
    transform: translateY(52px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes hero-copy-in {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes scroll-line {
  0% {
    transform: translateX(-100%);
  }
  45%,
  100% {
    transform: translateX(100%);
  }
}

@media (max-width: 1400px) {
  .hero-title {
    font-size: 96px;
  }

  .hero-line-two {
    padding-left: 46px;
  }

  .hero-line-three {
    padding-left: 110px;
  }

  .scene-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 42px 18px;
  }

  .selection-heading {
    gap: 60px;
  }

  .product-card:nth-child(2) {
    margin-top: 42px;
  }

  .craft-layout {
    gap: 52px;
  }

  .care-section {
    gap: 70px;
  }
}

@media (max-width: 1080px) {
  .site-header {
    grid-template-columns: 1fr auto;
    padding: 24px 28px;
  }

  .desktop-nav {
    display: none;
  }

  .menu-toggle {
    display: inline-flex;
  }

  .site-header.is-open {
    position: fixed;
    background: var(--sand);
  }

  .hero-content {
    width: min(680px, calc(100% - 56px));
    margin-left: 28px;
  }

  .hero-title {
    font-size: 82px;
  }

  .selection-heading {
    grid-template-columns: 1fr;
    gap: 22px;
  }

  .selection-heading > p {
    max-width: 600px;
  }

  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 46px 18px;
  }

  .product-card:nth-child(2) {
    margin-top: 0;
  }

  .collection-caption {
    width: min(620px, 68%);
  }

  .collection-caption h3 {
    font-size: 46px;
  }

  .craft-stage {
    position: relative;
    top: auto;
    display: block;
    min-height: auto;
    overflow: visible;
  }

  .craft-section {
    min-height: auto;
  }

  .craft-visual {
    position: relative;
    z-index: auto;
    width: 100%;
    height: 440px;
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 74%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 0%, #000 74%, transparent 100%);
  }

  .craft-layout {
    grid-template-columns: 1fr;
    gap: 42px;
    width: calc(100% - 56px);
    margin-left: 28px;
    padding: 44px 0 72px;
  }

  .craft-heading h2 {
    font-size: 58px;
  }

  .craft-heading > p:not(.eyebrow) {
    max-width: 600px;
  }

  .craft-visual-caption {
    right: 28px;
    bottom: 28px;
  }

  .craft-progress {
    display: none;
  }

  .care-section {
    grid-template-columns: 1fr;
    gap: 58px;
  }

  .care-intro > p:not(.eyebrow) {
    max-width: 620px;
  }

  .manifesto-section {
    grid-template-columns: 0.25fr 1fr;
    gap: 40px;
  }

  .manifesto-mark {
    font-size: 220px;
  }

  .footer-primary {
    grid-template-columns: 1fr 1fr;
  }

  .footer-top-link {
    grid-column: 2;
  }
}

@media (max-width: 760px) {
  .site-header {
    padding: 20px;
  }

  .brand-name {
    font-size: 23px;
  }

  .brand-caption {
    font-size: 11px;
  }

  .account-link {
    display: none;
  }

  .header-actions {
    gap: 6px;
  }

  .icon-link,
  .menu-toggle {
    width: 40px;
    height: 40px;
  }

  .hero {
    min-height: 100vh;
    min-height: 100dvh;
  }

  .hero-image {
    object-position: 62% center;
  }

  .hero-wash {
    background:
      linear-gradient(
        90deg,
        rgb(244 240 236 / 88%) 0%,
        rgb(244 240 236 / 62%) 58%,
        transparent 100%
      ),
      linear-gradient(0deg, rgb(45 35 24 / 24%) 0%, transparent 32%);
  }

  .hero-content {
    justify-content: flex-end;
    width: calc(100% - 40px);
    min-height: 100vh;
    min-height: 100dvh;
    margin-left: 20px;
    padding: 116px 0 100px;
  }

  .hero-title {
    margin-top: 18px;
    font-size: 58px;
    line-height: 1.03;
  }

  .hero-line-one,
  .hero-line-two,
  .hero-line-three {
    padding-left: 0;
  }

  .hero-copy {
    max-width: 390px;
    font-size: 15px;
  }

  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
    margin-top: 28px;
  }

  .button {
    min-height: 46px;
  }

  .hero-meta {
    right: 20px;
    bottom: 22px;
    left: 20px;
  }

  .hero-meta p {
    display: none;
  }

  .scroll-cue {
    margin-left: auto;
  }

  .spaces-section,
  .selection-section,
  .care-section,
  .manifesto-section {
    padding: 86px 20px;
  }

  .section-heading h2,
  .selection-heading h2,
  .craft-heading h2,
  .care-intro h2,
  .manifesto-content h2,
  .collection-intro h2 {
    font-size: 40px;
  }

  .scene-grid {
    grid-template-columns: 1fr;
    margin-top: 42px;
  }

  .scene-card figure {
    aspect-ratio: 4 / 3.4;
  }

  .product-grid {
    grid-template-columns: 1fr;
    gap: 46px;
    margin-top: 42px;
  }

  .product-card figure {
    aspect-ratio: 4 / 4.4;
  }

  .product-meta h3 {
    font-size: 24px;
  }

  .collection-band {
    padding: 86px 20px 54px;
  }

  .collection-intro {
    text-align: left;
  }

  .collection-intro > p:not(.eyebrow) {
    margin-left: 0;
  }

  .collection-canvas {
    min-height: 680px;
    aspect-ratio: auto;
    margin-top: 42px;
  }

  .collection-overlay {
    background:
      linear-gradient(0deg, rgb(45 35 24 / 78%) 0%, rgb(45 35 24 / 28%) 64%, transparent 88%),
      linear-gradient(90deg, rgb(45 35 24 / 34%) 0%, transparent 64%);
  }

  .collection-caption {
    bottom: 64px;
    left: 20px;
    width: calc(100% - 40px);
  }

  .collection-caption h3 {
    margin-top: 16px;
    font-size: 36px;
  }

  .collection-note {
    display: none;
  }

  .collection-thread {
    width: 100%;
    margin-top: 32px;
    font-size: 11px;
  }

  .craft-visual {
    height: 360px;
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
  }

  .craft-visual-caption {
    right: 20px;
    bottom: 22px;
  }

  .craft-layout {
    width: 100%;
    margin: 0;
    padding: 38px 20px 62px;
  }

  .craft-heading > p:not(.eyebrow) {
    font-size: 14px;
  }

  .craft-chapter {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 12px;
    padding: 22px 0;
  }

  .craft-chapter.is-active {
    transform: translateX(4px);
  }

  .craft-chapter h3 {
    font-size: 23px;
  }

  .craft-chapter p {
    font-size: 13px;
  }

  .care-item {
    grid-template-columns: 34px minmax(0, 1fr) auto;
    gap: 10px;
    padding: 24px 0;
  }

  .care-copy h3 {
    font-size: 21px;
  }

  .manifesto-section {
    grid-template-columns: 1fr;
  }

  .manifesto-mark {
    position: absolute;
    top: 55px;
    right: 20px;
    font-size: 170px;
  }

  .manifesto-content {
    z-index: 1;
  }

  .manifesto-lead {
    font-size: 16px;
  }

  .principles {
    grid-template-columns: 1fr;
    gap: 24px;
    margin-top: 48px;
  }

}

@media (prefers-reduced-motion: reduce) {
  .hero-image,
  .hero-kicker,
  .hero-line,
  .hero-copy,
  .hero-actions,
  .hero-meta,
  .scroll-line::after {
    animation: none;
  }

  .hero-image {
    opacity: 1;
    transform: none;
  }

  .scroll-line::after {
    transform: none;
  }

  .scene-card img,
  .scene-arrow,
  .care-arrow,
  .button svg,
  .section-link svg,
  .text-link span,
  .footer-top-link svg {
    transition-duration: 0.01ms;
  }

  .scene-card:hover img,
  .scene-card:focus-visible img {
    transform: none;
  }

  .icon-link:active,
  .menu-toggle:active,
  .button:active {
    transform: none;
    scale: none;
  }

  .button.is-pressed {
    filter: brightness(0.92);
    transform: none;
  }
}
</style>
