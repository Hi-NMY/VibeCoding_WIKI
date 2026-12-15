<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowUpRight,
  BookOpenText,
  Check,
  PackageCheck,
  PawPrint,
  ShieldCheck,
  Store,
  Truck,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { getHotProducts } from '@/api/catalog/products'
import { getArticles } from '@/api/content/articles'
import heroImage from '@/assets/images/hero-pets-toys.webp'
import storyCatImage from '@/assets/images/story-cat-fish.webp'
import dogPetImage from '@/assets/images/pets/dog.webp'
import catPetImage from '@/assets/images/pets/cat.webp'
import hamsterPetImage from '@/assets/images/pets/optimized/hamster-v2-800.webp'
import rabbitPetImage from '@/assets/images/pets/optimized/rabbit-1200.webp'
import birdPetImage from '@/assets/images/pets/optimized/bird-v2-828.webp'
import carrotImage from '@/assets/images/products/carrot.webp'
import duckImage from '@/assets/images/products/duck.webp'
import ropeImage from '@/assets/images/products/rope.webp'
import fishImage from '@/assets/images/products/fish.webp'
import dinoImage from '@/assets/images/products/dino.webp'
import flowerImage from '@/assets/images/products/flower.webp'

gsap.registerPlugin(ScrollTrigger)

const PET_PIN_SCROLL_SCREENS = 1.6

const products = [
  { name: '蓝色小鱼', meta: '猫咪 · 轻咬陪伴', price: '¥36', image: fishImage, tag: '低敏面料' },
  { name: '绿背小恐龙', meta: '中型犬 · 互动巡回', price: '¥58', image: dinoImage, tag: '耐咬' },
  { name: '绒球小花', meta: '幼宠 · 柔和发声', price: '¥42', image: flowerImage, tag: '新增规格' },
]
const hotProducts = ref(products)

const petTypes = [
  {
    name: '狗狗',
    subtitle: '耐咬与巡回',
    mark: '汪',
    color: '#ffe2a4',
    image: dogPetImage,
    title: '对狗狗来说，快乐是追出去，再叼回来。',
    text: '耐磨面料、扎实缝线和合适回弹，才接得住它每天旺盛的精力。',
  },
  {
    name: '猫咪',
    subtitle: '轻盈与逗趣',
    mark: '喵',
    color: '#dce8ef',
    image: catPetImage,
    title: '猫咪喜欢的，是扑出去那一下的惊喜。',
    text: '轻巧、好拨动、能发出细碎反馈的小玩具，更接近它天生的捕猎节奏。',
  },
  {
    name: '仓鼠',
    subtitle: '小尺寸探索',
    mark: '哈',
    color: '#ffe3cf',
    image: hamsterPetImage,
    title: '小仓鼠的快乐，尺寸要先刚刚好。',
    text: '避免过重和易脱落的小零件，让啃咬、搬动和探索都更安心。',
  },
  {
    name: '兔子',
    subtitle: '磨牙与嗅闻',
    mark: '兔',
    color: '#e6e7d4',
    image: rabbitPetImage,
    title: '兔子的安全感，从一件能安心咬的玩具开始。',
    text: '天然材质、可啃咬结构和藏食乐趣，比鲜艳外表更值得优先考虑。',
  },
  {
    name: '小鸟',
    subtitle: '轻巧与互动',
    mark: '啾',
    color: '#d9e4f6',
    image: birdPetImage,
    title: '小鸟的好奇心，需要轻巧又安全的回应。',
    text: '适合抓握的木质与小件组合，让它有事可做，也保持活动空间清爽。',
  },
]

const selectionSteps = [
  { title: '先看体型', text: '太大不好抱，太小又有误吞风险，尺寸要跟着它走。' },
  { title: '再看嘴感', text: '轻咬、适度还是强力啃咬，决定面料、缝线和填充。' },
  { title: '最后看玩法', text: '巡回、嗅闻、磨牙或陪伴，玩具要接住它真正爱做的事。' },
]

const knowledgeFallbacks = [
  {
    category: '玩具安全',
    title: '宠物咬合力不同，玩具的“耐咬”也不能一概而论',
    image: carrotImage,
    readTime: '4 分钟',
  },
  {
    category: '清洁保养',
    title: '毛绒玩具怎么洗，才不会越洗越硬',
    image: ropeImage,
    readTime: '5 分钟',
  },
  {
    category: '新手陪伴',
    title: '第一次带幼宠回家，先准备哪三种玩具',
    image: heroImage,
    readTime: '3 分钟',
  },
]
const knowledgePreview = ref([])

const services = [
  { icon: ShieldCheck, title: '安全材质', text: '面料与填充信息清楚可查' },
  { icon: PackageCheck, title: '适配筛选', text: '按宠物类型、体型和咬合强度挑选' },
  { icon: Truck, title: '灵活收货', text: '支持快递配送或固定门店自提' },
  { icon: Store, title: '售后安心', text: '订单、评价和售后进度有迹可循' },
]

const petPinSection = ref(null)
const petPinStage = ref(null)
const activePetIndex = ref(0)
const heroMotionReady = ref(false)
const petMotionEnabled = ref(
  window.matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)').matches,
)

const activePet = computed(() => petTypes[activePetIndex.value])

let media
let petTrigger
let petModeQuery
let refreshFrame
let disposed = false

