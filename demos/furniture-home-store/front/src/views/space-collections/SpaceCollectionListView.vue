<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowRight, ArrowUpRight } from '@lucide/vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { listConsumerSpaceCollections } from '@/api/content/space-collections'
import { listConsumerScenes } from '@/api/catalog/scenes'
import { normalizeScene, normalizeSpaceCollection } from '@/lib/catalog-presenter'
import { formatPrice } from '@/data/catalog'

const pageRoot = ref(null)
const activeScene = ref('all')
const scenes = ref([])
const collections = ref([])
const loading = ref(true)
const loadError = ref('')
let requestSequence = 0
useReveal(pageRoot)

const sceneFilters = computed(() => [
  { id: 'all', label: '全部场景' },
  ...scenes.value.map((scene) => ({ id: scene.id, label: scene.name })),
])

const collectionItems = computed(() => collections.value)

async function loadCollections() {
  const requestId = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const result = await listConsumerSpaceCollections({
      sceneId: activeScene.value === 'all' ? undefined : activeScene.value,
    })
    if (requestId !== requestSequence) return
    collections.value = (result || []).map(normalizeSpaceCollection)
  } catch (error) {
    if (requestId !== requestSequence) return
    collections.value = []
    loadError.value = error?.message || '搭配方案加载失败'
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

function selectScene(sceneId) {
  const nextScene = String(sceneId)
  if (activeScene.value === nextScene) return
  activeScene.value = nextScene
  loadCollections()
}

onMounted(async () => {
  const scenesPromise = listConsumerScenes()
    .then((result) => {
      scenes.value = (result || []).map(normalizeScene)
    })
    .catch(() => {
      scenes.value = []
    })
  await Promise.all([scenesPromise, loadCollections()])
})
</script>

<template>
  <div ref="pageRoot" class="storefront-page collections-page">
    <SiteHeader />

    <main class="storefront-main">
      <section class="collections-hero storefront-shell">
        <div class="collections-hero-copy reveal">
          <p class="storefront-eyebrow">SPACE COLLECTIONS / 搭配提案</p>
          <h1 class="storefront-title">家具进入生活，<br />空间才开始完整</h1>
          <p class="storefront-copy">
            从场景、材质与真实使用习惯出发，把不同家具放回同一条生活动线。
            每个方案都保留可调整的余量，不以整套购买替代个人选择。
          </p>
        </div>

        <div class="collections-hero-note reveal">
          <span>01</span>
          <p>浏览空间，而不是浏览清单。先理解房间如何使用，再决定每一件家具的位置。</p>
        </div>
      </section>

      <section class="collections-content storefront-shell">
        <div class="collection-filters reveal" aria-label="按场景筛选搭配方案">
          <button
            v-for="filter in sceneFilters"
            :key="filter.id"
            type="button"
            :class="{ 'is-active': activeScene === filter.id }"
            @click="selectScene(filter.id)"
          >
            {{ filter.label }}
          </button>
        </div>

        <div v-if="loading" class="collection-state" aria-live="polite">
          <p class="storefront-eyebrow">LOADING</p>
          <h2>正在整理空间提案</h2>
          <p>正在读取当前可购买的家具与搭配信息。</p>
        </div>

        <div v-else-if="loadError" class="collection-state" role="alert">
          <p class="storefront-eyebrow">UNAVAILABLE</p>
          <h2>搭配提案暂时无法访问</h2>
          <p>{{ loadError }}</p>
          <button class="storefront-button" type="button" @click="loadCollections">重新加载</button>
        </div>

        <div v-else-if="collectionItems.length" class="collection-grid">
          <article
            v-for="(collection, index) in collectionItems"
            :key="collection.id"
            class="collection-card"
          >
            <RouterLink
              class="collection-card-media"
              :to="`/space-collections/${collection.id}`"


            >
              <img
                v-image-state
                :src="collection.image"
                :srcset="`${collection.imageSmall} 960w, ${collection.image} 1600w`"
                sizes="(max-width: 900px) 100vw, 50vw"
                :alt="collection.alt"
                width="1600"
                height="900"
                loading="lazy"
              />
              <div class="collection-card-overlay" aria-hidden="true"></div>
              <div class="collection-card-title">
                <span>{{ collection.sceneName }} · 方案 0{{ index + 1 }}</span>
                <h2>{{ collection.name }}</h2>
              </div>
            </RouterLink>

            <div class="collection-card-body">
              <p>{{ collection.description }}</p>
              <div class="collection-card-meta">
                <span>{{ collection.products.length }} 件家具</span>
                <span v-if="collection.minPrice">
                  {{ formatPrice(collection.minPrice) }} 起
                </span>
              </div>
              <div class="collection-products">
                <span v-for="product in collection.products" :key="product.id">
                  {{ product.name }}
                </span>
              </div>
              <RouterLink
                class="storefront-text-link"
                :to="`/space-collections/${collection.id}`"


              >
                查看方案详情
                <ArrowUpRight :size="17" :stroke-width="1.5" />
              </RouterLink>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <p class="storefront-eyebrow">NO COLLECTIONS</p>
          <h2>当前场景暂无可浏览的搭配方案</h2>
          <p>方案可能正在整理，或其中商品暂时不可购买。可以切换其他场景继续浏览。</p>
          <button class="storefront-button" type="button" @click="selectScene('all')">
            查看全部场景
          </button>
        </div>
      </section>

      <section class="collections-closing storefront-shell reveal">
        <div>
          <p class="storefront-eyebrow">MAKE IT YOURS</p>
          <h2>方案是起点，<br />生活才是最终布局。</h2>
        </div>
        <div>
          <p>
            搭配方案中的每件家具都可以单独进入详情页选择规格。先从真正需要的家具开始，
            让空间随着生活逐渐完整。
          </p>
          <RouterLink class="storefront-button" to="/products">
            浏览全部家具
            <ArrowRight :size="17" :stroke-width="1.5" />
          </RouterLink>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.collections-page {
  background: linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 48%, var(--store-sand) 100%);
}

