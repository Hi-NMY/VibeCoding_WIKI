<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowUpRight, PackageCheck } from '@lucide/vue'
import { useRoute } from 'vue-router'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { getConsumerSpaceCollectionDetail } from '@/api/content/space-collections'
import { formatPrice } from '@/data/catalog'
import { normalizeSpaceCollection } from '@/lib/catalog-presenter'

const route = useRoute()
const pageRoot = ref(null)
const collection = ref(null)
const loading = ref(true)
const loadError = ref('')
let requestSequence = 0
useReveal(pageRoot)

const products = computed(() => collection.value?.products || [])
const priceRange = computed(() => {
  if (!collection.value?.minPrice) return '以商品规格选择结果为准'
  if (collection.value.minPrice === collection.value.maxPrice) {
    return `${formatPrice(collection.value.minPrice)} 起`
  }
  return `${formatPrice(collection.value.minPrice)} - ${formatPrice(collection.value.maxPrice)}`
})

async function loadCollection(collectionId) {
  const requestId = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const result = await getConsumerSpaceCollectionDetail(collectionId)
    if (requestId !== requestSequence) return
    collection.value = normalizeSpaceCollection(result)
  } catch (error) {
    if (requestId !== requestSequence) return
    collection.value = null
    loadError.value = error?.message || '搭配方案不存在或暂不可浏览'
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

watch(
  () => route.params.collectionId,
  loadCollection,
  { immediate: true },
)
</script>

<template>
  <div ref="pageRoot" class="storefront-page collection-detail-page">
    <SiteHeader />

    <main v-if="loading" class="inner-main storefront-shell">
      <div class="empty-state" aria-live="polite">
        <p class="storefront-eyebrow">LOADING</p>
        <h1>正在整理空间提案</h1>
        <p>正在读取当前可购买的家具与搭配信息。</p>
      </div>
    </main>

    <main v-else-if="collection" class="inner-main">
      <section class="collection-detail-hero storefront-shell">
        <RouterLink class="back-link" to="/space-collections">
          <ArrowLeft :size="16" :stroke-width="1.5" />
          返回全部搭配提案
        </RouterLink>

        <div class="collection-detail-grid">
          <div class="collection-detail-media reveal">
            <img
              v-image-state
              :src="collection.image"
              :srcset="`${collection.imageSmall} 960w, ${collection.image} 1600w`"
              sizes="(max-width: 1080px) 100vw, 62vw"
              :alt="collection.alt"
              width="1600"
              height="900"
              loading="eager"
            />
            <span>{{ collection.sceneName }} · SPACE COLLECTION</span>
          </div>

          <div class="collection-detail-copy reveal">
            <p class="storefront-eyebrow">搭配提案 / {{ collection.sceneName }}</p>
            <h1>{{ collection.name }}</h1>
            <p>{{ collection.description }}</p>
            <dl>
              <div>
                <dt>所属场景</dt>
                <dd>{{ collection.sceneName }}</dd>
              </div>
              <div>
                <dt>推荐家具</dt>
                <dd>{{ products.length }} 件</dd>
              </div>
              <div>
                <dt>当前价格</dt>
                <dd>{{ priceRange }}</dd>
              </div>
              <div>
                <dt>购买方式</dt>
                <dd>逐件选择规格</dd>
              </div>
            </dl>
            <div class="collection-availability">
              <PackageCheck :size="19" :stroke-width="1.5" />
              <span>方案内商品当前可售，价格以各商品规格选择结果为准。</span>
            </div>
          </div>
        </div>
      </section>

      <section class="collection-product-section storefront-shell">
        <div class="inner-section-heading reveal">
          <div>
            <p class="storefront-eyebrow">PIECES IN THIS ROOM</p>
            <h2>方案中的家具</h2>
          </div>
          <p>
            不提供整套一键加购。每件家具都需要进入详情页确认尺寸、颜色和当前库存，
            让搭配方案回到真实可用的选择。
          </p>
        </div>

        <div class="collection-product-list">
          <article
            v-for="(product, index) in products"
            :key="product.id"
            class="collection-product-row reveal"
          >
            <RouterLink
              class="collection-product-media"
              :to="`/products/${product.id}`"


            >
              <img
                v-image-state
                :src="product.image"
                :srcset="`${product.imageSmall} 960w, ${product.image} 1600w`"
                sizes="(max-width: 760px) 100vw, 42vw"
                :alt="product.alt"
                width="1600"
                height="900"
                loading="lazy"
              />
              <span>0{{ index + 1 }}</span>
            </RouterLink>

            <div class="collection-product-copy">
              <p class="storefront-eyebrow">{{ product.categoryName }}</p>
              <h3>{{ product.name }}</h3>
              <p>{{ product.summary }}</p>
              <div class="collection-product-spec">
                <span>{{ product.style }}</span>
                <span>{{ product.materials.join(' · ') }}</span>
                <span>建议数量 {{ product.recommendQuantity }} 件</span>
              </div>
            </div>

            <div class="collection-product-action">
              <strong>{{ formatPrice(product.price) }}</strong>
              <small>价格起</small>
              <RouterLink
                class="storefront-button storefront-button--ghost"
                :to="`/products/${product.id}`"


              >
                选择规格
                <ArrowUpRight :size="16" :stroke-width="1.5" />
              </RouterLink>
            </div>
          </article>
        </div>
      </section>

      <section class="collection-detail-closing storefront-shell reveal">
        <p class="storefront-eyebrow">让方案回到生活</p>
        <h2>先从真正需要的那一件开始，<br />让空间慢慢完整。</h2>
        <RouterLink class="storefront-text-link" :to="`/products?scene=${collection.sceneId}`">
          浏览{{ collection.sceneName }}全部家具
          <ArrowUpRight :size="17" :stroke-width="1.5" />
        </RouterLink>
      </section>
    </main>

    <main v-else class="inner-main storefront-shell">
      <div class="empty-state">
        <PackageCheck :size="36" :stroke-width="1.3" />
        <h1>没有找到这套搭配方案</h1>
        <p>{{ loadError || '方案可能已下线，或当前地址不正确。可以返回搭配列表重新选择。' }}</p>
        <RouterLink class="storefront-button" to="/space-collections">
          返回搭配列表
        </RouterLink>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.collection-detail-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 34%, var(--store-sand) 100%);
}