function updatePetMode(event) {
  petMotionEnabled.value = event.matches
}

function activatePet(index) {
  if (!petTrigger) return
  const target =
    petTrigger.start + ((petTrigger.end - petTrigger.start) * index) / (petTypes.length - 1)
  window.scrollTo({ behavior: 'smooth', top: target + 2 })
}

async function loadHotProducts() {
  try {
    const list = await getHotProducts()
    hotProducts.value = list.map((item) => {
      const fallback =
        products.find((product) => product.name === item.productName) ||
        products.find((product) => product.name.includes("恐龙") && item.productName.includes("恐龙")) ||
        products.find((product) => product.name === "绒球小花" && item.productName.includes("鸟"))
      const sku = item.skus.find((value) => value.status === 1 && value.stock > 0)
      return {
        id: item.id,
        name: item.productName,
        meta: `${item.categoryName} · ${item.petTypes.length} 种宠物适配`,
        price: `¥${Number(sku?.price || item.skus[0]?.price || 0).toFixed(0)}`,
        image: fallback?.image || sku?.imageUrl || item.mainImageUrl,
        tag: item.netSalesCount > 80 ? '热销' : '本周精选',
      }
    })
  } catch {
    hotProducts.value = products
  }
}

async function loadKnowledgePreview() {
  try {
    const articles = await getArticles()
    knowledgePreview.value = (articles || []).slice(0, 3).map((article) => {
      const fallback = knowledgeFallbacks.find((item) => item.title === article.title)
      return {
        id: article.id,
        category: article.categoryName,
        title: article.title,
        image: article.imageUrl || fallback?.image || heroImage,
        readTime: article.readTime,
      }
    })
  } catch {
    knowledgePreview.value = []
  }
}

onMounted(async () => {
  media = gsap.matchMedia()
  petModeQuery = window.matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)')
  petModeQuery.addEventListener('change', updatePetMode)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroMotionReady.value = true
  }

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const copyTargets = gsap.utils.toArray('.hero-copy > *')
    const collageTargets = gsap.utils.toArray('.hero .photo, .hero .note, .hero .ticket')
    const finalRotation = (index, element) => {
      if (element.classList.contains('note')) return -3
      if (element.classList.contains('ticket')) return 2
      if (element.classList.contains('photo-main')) return 2
      if (element.classList.contains('photo-carrot')) return -8
      if (element.classList.contains('photo-duck')) return 7
      if (element.classList.contains('photo-rope')) return -4
      return 0
    }

    gsap.set(copyTargets, { autoAlpha: 0, y: 18 })
    gsap.set(collageTargets, {
      autoAlpha: 0,
      rotate: finalRotation,
      scale: 0.92,
      y: 26,
    })

    heroMotionReady.value = true

    gsap.to(copyTargets, {
      autoAlpha: 1,
      duration: 0.55,
      ease: 'power2.out',
      stagger: 0.07,
      y: 0,
    })

    gsap.to(collageTargets, {
      autoAlpha: 1,
      duration: 0.7,
      ease: 'back.out(1.3)',
      rotate: finalRotation,
      scale: 1,
      stagger: 0.08,
      y: 0,
    })
  })

  await Promise.all([
    loadHotProducts(),
    loadKnowledgePreview(),
  ])
  await nextTick()

  if (disposed) return

  media.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
    petTrigger = ScrollTrigger.create({
      anticipatePin: 1,
      end: () => `+=${window.innerHeight * PET_PIN_SCROLL_SCREENS}`,
      onUpdate: (self) => {
        const nextIndex = Math.min(
          petTypes.length - 1,
          Math.round(self.progress * (petTypes.length - 1)),
        )
        activePetIndex.value = nextIndex
      },
      pin: petPinStage.value,
      pinSpacing: true,
      start: 'top 86px',
      trigger: petPinSection.value,
    })

    return () => {
      petTrigger = null
    }
  })

  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.weekly-shelf .shelf-intro, .weekly-shelf .product-card', {
      autoAlpha: 0,
      duration: 0.55,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '.weekly-shelf',
        start: 'top 78%',
        once: true,
      },
      stagger: 0.08,
      y: 32,
    })

    gsap.fromTo(
      '.choose-photo img',
      { scale: 1.16, yPercent: -3 },
      {
        ease: 'none',
        scale: 1,
        scrollTrigger: {
          end: 'bottom top',
          scrub: true,
          start: 'top bottom',
          trigger: '.choose-section',
        },
        yPercent: 3,
      },
    )

    gsap.from('.choose-copy > *', {
      autoAlpha: 0,
      duration: 0.55,
      ease: 'power2.out',
      scrollTrigger: {
        start: 'top 82%',
        once: true,
        trigger: '.choose-section',
      },
      stagger: 0.06,
      y: 26,
    })

    gsap.from('.knowledge-card', {
      autoAlpha: 0,
      duration: 0.5,
      ease: 'power2.out',
      scrollTrigger: {
        start: 'top 82%',
        once: true,
        trigger: '.knowledge-band',
      },
      stagger: 0.07,
      y: 24,
    })

    gsap.from('.about-copy > *', {
      autoAlpha: 0,
      duration: 0.5,
      ease: 'power2.out',
      scrollTrigger: {
        start: 'top 84%',
        once: true,
        trigger: '.about-band',
      },
      stagger: 0.05,
      y: 22,
    })

    gsap.from('.service-item', {
      autoAlpha: 0,
      duration: 0.42,
      ease: 'power2.out',
      scrollTrigger: {
        start: 'top 85%',
        once: true,
        trigger: '.service-band',
      },
      stagger: 0.06,
      y: 18,
    })

    gsap.from('.closing-copy > *', {
      autoAlpha: 0,
      duration: 0.5,
      ease: 'power2.out',
      scrollTrigger: {
        start: 'top 84%',
        once: true,
        trigger: '.closing',
      },
      stagger: 0.06,
      y: 22,
    })
  })

  // Pin spacing changes downstream trigger positions, so recalculate after layout settles.
  refreshFrame = requestAnimationFrame(() => {
    requestAnimationFrame(() => ScrollTrigger.refresh())
  })
})

