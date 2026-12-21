<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowRight, ArrowUpRight } from '@lucide/vue'
import { listConsumerProducts } from '@/api/catalog/products'
import { listConsumerScenes } from '@/api/catalog/scenes'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { normalizeProduct, normalizeScene } from '@/lib/catalog-presenter'

const pageRoot = ref(null)
const scenes = ref([])
const products = ref([])
useReveal(pageRoot)

const sceneGroups = computed(() =>
  scenes.value.map((scene) => ({
    ...scene,
    products: products.value
      .filter((product) => product.sceneIds.includes(scene.id))
      .slice(0, 3),
  })),
)

const featuredScene = computed(() => sceneGroups.value[0])
const remainingScenes = computed(() => sceneGroups.value.slice(1))

function formatPrice(value) {
  return `¥${Number(value).toLocaleString('zh-CN')}`
}

async function loadScenes() {
  const [sceneResult, productResult] = await Promise.allSettled([
    listConsumerScenes(),
    listConsumerProducts({ pageNum: 1, pageSize: 100, sortBy: 'default' }),
  ])
  if (sceneResult.status === 'fulfilled') {
    scenes.value = sceneResult.value.map(normalizeScene)
  }
  if (productResult.status === 'fulfilled') {
    products.value = (productResult.value.content || []).map(normalizeProduct)
  }
}

onMounted(loadScenes)
</script>

<template>
  <div ref="pageRoot" class="storefront-page scene-page">
    <SiteHeader />

    <main class="storefront-main">
      <section class="scene-hero storefront-shell">
        <div class="scene-hero-copy reveal">
          <p class="storefront-eyebrow">SCENES / 场景导购</p>
          <h1 class="storefront-title">从一个房间开始，<br />找到生活的尺度</h1>
          <p class="storefront-copy">
            不先按品类寻找，而是从一天发生的动作出发。客厅的相聚、餐厅的围坐、卧室的停顿，
            都会给出不同的家具尺度与材质答案。
          </p>
        </div>

        <RouterLink
          v-if="featuredScene"
          class="featured-scene reveal"
          :to="`/products?scene=${featuredScene.id}`"
        >
          <img
            v-image-state
            :src="featuredScene.image"
            :srcset="`${featuredScene.imageSmall} 960w, ${featuredScene.image} 1600w`"
            sizes="(max-width: 1080px) 100vw, 62vw"
            :alt="featuredScene.alt"
            width="1600"
            height="900"
            fetchpriority="high"
            loading="eager"
          />
          <div class="featured-scene-overlay" aria-hidden="true"></div>
          <div class="featured-scene-copy">
            <span>01 / {{ featuredScene.english }}</span>
            <h2>{{ featuredScene.name }}</h2>
            <p>{{ featuredScene.description }}</p>
            <span class="featured-scene-link">
              查看场景家具
              <ArrowUpRight :size="18" :stroke-width="1.5" />
            </span>
          </div>
        </RouterLink>
      </section>

      <section class="scene-list storefront-shell" aria-label="全部空间场景">
        <article
          v-for="(scene, index) in remainingScenes"
          :key="scene.id"
          class="scene-row reveal"
          :class="{ 'is-reversed': index % 2 === 1 }"
        >
          <RouterLink class="scene-row-media" :to="`/products?scene=${scene.id}`">
            <img
              v-image-state
              :src="scene.image"
              :srcset="`${scene.imageSmall} 960w, ${scene.image} 1600w`"
              sizes="(max-width: 1080px) 100vw, 58vw"
              :alt="scene.alt"
              width="1600"
              height="900"
              loading="lazy"
            />
            <span>0{{ index + 2 }}</span>
          </RouterLink>

          <div class="scene-row-copy">
            <p class="storefront-eyebrow">{{ scene.english }}</p>
            <h2>{{ scene.name }}</h2>
            <p class="scene-row-description">{{ scene.description }}</p>
            <p class="scene-row-story">{{ scene.story }}</p>

            <div class="scene-products">
              <RouterLink
                v-for="product in scene.products"
                :key="product.id"
                :to="`/products/${product.id}`"


              >
                <span>{{ product.name }}</span>
                <small>{{ formatPrice(product.price) }}</small>
                <ArrowUpRight :size="16" :stroke-width="1.4" />
              </RouterLink>
            </div>

            <RouterLink class="storefront-text-link" :to="`/products?scene=${scene.id}`">
              浏览 {{ scene.name }} 全部家具
              <ArrowRight :size="17" :stroke-width="1.5" />
            </RouterLink>
          </div>
        </article>
      </section>

      <section class="scene-closing storefront-shell reveal">
        <p class="storefront-eyebrow">从空间回到生活</p>
        <h2>空间没有标准答案，<br />只有更贴近日常的选择。</h2>
        <div class="scene-closing-actions">
          <RouterLink class="storefront-button" to="/products">
            浏览全部家具
            <ArrowRight :size="17" :stroke-width="1.5" />
          </RouterLink>
          <RouterLink class="storefront-text-link" to="/space-collections">
            查看空间搭配提案
            <ArrowUpRight :size="16" :stroke-width="1.5" />
          </RouterLink>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.scene-page {
  background: linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 58%, var(--store-sand) 100%);
}