.collection-detail-hero {
  padding-block: 46px 100px;
}

.back-link {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 30px;
  color: var(--store-ink-soft);
  font-size: 12px;
  text-decoration: none;
}

.collection-detail-grid {
  display: grid;
  grid-template-columns: minmax(620px, 1.35fr) minmax(380px, 0.65fr);
  gap: 70px;
  align-items: center;
}

.collection-detail-media {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #e6ddd4;
}

.collection-detail-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.collection-detail-media > span {
  position: absolute;
  right: 18px;
  bottom: 18px;
  padding: 7px 9px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 68%);
  font-size: 9px;
  letter-spacing: 0.12em;
}

.collection-detail-copy h1 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(56px, 5vw, 84px);
  font-weight: 500;
  line-height: 1;
}

.collection-detail-copy > p:nth-of-type(2) {
  max-width: 540px;
  margin: 24px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.85;
}

.collection-detail-copy dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
  margin: 32px 0 0;
  border-top: 1px solid var(--store-line);
}

.collection-detail-copy dl div {
  padding: 15px 0;
  border-bottom: 1px solid var(--store-line);
}

.collection-detail-copy dt {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.collection-detail-copy dd {
  margin: 7px 0 0;
  font-size: 13px;
}

.collection-availability {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 24px;
  color: var(--store-moss);
  font-size: 11px;
  line-height: 1.6;
}

.collection-product-section {
  padding-block: 82px 96px;
  border-top: 1px solid var(--store-line);
}

.collection-product-row {
  display: grid;
  grid-template-columns: minmax(360px, 0.9fr) minmax(300px, 1fr) 220px;
  gap: 38px;
  align-items: center;
  padding-block: 30px;
  border-top: 1px solid var(--store-line);
}

.collection-product-row:last-child {
  border-bottom: 1px solid var(--store-line);
}

.collection-product-media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #e7dfd6;
}

.collection-product-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
}

.collection-product-media:hover img {
  transform: scale(1.03);
}

.collection-product-media > span {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 6px 8px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 68%);
  font-size: 9px;
}

.collection-product-copy h3 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  font-weight: 500;
}

.collection-product-copy > p:nth-of-type(2) {
  max-width: 520px;
  margin: 14px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.75;
}

.collection-product-spec {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 18px;
}

.collection-product-spec span {
  padding: 5px 8px;
  color: var(--store-ink-soft);
  background: rgb(251 248 244 / 80%);
  font-size: 9px;
}

.collection-product-action {
  display: flex;
  align-items: flex-end;
  flex-direction: column;
}

.collection-product-action strong {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 26px;
  font-weight: 500;
}

.collection-product-action small {
  margin-top: 5px;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.collection-product-action .storefront-button {
  margin-top: 22px;
}

.collection-detail-closing {
  display: grid;
  justify-items: center;
  padding-block: 90px 128px;
  text-align: center;
}

.collection-detail-closing h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(40px, 4vw, 62px);
  font-weight: 500;
  line-height: 1.18;
}

.collection-detail-closing .storefront-text-link {
  margin-top: 28px;
}

@media (max-width: 1180px) {
  .collection-detail-grid {
    grid-template-columns: 1fr;
    gap: 42px;
  }

  .collection-detail-copy {
    max-width: 760px;
  }

  .collection-product-row {
    grid-template-columns: minmax(300px, 0.9fr) minmax(0, 1fr);
  }

  .collection-product-action {
    grid-column: 2;
    align-items: flex-start;
  }
}

@media (max-width: 760px) {
  .collection-detail-hero {
    padding-block: 30px 68px;
  }

  .collection-detail-copy h1 {
    font-size: 54px;
  }

  .collection-product-section {
    padding-block: 58px 70px;
  }

  .collection-product-row {
    grid-template-columns: 1fr;
    gap: 22px;
    padding-block: 26px;
  }

  .collection-product-action {
    grid-column: 1;
    align-items: flex-start;
  }

  .collection-detail-closing {
    padding-block: 68px 88px;
  }

  .collection-detail-closing h2 {
    font-size: 38px;
  }
}
</style>