onBeforeUnmount(() => {
  disposed = true
  petModeQuery?.removeEventListener('change', updatePetMode)
  if (refreshFrame) cancelAnimationFrame(refreshFrame)
  media?.revert()
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
})
</script>

<template>
  <div class="home-page" :class="{ 'is-hero-pending': !heroMotionReady }">
    <AppHeader />

    <main>
      <section class="hero">
        <div class="hero-inner">
          <div class="hero-copy">
            <p class="kicker">不是所有玩具，都适合每只毛孩子</p>
            <h1>让快乐<br /><span>刚刚好合身</span></h1>
            <span class="squiggle" aria-hidden="true"></span>
            <p class="hero-description">
              从体型、咬合力和玩法出发，挑到真正会被玩很久的那一个。少一点盲目购买，多一点尾巴摇不停的下午。
            </p>
            <div class="hero-actions">
              <RouterLink class="primary-link" to="/products">从宠物档案开始</RouterLink>
              <a class="secondary-link" href="#weekly-shelf">直接逛本周精选 →</a>
            </div>
          </div>

          <div class="collage" aria-label="宠物与本周精选玩具">
            <div class="note">
              <PawPrint :size="20" :stroke-width="2.5" aria-hidden="true" />
              <span>先懂它<br />再挑玩具</span>
            </div>
            <figure class="photo photo-main">
              <img :src="heroImage" alt="柯基、猫咪与毛绒玩具" />
            </figure>
            <figure class="photo photo-carrot">
              <img :src="carrotImage" alt="胡萝卜毛绒玩具" />
            </figure>
            <figure class="photo photo-duck">
              <img :src="duckImage" alt="黄色小鸭玩具" />
            </figure>
            <figure class="photo photo-rope">
              <img :src="ropeImage" alt="天然棉绳球" />
            </figure>
            <div class="ticket"><b>12,486 位</b>主人已完成玩具选择</div>
          </div>
        </div>
      </section>

      <section id="weekly-shelf" class="weekly-shelf">
        <div class="shelf-intro">
          <div>
            <p>本周货架</p>
            <h2>摸起来软，<br />咬起来有数</h2>
            <span>每件玩具都标明适配体型与啃咬强度。</span>
          </div>
          <RouterLink to="/products">查看全部 {{ hotProducts.length }} 件 →</RouterLink>
        </div>

        <RouterLink
          v-for="product in hotProducts"
          :key="product.id || product.name"
          class="product-card"
          :to="product.id ? `/products/${product.id}` : '/products'"
        >
          <span class="product-tag">{{ product.tag }}</span>
          <img :src="product.image" :alt="product.name" />
          <div class="product-copy">
            <div>
              <h3>{{ product.name }}</h3>
              <p>{{ product.meta }}</p>
            </div>
            <b>{{ product.price }}</b>
          </div>
        </RouterLink>
      </section>

      <section
        ref="petPinSection"
        class="pet-pin-section"
        :class="{ 'is-static': !petMotionEnabled }"
      >
        <div ref="petPinStage" class="pet-pin-stage" :class="{ 'is-disabled': !petMotionEnabled }">
          <div class="section-shell pet-pin-inner">
            <div class="pet-pin-copy">
              <p class="section-kicker">SHOP BY PET</p>
              <h2>先从这里，<br />找到它的那一类。</h2>
              <p class="pet-pin-lead">向下滚动，看看不同类型的毛孩子，分别需要怎样的一件玩具。</p>

              <div class="pet-switcher" role="list" aria-label="宠物类型">
                <button
                  v-for="(pet, index) in petTypes"
                  :key="pet.name"
                  class="pet-switch"
                  :class="{ 'is-active': index === activePetIndex }"
                  type="button"
                  role="listitem"
                  @click="activatePet(index)"
                >
                  <span class="pet-switch-index">0{{ index + 1 }}</span>
                  <span class="pet-switch-mark" :style="{ background: pet.color }">{{
                    pet.mark
                  }}</span>
                  <span class="pet-switch-copy">
                    <strong>{{ pet.name }}</strong>
                    <small>{{ pet.subtitle }}</small>
                  </span>
                </button>
              </div>

              <div class="pet-progress" aria-hidden="true">
                <span
                  :style="{ width: `${((activePetIndex + 1) / petTypes.length) * 100}%` }"
                ></span>
              </div>
            </div>

            <div class="pet-stage">
              <Transition name="pet-swap" mode="out-in">
                <figure :key="activePet.name" class="pet-stage-image">
                  <img :src="activePet.image" :alt="`${activePet.name}与适合它的玩具`" />
                  <div class="pet-stage-shade"></div>
                  <figcaption>
                    <span>{{ activePet.name }}</span>
                    <b>0{{ activePetIndex + 1 }} / 05</b>
                  </figcaption>
                </figure>
              </Transition>
              <div class="pet-stage-copy" aria-live="polite">
                <h3>{{ activePet.title }}</h3>
                <p>{{ activePet.text }}</p>
                <RouterLink to="/products">查看{{ activePet.name }}玩具 →</RouterLink>
              </div>
            </div>
          </div>
        </div>

        <div class="section-shell pet-static" :class="{ 'is-disabled': petMotionEnabled }">
          <header>
            <p class="section-kicker">SHOP BY PET</p>
            <h2>先从这里，<br />找到它的那一类。</h2>
          </header>
          <div class="pet-static-grid">
            <RouterLink
              v-for="pet in petTypes"
              :key="pet.name"
              class="pet-static-card"
              to="/products"
            >
              <img :src="pet.image" :alt="`${pet.name}与适合它的玩具`" />
              <div>
                <span class="pet-static-mark" :style="{ background: pet.color }">{{
                  pet.mark
                }}</span>
                <strong>{{ pet.name }}</strong>
                <small>{{ pet.subtitle }}</small>
                <ArrowUpRight :size="18" aria-hidden="true" />
              </div>
            </RouterLink>
          </div>
        </div>
      </section>

      <section class="choose-section">
        <div class="section-shell choose-grid">
          <figure class="choose-photo">
            <img :src="storyCatImage" alt="猫咪正在拨弄蓝色小鱼玩具" />
            <figcaption>合适的玩具，不靠猜。</figcaption>
          </figure>
          <div class="choose-copy">
            <p class="section-kicker">HOW WE CHOOSE</p>
            <h2>不是把所有玩具<br />都带回家。</h2>
            <p class="choose-lead">从宠物的真实习惯出发，把“看起来可爱”变成“它愿意反复玩”。</p>
            <ol class="selection-steps">
              <li v-for="(step, index) in selectionSteps" :key="step.title">
                <span class="step-index">0{{ index + 1 }}</span>
                <div>
                  <strong>{{ step.title }}</strong>
                  <p>{{ step.text }}</p>
                </div>
                <Check :size="18" aria-hidden="true" />
              </li>
            </ol>
            <RouterLink class="text-link" to="/products">查看适配玩具 →</RouterLink>
          </div>
        </div>
      </section>

      <section class="knowledge-band">
        <div class="section-shell">
          <header class="section-heading">
            <div>
              <p class="section-kicker">FROM THE JOURNAL</p>
              <h2>养宠路上，<br />多懂一点。</h2>
            </div>
            <RouterLink class="text-link" to="/knowledge">查看全部小知识 →</RouterLink>
          </header>

          <div class="knowledge-grid">
            <RouterLink
              v-for="post in knowledgePreview"
              :key="post.title"
              class="knowledge-card"
              :to="{ path: '/knowledge', query: { article: post.id } }"
            >
              <img :src="post.image" :alt="post.title" />
              <div class="knowledge-card-copy">
                <span>{{ post.category }}</span>
                <h3>{{ post.title }}</h3>
                <small><BookOpenText :size="15" aria-hidden="true" />{{ post.readTime }}</small>
              </div>
            </RouterLink>
          </div>
        </div>
      </section>

      <section class="about-band">
        <div class="section-shell about-band-inner">
          <div class="about-copy">
            <p class="section-kicker">ABOUT MAOQIU LAB</p>
            <h2>我们想先懂它，<br />再推荐玩具。</h2>
            <p>
              毛球研究所记录体型、材质、咬合力和玩法，把选玩具这件事做得更具体，也把每一次陪伴放得更长。
            </p>
            <RouterLink class="light-link" to="/about">认识毛球研究所 →</RouterLink>
          </div>
          <div class="about-mark" aria-hidden="true">
            <PawPrint :size="92" :stroke-width="1.2" />
            <span>Good toys<br />Good days</span>
          </div>
        </div>
      </section>

      <section class="service-band">
        <div class="section-shell service-grid">
          <article v-for="service in services" :key="service.title" class="service-item">
            <component :is="service.icon" :size="29" :stroke-width="1.7" aria-hidden="true" />
            <div>
              <h3>{{ service.title }}</h3>
              <p>{{ service.text }}</p>
            </div>
          </article>
        </div>
      </section>

      <section class="closing">
        <div class="section-shell closing-inner">
          <div class="closing-copy">
            <p class="section-kicker">ONE GOOD TOY AT A TIME</p>
            <h2>让下一件玩具，<br />真的适合它。</h2>
            <RouterLink class="primary-link" to="/products"
              >去发现好物 <ArrowUpRight :size="18" aria-hidden="true"
            /></RouterLink>
          </div>
          <div class="closing-note">
            <PawPrint :size="52" :stroke-width="1.4" aria-hidden="true" />
            <p>柔软的、耐咬的、会响的、能寻味的——从它的习惯开始选。</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
}