.scene-hero {
  display: grid;
  grid-template-columns: minmax(480px, 0.88fr) minmax(620px, 1.12fr);
  gap: 70px;
  align-items: end;
  padding-block: 88px 120px;
}

.scene-hero-copy {
  align-self: center;
  max-width: 700px;
}

.scene-hero-copy .storefront-title {
  margin-top: 26px;
}

.scene-hero-copy .storefront-copy {
  max-width: 520px;
  margin: 26px 0 0;
}

.featured-scene {
  position: relative;
  display: block;
  min-height: 620px;
  overflow: hidden;
  color: var(--store-porcelain);
  background: #e6ddd4;
  text-decoration: none;
  isolation: isolate;
}

.featured-scene img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1000ms cubic-bezier(0.22, 1, 0.36, 1);
}

.featured-scene:hover img,
.featured-scene:focus-visible img {
  transform: scale(1.025);
}

.featured-scene-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(0deg, rgb(45 35 24 / 76%) 0%, rgb(45 35 24 / 10%) 58%),
    linear-gradient(90deg, rgb(45 35 24 / 24%) 0%, transparent 48%);
}

.featured-scene-copy {
  position: absolute;
  right: 42px;
  bottom: 40px;
  left: 42px;
}

.featured-scene-copy > span:first-child {
  color: rgb(251 248 244 / 72%);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.featured-scene-copy h2 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(54px, 5vw, 84px);
  font-weight: 500;
  line-height: 1;
}

.featured-scene-copy p {
  max-width: 430px;
  margin: 18px 0 0;
  color: rgb(251 248 244 / 82%);
  font-size: 15px;
  line-height: 1.7;
}

.featured-scene-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 28px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgb(251 248 244 / 72%);
  font-size: 12px;
}

.scene-list {
  padding-bottom: 40px;
}

.scene-row {
  display: grid;
  grid-template-columns: minmax(620px, 1.35fr) minmax(360px, 0.65fr);
  gap: 76px;
  align-items: center;
  padding-block: 92px;
  border-top: 1px solid var(--store-line);
}

.scene-row.is-reversed {
  grid-template-columns: minmax(360px, 0.65fr) minmax(620px, 1.35fr);
}

.scene-row.is-reversed .scene-row-media {
  order: 2;
}

.scene-row-media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #e7dfd6;
}

.scene-row-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
}

.scene-row-media:hover img,
.scene-row-media:focus-visible img {
  transform: scale(1.025);
}

.scene-row-media > span {
  position: absolute;
  top: 16px;
  left: 16px;
  padding: 7px 9px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 70%);
  font-size: 10px;
  letter-spacing: 0.1em;
  backdrop-filter: blur(8px);
}

.scene-row-copy h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 64px;
  font-weight: 500;
  line-height: 1;
}

.scene-row-description {
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  line-height: 1.5;
}

.scene-row-story {
  max-width: 480px;
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.8;
}

.scene-products {
  margin-top: 34px;
  border-top: 1px solid var(--store-line);
}

.scene-products a {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 14px;
  align-items: center;
  padding: 16px 0;
  color: var(--store-ink);
  border-bottom: 1px solid var(--store-line);
  text-decoration: none;
}

.scene-products a span {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scene-products a small {
  color: var(--store-ink-soft);
  font-size: 12px;
}

.scene-products a svg {
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.scene-products a:hover svg {
  transform: translate(3px, -3px);
}

.scene-row-copy > .storefront-text-link {
  margin-top: 30px;
}

.scene-closing {
  display: grid;
  grid-template-columns: minmax(320px, 0.72fr) minmax(480px, 1.28fr);
  gap: 80px;
  align-items: end;
  margin-block: 72px 120px;
  padding-block: 78px;
  border-top: 1px solid var(--store-line);
}

.scene-closing h2 {
  grid-column: 2;
  margin: -72px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 56px;
  font-weight: 500;
  line-height: 1.16;
}

.scene-closing-actions {
  display: flex;
  grid-column: 2;
  gap: 28px;
  align-items: center;
  margin-top: -32px;
}

@media (max-width: 1180px) {
  .scene-hero {
    grid-template-columns: 1fr;
  }

  .featured-scene {
    min-height: 560px;
  }

  .scene-row,
  .scene-row.is-reversed {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .scene-row.is-reversed .scene-row-media {
    order: 0;
  }

  .scene-closing {
    grid-template-columns: 1fr;
  }

  .scene-closing h2,
  .scene-closing-actions {
    grid-column: 1;
    margin-top: 0;
  }
}

@media (max-width: 760px) {
  .scene-hero {
    gap: 42px;
    padding-block: 58px 80px;
  }

  .featured-scene {
    min-height: 560px;
  }

  .featured-scene-copy {
    right: 20px;
    bottom: 24px;
    left: 20px;
  }

  .featured-scene-copy h2 {
    font-size: 56px;
  }

  .scene-row {
    padding-block: 64px;
  }

  .scene-row-copy h2 {
    font-size: 48px;
  }

  .scene-row-description {
    font-size: 21px;
  }

  .scene-closing {
    gap: 28px;
    margin-block: 34px 80px;
    padding-block: 58px;
  }

  .scene-closing h2 {
    font-size: 40px;
  }

  .scene-closing-actions {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