.collections-hero {
  display: grid;
  grid-template-columns: minmax(520px, 1.2fr) minmax(260px, 0.55fr);
  gap: 90px;
  align-items: end;
  padding-block: 96px 112px;
}

.collections-hero-copy {
  max-width: 920px;
}

.collections-hero-copy .storefront-title {
  margin-top: 24px;
}

.collections-hero-copy .storefront-copy {
  max-width: 610px;
  margin: 26px 0 0;
}

.collections-hero-note {
  padding-top: 22px;
  border-top: 1px solid var(--store-line);
}

.collections-hero-note span {
  color: var(--store-walnut);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.collections-hero-note p {
  margin: 20px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.85;
}

.collections-content {
  padding-bottom: 112px;
}

.collection-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-block: 18px;
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
}

.collection-filters button {
  min-height: 34px;
  padding: 0 14px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px solid transparent;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.collection-filters button:hover,
.collection-filters button.is-active {
  color: var(--store-porcelain);
  background: var(--store-ink);
  border-color: var(--store-ink);
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 78px 24px;
  padding-top: 44px;
}

.collection-state {
  display: grid;
  justify-items: start;
  min-height: 320px;
  align-content: center;
  padding-block: 70px;
}

.collection-state h2 {
  margin: 16px 0 0;
  color: var(--store-ink);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 42px;
  font-weight: 500;
}

.collection-state > p:not(.storefront-eyebrow) {
  margin: 14px 0 22px;
  color: var(--store-ink-soft);
  font-size: 13px;
}

.collection-card-media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10.5;
  overflow: hidden;
  color: var(--store-porcelain);
  background: #e7dfd6;
  isolation: isolate;
}

.collection-card-media img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1000ms cubic-bezier(0.22, 1, 0.36, 1);
}

.collection-card-media:hover img,
.collection-card-media:focus-visible img {
  transform: scale(1.03);
}

.collection-card-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(0deg, rgb(45 35 24 / 74%) 0%, transparent 54%),
    linear-gradient(90deg, rgb(45 35 24 / 22%) 0%, transparent 52%);
}

.collection-card-title {
  position: absolute;
  right: 28px;
  bottom: 26px;
  left: 28px;
}

.collection-card-title span {
  color: rgb(251 248 244 / 72%);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.collection-card-title h2 {
  margin: 14px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 48px;
  font-weight: 500;
  line-height: 1;
}

.collection-card-body {
  padding-top: 22px;
}

.collection-card-body > p {
  max-width: 620px;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.8;
}

.collection-card-meta {
  display: flex;
  gap: 22px;
  margin-top: 18px;
  padding-block: 12px;
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
  color: var(--store-ink-soft);
  font-size: 11px;
}

.collection-products {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.collection-products span {
  padding: 5px 8px;
  color: var(--store-ink-soft);
  background: rgb(251 248 244 / 76%);
  font-size: 10px;
}

.collection-card-body .storefront-text-link {
  margin-top: 24px;
}

.collections-closing {
  display: grid;
  grid-template-columns: minmax(420px, 1fr) minmax(380px, 0.8fr);
  gap: 90px;
  align-items: end;
  padding-block: 96px 126px;
  border-top: 1px solid var(--store-line);
}

.collections-closing h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 54px;
  font-weight: 500;
  line-height: 1.14;
}

.collections-closing > div:last-child p {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.85;
}

.collections-closing .storefront-button {
  margin-top: 28px;
}

@media (max-width: 1080px) {
  .collections-hero,
  .collections-closing {
    grid-template-columns: 1fr;
    gap: 38px;
  }

  .collections-hero-note {
    max-width: 560px;
  }

  .collection-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .collections-hero {
    padding-block: 58px 42px;
  }

  .collections-hero-note {
    display: none;
  }

  .collections-content {
    padding-bottom: 78px;
  }

  .collection-grid {
    gap: 56px;
    padding-top: 32px;
  }

  .collection-card-media {
    aspect-ratio: 4 / 4.4;
  }

  .collection-card-title {
    right: 20px;
    bottom: 20px;
    left: 20px;
  }

  .collection-card-title h2 {
    font-size: 40px;
  }

  .collections-closing {
    padding-block: 72px 90px;
  }

  .collections-closing h2 {
    font-size: 40px;
  }
}
</style>