.home-page.is-hero-pending .hero-copy > *,
.home-page.is-hero-pending .hero .photo,
.home-page.is-hero-pending .hero .note,
.home-page.is-hero-pending .hero .ticket {
  opacity: 0;
  visibility: hidden;
}

.hero {
  background:
    radial-gradient(circle at 91% 7%, rgba(245, 200, 76, 0.36) 0 7vw, transparent 7.1vw),
    var(--canvas);
  min-height: calc(100svh - 86px);
}

.hero-inner {
  align-items: center;
  display: grid;
  gap: clamp(34px, 4vw, 86px);
  grid-template-columns: minmax(0, 1.03fr) minmax(0, 0.97fr);
  margin: 0 auto;
  max-width: var(--content-max);
  min-height: calc(100svh - 86px);
  padding: clamp(40px, 4.5vh, 76px) var(--page-gutter);
}

.hero-copy {
  max-width: 980px;
  position: relative;
  z-index: 2;
}

.kicker {
  background: var(--sun);
  border-radius: 7px;
  display: inline-block;
  font-size: clamp(11px, 0.62vw, 14px);
  font-weight: 900;
  letter-spacing: 1px;
  margin: 0;
  padding: 9px 14px;
  transform: rotate(-2deg);
}

h1 {
  font-size: clamp(68px, 5.4vw, 132px);
  font-weight: 950;
  letter-spacing: clamp(-6px, -0.28vw, -2px);
  line-height: 1.14;
  margin: clamp(24px, 2.2vw, 40px) 0 0;
}

h1 span {
  color: var(--coral-ink);
}

.squiggle {
  background: repeating-linear-gradient(
    165deg,
    transparent 0 9px,
    var(--mint) 10px 14px,
    transparent 15px 21px
  );
  clip-path: polygon(0 60%, 100% 0, 100% 60%, 0 100%);
  display: block;
  height: 18px;
  margin: 18px 0;
  max-width: 520px;
  width: 51%;
}

.hero-description {
  color: var(--muted-ink);
  font-size: clamp(15px, 0.93vw, 20px);
  font-weight: 600;
  line-height: 1.8;
  margin: 0;
  max-width: 710px;
}

.hero-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: clamp(28px, 2.8vw, 48px);
}

.primary-link {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-size: clamp(14px, 0.78vw, 17px);
  font-weight: 900;
  padding: 16px 26px;
  text-decoration: none;
  transform: rotate(-1deg);
  transition:
    transform 180ms ease,
    box-shadow 180ms ease;
}

.primary-link:hover {
  box-shadow: 0 12px 26px rgba(37, 54, 69, 0.18);
  transform: translateY(-3px) rotate(-1deg);
}

.primary-link:active {
  transform: translateY(0) scale(0.98) rotate(-1deg);
}

.secondary-link {
  border-bottom: 2px solid currentColor;
  font-size: clamp(14px, 0.78vw, 17px);
  font-weight: 900;
  padding-bottom: 5px;
  text-decoration: none;
}

.collage {
  height: min(64vw, 790px);
  max-height: 790px;
  min-height: 530px;
  position: relative;
}

.photo {
  background: #fffdf8;
  border: 8px solid #fffdf8;
  box-shadow: 0 24px 48px rgba(37, 54, 69, 0.17);
  margin: 0;
  overflow: hidden;
  position: absolute;
}

.photo img {
  display: block;
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.photo-main {
  border-radius: 28px 28px 96px 28px;
  height: 72%;
  right: 0;
  top: 3%;
  transform: rotate(2deg);
  width: 79%;
}

.photo-main img {
  object-position: 60% center;
}

.photo-carrot {
  border-radius: 20px;
  bottom: 19%;
  height: 31%;
  left: 1%;
  transform: rotate(-8deg);
  width: 28%;
}

.photo-duck {
  border-radius: 20px;
  bottom: 2%;
  height: 27%;
  right: 4%;
  transform: rotate(7deg);
  width: 25%;
}

.photo-rope {
  border-radius: 20px;
  bottom: 2%;
  height: 24%;
  right: 29%;
  transform: rotate(-4deg);
  width: 22%;
}

.note {
  align-items: flex-start;
  background: #ffe08c;
  border-radius: 4px;
  box-shadow: 0 10px 24px rgba(37, 54, 69, 0.14);
  color: var(--ink);
  display: flex;
  font-family: var(--font-display);
  font-size: clamp(18px, 1.35vw, 32px);
  font-weight: 950;
  gap: 8px;
  left: 18%;
  letter-spacing: -2px;
  line-height: 1.2;
  padding: 18px 20px;
  position: absolute;
  top: 1%;
  transform: rotate(-3deg);
  z-index: 4;
}

.note::after {
  background: var(--coral-ink);
  bottom: 7px;
  content: '';
  height: 3px;
  left: 18px;
  position: absolute;
  transform: rotate(-1deg);
  width: 54%;
}

.ticket {
  background: var(--mint);
  border-radius: 7px;
  bottom: 21%;
  font-size: clamp(11px, 0.68vw, 15px);
  font-weight: 900;
  left: 50%;
  padding: 13px 16px;
  position: absolute;
  transform: rotate(2deg);
  z-index: 5;
}

.ticket b {
  display: block;
  font-size: clamp(18px, 1.25vw, 28px);
  margin-bottom: 2px;
}

.weekly-shelf {
  background: var(--canvas);
  display: grid;
  gap: clamp(18px, 1.2vw, 28px);
  grid-template-columns: 0.9fr repeat(3, 1fr);
  margin: 0 auto;
  max-width: var(--content-max);
  padding: clamp(56px, 5vw, 96px) var(--page-gutter) 96px;
  scroll-margin-top: 86px;
}

.shelf-intro {
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 330px;
  padding: 28px;
}

.shelf-intro p {
  color: var(--sun);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0;
}

.shelf-intro h2 {
  font-size: clamp(28px, 1.9vw, 44px);
  letter-spacing: -2px;
  line-height: 1.2;
  margin: 16px 0;
}

.shelf-intro span {
  color: rgba(255, 255, 255, 0.72);
  display: block;
  font-size: 14px;
  line-height: 1.7;
}

.shelf-intro a {
  color: var(--sun);
  font-size: 14px;
  font-weight: 900;
  text-decoration: none;
}

.product-card {
  background: #fffdf8;
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(37, 54, 69, 0.08);
  color: inherit;
  display: block;
  min-width: 0;
  overflow: hidden;
  padding: 12px;
  position: relative;
  text-decoration: none;
}

.product-card img {
  aspect-ratio: 4 / 3;
  border-radius: 12px;
  display: block;
  object-fit: cover;
  width: 100%;
}

.product-tag {
  background: var(--sun);
  border-radius: 6px;
  font-size: 11px;
  font-weight: 900;
  left: 24px;
  padding: 7px 10px;
  position: absolute;
  top: 24px;
}

.product-copy {
  align-items: end;
  display: flex;
  gap: 14px;
  justify-content: space-between;
  padding: 18px 8px 8px;
}

.product-copy h3 {
  font-size: 19px;
  margin: 0;
}

.product-copy p {
  color: #52616a;
  font-size: 13px;
  margin: 5px 0 0;
}

.product-copy b {
  color: var(--coral-ink);
  font-size: 20px;
  white-space: nowrap;
}

.section-shell {
  margin: 0 auto;
  max-width: var(--content-max);
  padding-inline: var(--page-gutter);
}

.section-kicker {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 16px;
}

.pet-pin-section {
  background: #fffdf8;
  border-bottom: 1px solid var(--line);
  border-top: 1px solid var(--line);
  min-height: calc(100svh - 86px);
}

.pet-pin-stage {
  background: #fffdf8;
  height: calc(100svh - 86px);
  min-height: 680px;
  overflow: hidden;
}

.pet-pin-stage.is-disabled,
.pet-static.is-disabled {
  display: none;
}

.pet-pin-inner {
  align-items: center;
  display: grid;
  gap: clamp(54px, 6vw, 132px);
  grid-template-columns: minmax(390px, 0.72fr) minmax(0, 1.28fr);
  height: 100%;
  min-height: 680px;
  padding-block: clamp(44px, 4vh, 64px);
}

.pet-pin-copy h2,
.section-heading h2,
.choose-copy h2,
.about-copy h2,
.closing-copy h2 {
  font-size: clamp(42px, 3.25vw, 72px);
  letter-spacing: -3.5px;
  line-height: 1.26;
  margin: 0;
}

.pet-pin-lead {
  color: var(--muted-ink);
  font-size: 15px;
  line-height: 1.8;
  margin: 22px 0 0;
  max-width: 510px;
}

.pet-switcher {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 28px;
  max-width: 560px;
}

.pet-switch {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 12px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  gap: 12px;
  grid-template-columns: 32px 46px 1fr;
  padding: 9px 12px;
  text-align: left;
  transition:
    background 180ms ease,
    opacity 180ms ease,
    transform 180ms ease;
  width: 100%;
}

.pet-switch:hover {
  background: var(--canvas);
}

.pet-switch.is-active {
  background: var(--canvas);
  transform: translateX(7px);
}

.pet-switch-index {
  color: var(--muted-ink);
  font-size: 11px;
  font-weight: 900;
}

.pet-switch-mark {
  align-items: center;
  border-radius: 50%;
  display: flex;
  font-family: var(--font-display);
  font-size: 16px;
  height: 42px;
  justify-content: center;
  width: 42px;
}

.pet-switch-copy strong,
.pet-switch-copy small {
  display: block;
}

.pet-switch-copy strong {
  font-size: 15px;
}

.pet-switch-copy small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 3px;
}

.pet-progress {
  background: #e8e0d2;
  border-radius: 999px;
  height: 3px;
  margin-top: 26px;
  max-width: 420px;
  overflow: hidden;
}

.pet-progress span {
  background: var(--coral);
  border-radius: inherit;
  display: block;
  height: 100%;
  transition: width 320ms ease;
}

.pet-stage {
  height: min(76vh, 960px);
  min-height: 590px;
  position: relative;
}

.pet-stage-image {
  border-radius: 28px 28px 110px 28px;
  box-shadow: 0 28px 70px rgba(37, 54, 69, 0.16);
  height: 100%;
  margin: 0;
  overflow: hidden;
  position: relative;
}

.pet-stage-image img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.pet-stage-shade {
  background: linear-gradient(0deg, rgba(22, 38, 48, 0.46), transparent 45%);
  inset: 0;
  pointer-events: none;
  position: absolute;
}

.pet-stage-image figcaption {
  color: #fff;
  display: flex;
  font-size: 13px;
  font-weight: 900;
  justify-content: space-between;
  left: 32px;
  letter-spacing: 1px;
  position: absolute;
  right: 32px;
  top: 28px;
}

.pet-stage-image figcaption span {
  background: rgba(255, 253, 248, 0.9);
  border-radius: 999px;
  color: var(--ink);
  padding: 8px 14px;
}

.pet-stage-image figcaption b {
  background: var(--ink);
  border-radius: 999px;
  padding: 8px 12px;
}

.pet-stage-copy {
  background: rgba(255, 253, 248, 0.94);
  border-radius: 18px 18px 18px 62px;
  bottom: 28px;
  box-shadow: 0 18px 44px rgba(37, 54, 69, 0.16);
  left: 28px;
  max-width: 610px;
  padding: 24px 28px;
  position: absolute;
}

.pet-stage-copy h3 {
  font-size: clamp(24px, 1.55vw, 36px);
  letter-spacing: -1.3px;
  line-height: 1.35;
  margin: 0;
}

.pet-stage-copy p {
  color: var(--muted-ink);
  font-size: 14px;
  line-height: 1.7;
  margin: 10px 0 0;
}

.pet-stage-copy a {
  display: inline-block;
  font-size: 13px;
  font-weight: 900;
  margin-top: 15px;
  text-decoration: none;
}

.pet-swap-enter-active,
.pet-swap-leave-active {
  transition:
    opacity 220ms ease,
    transform 260ms ease;
}

.pet-swap-enter-from {
  opacity: 0;
  transform: translateX(20px) scale(1.01);
}

.pet-swap-leave-to {
  opacity: 0;
  transform: translateX(-16px) scale(0.99);
}

.pet-static {
  padding-block: clamp(68px, 6vw, 110px);
}

.pet-static header h2 {
  font-size: clamp(42px, 3.25vw, 72px);
  letter-spacing: -3.5px;
  line-height: 1.2;
  margin: 0;
}

.pet-static-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin-top: 38px;
}

.pet-static-card {
  color: var(--ink);
  min-width: 0;
  text-decoration: none;
}

.pet-static-card > img {
  aspect-ratio: 4 / 3;
  border-radius: 16px;
  object-fit: cover;
  width: 100%;
}

.pet-static-card > div {
  align-items: center;
  display: grid;
  gap: 7px 10px;
  grid-template-columns: auto 1fr auto;
  padding: 13px 2px;
}

.pet-static-mark {
  align-items: center;
  border-radius: 50%;
  display: flex;
  font-size: 14px;
  grid-row: span 2;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.pet-static-card strong {
  font-size: 15px;
}

.pet-static-card small {
  color: var(--muted-ink);
  font-size: 11px;
}

.pet-static-card svg {
  grid-column: 3;
  grid-row: 1 / span 2;
  opacity: 0.4;
}

.choose-section {
  padding-block: clamp(88px, 8vw, 150px);
}

.choose-grid {
  align-items: center;
  display: grid;
  gap: clamp(54px, 7vw, 140px);
  grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.9fr);
}

.choose-photo {
  border-radius: 26px 26px 110px 26px;
  box-shadow: 0 26px 64px rgba(37, 54, 69, 0.16);
  height: clamp(520px, 44vw, 760px);
  margin: 0;
  overflow: hidden;
  position: relative;
}

.choose-photo img {
  height: 110%;
  left: 0;
  object-fit: cover;
  object-position: 0 center;
  position: absolute;
  top: -5%;
  width: 125%;
}

.choose-photo figcaption {
  background: var(--sun);
  bottom: 28px;
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 900;
  left: 28px;
  padding: 13px 18px;
  position: absolute;
  transform: rotate(-3deg);
}

.choose-copy h2 {
  max-width: 720px;
}

.choose-lead {
  color: var(--muted-ink);
  font-size: 17px;
  line-height: 1.8;
  margin: 24px 0 0;
  max-width: 640px;
}

.selection-steps {
  border-top: 1px solid var(--line);
  list-style: none;
  margin: 36px 0 0;
  padding: 0;
}

.selection-steps li {
  align-items: start;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 18px;
  grid-template-columns: 42px 1fr 24px;
  padding: 20px 0;
}

.step-index {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
}

.selection-steps strong {
  font-size: 18px;
}

.selection-steps p {
  color: var(--muted-ink);
  font-size: 14px;
  line-height: 1.65;
  margin: 6px 0 0;
}

.selection-steps svg {
  color: #2d8d83;
}

.text-link,
.light-link {
  display: inline-flex;
  font-size: 15px;
  font-weight: 900;
  margin-top: 28px;
  padding-bottom: 5px;
  text-decoration: none;
}

.text-link {
  border-bottom: 2px solid var(--ink);
}

.knowledge-band {
  background: #fffdf8;
  padding-block: clamp(82px, 7vw, 128px);
}

.section-heading {
  align-items: end;
  display: flex;
  justify-content: space-between;
}

.section-heading .text-link {
  margin-bottom: 8px;
}

.knowledge-grid {
  display: grid;
  gap: 22px;
  grid-template-columns: 1.1fr 1fr 1fr;
  margin-top: 46px;
}

.knowledge-card {
  color: var(--ink);
  display: flex;
  flex-direction: column;
  min-width: 0;
  text-decoration: none;
}

.knowledge-card img {
  aspect-ratio: 4 / 3;
  border-radius: 18px;
  object-fit: cover;
  transition: transform 250ms ease;
  width: 100%;
}

.knowledge-card:hover img {
  transform: scale(1.025);
}

.knowledge-card-copy {
  padding: 20px 4px 0;
}

.knowledge-card-copy > span {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
}

.knowledge-card-copy h3 {
  font-size: clamp(21px, 1.4vw, 31px);
  letter-spacing: -1px;
  line-height: 1.3;
  margin: 12px 0 22px;
}

.knowledge-card-copy small {
  align-items: center;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 12px;
  gap: 7px;
}

.about-band {
  background: var(--ink);
  color: #fff;
  padding-block: clamp(80px, 7vw, 128px);
}

.about-band-inner {
  align-items: center;
  display: grid;
  gap: clamp(50px, 7vw, 150px);
  grid-template-columns: 1fr auto;
}

.about-band .section-kicker {
  color: var(--sun);
}

.about-copy h2 {
  max-width: 900px;
}

.about-copy > p:not(.section-kicker) {
  color: rgba(255, 255, 255, 0.72);
  font-size: 17px;
  line-height: 1.85;
  margin: 26px 0 0;
  max-width: 720px;
}

.light-link {
  border-bottom: 2px solid var(--sun);
  color: var(--sun);
}

.about-mark {
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  color: var(--sun);
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: clamp(240px, 18vw, 350px);
  justify-content: center;
  transform: rotate(-7deg);
  width: clamp(240px, 18vw, 350px);
}

.about-mark span {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 900;
  line-height: 1.2;
  text-align: center;
}

.service-band {
  background: var(--canvas);
  padding-block: 64px;
}

.service-grid {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(4, 1fr);
}

.service-item {
  align-items: start;
  background: #fffdf8;
  display: flex;
  gap: 15px;
  min-height: 150px;
  padding: 28px;
}

.service-item:first-child {
  border-radius: 16px 0 0 16px;
}

.service-item:last-child {
  border-radius: 0 16px 16px 0;
}

.service-item h3 {
  font-size: 17px;
  margin: 0;
}

.service-item p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.6;
  margin: 8px 0 0;
}

.closing {
  background: var(--sun);
  padding-block: clamp(74px, 6vw, 112px);
}

.closing-inner {
  align-items: end;
  display: flex;
  gap: 40px;
  justify-content: space-between;
}

.closing-copy h2 {
  max-width: 980px;
}

.closing .primary-link {
  align-items: center;
  display: inline-flex;
  gap: 10px;
  margin-top: 34px;
}

.closing .section-kicker {
  color: var(--ink);
}

.closing-note {
  align-items: center;
  display: flex;
  gap: 16px;
  max-width: 370px;
  padding-bottom: 8px;
}

.closing-note p {
  font-size: 14px;
  line-height: 1.7;
  margin: 0;
}

@media (max-width: 1100px) {
  .hero-inner {
    grid-template-columns: 1fr;
  }

  .collage {
    height: 680px;
    justify-self: center;
    width: min(100%, 900px);
  }

  .weekly-shelf {
    grid-template-columns: repeat(2, 1fr);
  }

  .pet-band-inner,
  .choose-grid,
  .about-band-inner {
    grid-template-columns: 1fr;
  }

  .pet-pin-inner {
    gap: 36px;
    grid-template-columns: minmax(310px, 0.84fr) minmax(0, 1.16fr);
  }

  .choose-photo {
    height: 560px;
  }

  .knowledge-grid {
    grid-template-columns: 1fr 1fr;
  }

  .knowledge-card:last-child {
    grid-column: 1 / -1;
    max-width: 50%;
  }

  .service-grid {
    grid-template-columns: 1fr 1fr;
  }

  .service-item:first-child,
  .service-item:last-child {
    border-radius: 0;
  }

  .closing-inner {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 680px) {
  .hero {
    min-height: auto;
  }

  .hero-inner {
    gap: 26px;
    min-height: auto;
    padding-block: 38px 44px;
  }

  h1 {
    font-size: 58px;
    letter-spacing: -4px;
    margin-top: 24px;
  }

  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .collage {
    height: 480px;
    min-height: 0;
  }

  .photo-main {
    border-width: 6px;
    width: 83%;
  }

  .note {
    font-size: 20px;
    left: 4%;
    padding: 13px 15px;
  }

  .ticket {
    left: 42%;
  }

  .weekly-shelf {
    grid-template-columns: 1fr;
    padding-bottom: 64px;
  }

  .shelf-intro {
    min-height: 260px;
  }

  .pet-static,
  .knowledge-band {
    padding-block: 62px;
  }

  .section-heading h2,
  .choose-copy h2,
  .about-copy h2,
  .closing-copy h2 {
    font-size: 42px;
    letter-spacing: -2px;
  }

  .knowledge-grid,
  .service-grid {
    grid-template-columns: 1fr;
  }

  .pet-static-grid {
    grid-template-columns: 1fr;
  }

  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
  }

  .knowledge-card:last-child {
    grid-column: auto;
    max-width: none;
  }

  .choose-grid {
    gap: 36px;
  }

  .choose-photo {
    border-radius: 22px 22px 80px 22px;
    height: 430px;
  }

  .about-mark {
    height: 230px;
    justify-self: center;
    width: 230px;
  }

  .service-item:first-child,
  .service-item:last-child {
    border-radius: 14px;
  }

  .closing-inner {
    align-items: flex-start;
  }

  .closing-note {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
