<template>
  <div class="outfit-page">
    <SiteHeader />

    <main>
      <section class="outfit-stage" aria-labelledby="outfit-title">
        <div class="outfit-visual">
          <img
            :src="outfit.cover"
            :alt="outfit.name"
            :style="{ objectPosition: outfit.position }"
          />
          <div class="outfit-visual-label">
            <span>OUTFIT EDIT</span>
            <small>{{ outfit.sceneLabel }}</small>
          </div>
        </div>

        <div class="outfit-copy">
          <nav class="outfit-breadcrumb" aria-label="面包屑">
            <router-link to="/">首页</router-link>
            <span>/</span>
            <router-link :to="`/scenes/${outfit.scene}`">场景指南</router-link>
            <span>/</span>
            <span>搭配详情</span>
          </nav>
          <p class="outfit-eyebrow">{{ outfit.sceneLabel }} / CURATED LOOK</p>
          <h1 id="outfit-title">{{ outfit.name }}</h1>
          <p class="outfit-summary">{{ outfit.summary }}</p>

          <div class="outfit-availability">
            <span>{{ availableCount }}/{{ outfitProducts.length }} 件可售</span>
            <span>价格实时更新</span>
          </div>

          <div class="outfit-actions">
            <button class="save-outfit" type="button" @click="toggleFavorite">
              <Heart :size="18" :stroke-width="1.6" :fill="favorited ? 'currentColor' : 'none'" />
              {{ favorited ? '已收藏搭配' : '收藏搭配' }}
            </button>
            <router-link class="scene-link" :to="`/scenes/${outfit.scene}`">
              查看场景专题
              <ArrowUpRight :size="16" :stroke-width="1.6" />
            </router-link>
          </div>

          <div class="outfit-notes">
            <p>STYLING NOTES</p>
            <ol>
              <li v-for="(note, index) in outfit.stylingNotes" :key="note">
                <span>0{{ index + 1 }}</span>
                {{ note }}
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section class="outfit-products">
        <header>
          <div>
            <p class="section-kicker">IN THIS LOOK</p>
            <h2>造型组成</h2>
          </div>
          <p>以下商品的状态与价格会在打开页面时实时读取，售罄商品仍会保留在原搭配中。</p>
        </header>

        <div class="outfit-item-list">
          <article
            v-for="(product, index) in outfitProducts"
            :key="product.id"
            :class="{ 'is-sold-out': product.soldOut }"
          >
            <router-link
              class="outfit-item-image"
              :to="`/products/${product.id}`"
              :aria-label="`查看${product.name}`"
            >
              <div class="item-image-loading" :class="{ hidden: loadedImages.has(product.id) }">
                <span></span>
              </div>
              <img
                :src="product.image"
                :alt="product.alt"
                :style="{ objectPosition: product.position }"
                @load="loadedImages.add(product.id)"
                @error="failedImages.add(product.id)"
              />
              <span>0{{ index + 1 }}</span>
            </router-link>
            <div class="outfit-item-copy">
              <p>{{ product.sceneLabel }} / {{ product.category }}</p>
              <h3>{{ product.name }}</h3>
              <span>{{ product.note }}</span>
            </div>
            <div class="outfit-item-price">
              <strong>{{ formatPrice(product.price) }}</strong>
              <span :class="{ soldout: product.soldOut }">
                {{ product.soldOut ? '已售罄' : '现货可购' }}
              </span>
            </div>
            <router-link
              class="outfit-item-link"
              :to="`/products/${product.id}`"
              :aria-label="
                product.soldOut ? `查看售罄商品${product.name}` : `查看商品${product.name}`
              "
            >
              <ArrowUpRight :size="18" :stroke-width="1.5" />
            </router-link>
          </article>
        </div>

        <footer class="outfit-total">
          <div>
            <span>搭配参考总价</span>
            <strong>{{ formatPrice(outfitTotal) }}</strong>
          </div>
          <p>搭配不单独销售，也不维护独立价格或库存。请分别进入商品详情选择颜色与尺码。</p>
        </footer>
      </section>

      <section class="outfit-scene">
        <div class="scene-copy">
          <p class="section-kicker">SCENE CONTEXT</p>
          <h2>{{ sceneInfo.title }}</h2>
          <p>{{ sceneInfo.description }}</p>
          <router-link :to="`/scenes/${sceneInfo.slug}`">
            查看完整场景指南
            <ArrowUpRight :size="16" :stroke-width="1.6" />
          </router-link>
        </div>
        <img
          :src="sceneInfo.image"
          :alt="sceneInfo.title"
          :style="{ objectPosition: sceneInfo.position }"
        />
      </section>

      <section class="more-outfits">
        <header>
          <div>
            <p class="section-kicker">MORE LOOKS</p>
            <h2>其他搭配</h2>
          </div>
          <router-link to="/products">浏览全部商品</router-link>
        </header>
        <div class="more-outfits-grid">
          <article v-for="item in otherOutfits" :key="item.id">
            <router-link :to="`/outfits/${item.id}`" :aria-label="`查看${item.name}`">
              <img :src="item.cover" :alt="item.name" :style="{ objectPosition: item.position }" />
              <span>
                {{ item.sceneLabel }}
                <ArrowUpRight :size="15" :stroke-width="1.6" />
              </span>
            </router-link>
            <h3>{{ item.name }}</h3>
            <p>{{ item.summary }}</p>
          </article>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpRight, Heart } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { getPublicProductsByIds } from '@/api/catalog/products'
import { getCustomerDictionaries } from '@/api/catalog/dictionaries'
import {
  addOutfitFavorite,
  getOutfitFavorites,
  removeOutfitFavorite,
} from '@/api/account/favorites'
import { getOutfit, getScene, getSceneOutfits } from '@/api/marketing/content'
import { useAuthStore } from '@/store/modules/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { showToast } = useToast()
const outfit = ref(emptyOutfit())
const outfitProducts = ref([])
const sceneInfo = ref(emptyScene())
const otherOutfits = ref([])
const availableCount = computed(
  () => outfitProducts.value.filter((product) => !product.soldOut).length,
)
const outfitTotal = computed(() =>
  outfitProducts.value.reduce((total, product) => total + Number(product.price), 0),
)
const loadedImages = reactive(new Set())
const failedImages = reactive(new Set())
const favorited = ref(false)

watch(() => route.params.outfitId, loadOutfit, { immediate: true })

async function loadOutfit(id) {
  try {
    const [content, dictionaries] = await Promise.all([
      getOutfit(id),
      getCustomerDictionaries('SCENE'),
    ])
    const sceneOption = dictionaries.find((item) => String(item.id) === String(content.sceneId))
    const sceneSlug = String(sceneOption?.itemCode || '').toLowerCase()
    const [contentProducts, scene, sceneOutfits] = await Promise.all([
      getPublicProductsByIds(content.productIds || []),
      sceneSlug ? getScene(sceneSlug).catch(() => null) : Promise.resolve(null),
      sceneSlug ? getSceneOutfits(sceneSlug).catch(() => []) : Promise.resolve([]),
    ])
    const productMap = new Map(contentProducts.map((item) => [String(item.id), item]))
    outfit.value = {
      id: String(content.id),
      contentId: String(content.id),
      name: content.title,
      summary: content.summary || content.subtitle || '',
      cover: content.coverUrl || contentProductImage(content, productMap),
      position: 'center center',
      scene: sceneSlug,
      sceneLabel: sceneOption?.itemName || '',
      stylingNotes: String(content.bodyText || content.summary || '')
        .split(/\n+/)
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 4),
    }
    outfitProducts.value = (content.productIds || [])
      .map((productId) => productMap.get(String(productId)))
      .filter(Boolean)
      .map((product) => ({
        id: String(product.id),
        name: product.name,
        image: product.mainImage,
        alt: product.name,
        position: 'center center',
        sceneLabel: product.sceneNames?.[0] || '',
        category: product.categoryName || '',
        note: `${product.fabricName || ''} / ${product.fitName || ''}`.replace(/^ \/ | \/ $/g, ''),
        price: Number(product.minPrice || 0),
        soldOut: Number(product.totalStock || 0) <= 0,
      }))
    sceneInfo.value = {
      ...emptyScene(),
      slug: sceneSlug,
      title: scene?.title || sceneOption?.itemName || '',
      description: scene?.summary || scene?.bodyText || '',
      image: scene?.coverUrl || outfit.value.cover,
    }
    otherOutfits.value = sceneOutfits
      .filter((item) => String(item.id) !== String(content.id))
      .slice(0, 2)
      .map((item) => ({
        id: String(item.id),
        name: item.title,
        summary: item.summary || '',
        sceneLabel: sceneOption?.itemName || '',
        cover: item.coverUrl || contentProductImage(item, productMap),
        position: 'center center',
      }))
    document.title = `${outfit.value.name} · 正式男士正装`
    if (authStore.isAuthenticated) {
      favorited.value = (await getOutfitFavorites()).some(
        (item) => String(item.sourceContentId) === String(content.id),
      )
    }
  } catch {
    showToast('搭配不存在或已下线', 'error')
    await router.replace('/products')
  }
}

async function toggleFavorite() {
  if (!authStore.isAuthenticated) {
    await router.push(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  const contentId = outfit.value.contentId
  if (favorited.value) {
    await removeOutfitFavorite(contentId)
  } else {
    await addOutfitFavorite(contentId)
  }
  favorited.value = !favorited.value
  showToast(favorited.value ? '已收藏该搭配' : '已取消收藏')
}

function emptyOutfit() {
  return {
    id: '',
    contentId: '',
    name: '',
    summary: '',
    cover: '',
    position: 'center center',
    scene: '',
    sceneLabel: '',
    stylingNotes: [],
  }
}

function emptyScene() {
  return { slug: '', title: '', description: '', image: '' }
}

function contentProductImage(content, productMap) {
  const firstId = content.productIds?.[0]
  return firstId ? productMap.get(String(firstId))?.mainImage || '' : ''
}

function formatPrice(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN')}`
}
</script>

<style scoped>
.outfit-page {
  --ink: #02173e;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --muted: #69717d;
  --line: rgba(2, 23, 62, 0.14);
  min-height: 100vh;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.outfit-page * {
  box-sizing: border-box;
}

.outfit-page a {
  color: inherit;
  text-decoration: none;
}

.outfit-page button {
  font: inherit;
  cursor: pointer;
}

.outfit-stage {
  display: grid;
  grid-template-columns: minmax(0, 640px) minmax(380px, 500px);
  justify-content: center;
  align-items: stretch;
  gap: clamp(48px, 4vw, 84px);
  width: min(1360px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding: 138px 0 clamp(92px, 8vw, 142px);
}

.outfit-visual {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #ddd9d0;
}

.outfit-visual > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.82);
}

.outfit-visual-label {
  position: absolute;
  right: 22px;
  bottom: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  color: #fff;
  background: rgba(2, 23, 62, 0.78);
}

.outfit-visual-label span {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.outfit-visual-label small {
  color: rgba(255, 255, 255, 0.56);
  font-size: 10px;
}

.outfit-copy {
  min-height: 100%;
  padding-top: 6px;
}

.outfit-breadcrumb {
  display: flex;
  gap: 10px;
  color: rgba(2, 23, 62, 0.46);
  font-size: 10px;
}

.outfit-eyebrow,
.section-kicker {
  margin: 56px 0 0;
  color: rgba(2, 23, 62, 0.46);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.outfit-copy h1 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(54px, 4.8vw, 90px);
  font-weight: 600;
  line-height: 1.03;
  letter-spacing: -0.075em;
}

.outfit-summary {
  margin: 28px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.9;
}

.outfit-availability {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  margin-top: 30px;
  padding: 16px 0;
  color: rgba(2, 23, 62, 0.54);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  font-size: 10px;
}

.outfit-actions {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 28px;
}

.save-outfit {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 52px;
  padding: 0 20px;
  color: #fff;
  background: var(--ink);
  border: 1px solid var(--ink);
  font-size: 11px;
  font-weight: 650;
}

.scene-link {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 6px;
  color: rgba(2, 23, 62, 0.58);
  border-bottom: 1px solid var(--line);
  font-size: 10px;
}

.outfit-notes {
  margin-top: 46px;
}

.outfit-notes > p {
  margin: 0;
  color: rgba(2, 23, 62, 0.42);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.outfit-notes ol {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.outfit-notes li {
  display: grid;
  grid-template-columns: 40px 1fr;
  gap: 12px;
  align-items: center;
  min-height: 52px;
  border-top: 1px solid var(--line);
  font-size: 11px;
}

.outfit-notes li:last-child {
  border-bottom: 1px solid var(--line);
}

.outfit-notes li span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.outfit-products,
.more-outfits {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
}

.outfit-products {
  padding: clamp(92px, 7vw, 128px) 0;
  border-top: 1px solid var(--line);
}

.outfit-products > header,
.more-outfits > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 60px;
}

.outfit-products h2,
.more-outfits h2,
.outfit-scene h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(54px, 4.7vw, 86px);
  font-weight: 600;
  letter-spacing: -0.06em;
}

.outfit-products > header > p {
  max-width: 470px;
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.outfit-item-list {
  margin-top: 46px;
}

.outfit-item-list article {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) auto auto;
  gap: 26px;
  align-items: center;
  padding: 18px 8px;
  border-top: 1px solid var(--line);
}

.outfit-item-list article:last-child {
  border-bottom: 1px solid var(--line);
}

.outfit-item-list article.is-sold-out {
  opacity: 0.68;
}

.outfit-item-image {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #ddd9d0;
}

.outfit-item-image > img {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-image-loading {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: grid;
  place-items: center;
}

.item-image-loading span {
  width: 20px;
  height: 20px;
  border: 1px solid rgba(2, 23, 62, 0.22);
  border-top-color: var(--orange);
  border-radius: 50%;
  animation: outfit-spin 0.8s linear infinite;
}

.item-image-loading.hidden {
  display: none;
}

.outfit-item-image > span {
  position: absolute;
  z-index: 3;
  top: 10px;
  left: 10px;
  display: grid;
  width: 25px;
  height: 25px;
  color: var(--ink);
  background: rgba(248, 246, 241, 0.9);
  border-radius: 50%;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 8px;
  place-items: center;
}

.outfit-item-copy > p {
  margin: 0 0 8px;
  color: var(--orange);
  font-size: 9px;
  letter-spacing: 0.08em;
}

.outfit-item-copy h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(24px, 2vw, 34px);
  font-weight: 600;
}

.outfit-item-copy > span {
  display: block;
  margin-top: 10px;
  color: var(--muted);
  font-size: 10px;
}

.outfit-item-price {
  display: flex;
  flex-direction: column;
  gap: 7px;
  align-items: flex-end;
}

.outfit-item-price strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
}

.outfit-item-price span {
  color: #2f7a54;
  font-size: 9px;
}

.outfit-item-price span.soldout {
  color: #a24937;
}

.outfit-item-link {
  display: grid;
  width: 44px;
  height: 44px;
  border: 1px solid rgba(2, 23, 62, 0.18);
  border-radius: 50%;
  place-items: center;
}

.outfit-total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 60px;
  margin-top: 40px;
  padding-top: 26px;
  border-top: 1px solid var(--line);
}

.outfit-total > div {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.outfit-total span {
  color: rgba(2, 23, 62, 0.46);
  font-size: 10px;
}

.outfit-total strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 30px;
  font-weight: 400;
}

.outfit-total p {
  max-width: 570px;
  margin: 0;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.7;
  text-align: right;
}

.outfit-scene {
  display: grid;
  grid-template-columns: minmax(360px, 0.8fr) minmax(0, 1.2fr);
  gap: clamp(58px, 7vw, 120px);
  align-items: center;
  padding: clamp(90px, 7vw, 130px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2));
  color: #fff;
  background: var(--ink);
}

.outfit-scene .section-kicker {
  color: rgba(255, 255, 255, 0.42);
}

.scene-copy > p:not(.section-kicker) {
  margin: 24px 0 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  line-height: 1.85;
}

.scene-copy > a {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 28px;
  padding-bottom: 6px;
  color: rgba(255, 255, 255, 0.72);
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 10px;
}

.outfit-scene > img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.more-outfits {
  padding: clamp(92px, 7vw, 128px) 0 clamp(100px, 8vw, 150px);
}

.more-outfits > header > a {
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 10px;
}

.more-outfits-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(28px, 3vw, 52px);
  margin-top: 46px;
}

.more-outfits-grid article > a {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 16 / 10;
}

.more-outfits-grid img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.more-outfits-grid a:hover img {
  transform: scale(1.025);
}

.more-outfits-grid a > span {
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px;
  color: #fff;
  background: rgba(2, 23, 62, 0.8);
  font-size: 9px;
}

.more-outfits-grid h3 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 28px;
  font-weight: 600;
}

.more-outfits-grid p {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.75;
}

@keyframes outfit-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1100px) {
  .outfit-stage {
    grid-template-columns: minmax(0, 560px) minmax(340px, 460px);
    gap: 40px;
  }
}

@media (max-width: 900px) {
  .outfit-stage {
    grid-template-columns: 1fr;
    justify-content: stretch;
    gap: 36px;
    width: calc(100% - 40px);
    padding-top: 108px;
  }

  .outfit-visual {
    width: 100%;
    max-width: 620px;
    margin-inline: auto;
  }

  .outfit-copy h1 {
    font-size: clamp(50px, 14vw, 74px);
  }

  .outfit-products,
  .more-outfits {
    width: calc(100% - 40px);
  }

  .outfit-products > header,
  .more-outfits > header {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
  }

  .outfit-item-list article {
    grid-template-columns: 92px minmax(0, 1fr) auto;
    gap: 16px;
  }

  .outfit-item-price {
    grid-column: 2;
    align-items: flex-start;
    flex-direction: row;
  }

  .outfit-item-link {
    grid-row: 1 / 3;
    grid-column: 3;
  }

  .outfit-total {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
  }

  .outfit-total p {
    text-align: left;
  }

  .outfit-scene {
    grid-template-columns: 1fr;
    padding-inline: 20px;
  }

  .more-outfits-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .outfit-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .outfit-item-list article {
    grid-template-columns: 76px minmax(0, 1fr) auto;
  }

  .outfit-item-copy h3 {
    font-size: 22px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .item-image-loading span {
    animation: none;
  }
}

/* Typography and contrast normalization */
.outfit-page {
  --muted: var(--text-secondary);
}

.outfit-breadcrumb,
.outfit-eyebrow,
.section-kicker,
.outfit-visual-label span,
.outfit-visual-label small,
.outfit-availability,
.scene-link,
.outfit-notes > p,
.outfit-notes li span,
.outfit-item-copy > p,
.outfit-item-copy > span,
.outfit-item-price span,
.outfit-total span,
.outfit-total p,
.more-outfits-grid a > span,
.scene-copy > a,
.more-outfits > header > a {
  font-size: var(--type-caption);
}

.outfit-breadcrumb,
.outfit-eyebrow,
.section-kicker,
.outfit-availability,
.scene-link,
.outfit-notes > p,
.outfit-item-copy > span,
.outfit-total span,
.outfit-total p {
  color: var(--text-secondary);
}

.outfit-copy h1 {
  font-size: clamp(50px, 4vw, 72px);
  line-height: 1.08;
}

.outfit-summary {
  color: var(--text-secondary);
  font-size: var(--type-body);
  line-height: 1.8;
}

.save-outfit {
  font-size: 14px;
}

.outfit-notes li {
  font-size: var(--type-compact);
}

.outfit-item-copy > p {
  color: var(--text-accent-readable);
}

.outfit-notes li span {
  color: var(--text-accent-readable);
}

.outfit-item-image > span {
  width: 28px;
  height: 28px;
  font-size: var(--type-caption);
}

.outfit-item-price strong {
  font-size: 16px;
}

.outfit-item-price span {
  color: #286b49;
}

.outfit-item-price span.soldout {
  color: #8f3f30;
}

.outfit-products > header > p {
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.75;
}

.outfit-products h2,
.more-outfits h2,
.outfit-scene h2 {
  font-size: clamp(48px, 3.8vw, 76px);
}

.scene-copy > p:not(.section-kicker),
.more-outfits-grid p {
  color: var(--text-secondary);
  font-size: var(--type-compact);
  line-height: 1.8;
}

.outfit-scene .scene-copy > p:not(.section-kicker),
.outfit-scene .section-kicker,
.outfit-scene .scene-copy > a {
  color: var(--text-on-dark-secondary);
}

.outfit-visual-label small {
  color: var(--text-on-dark-secondary);
}

.more-outfits-grid h3 {
  font-size: 28px;
}

@media (max-width: 900px) {
  .outfit-copy h1 {
    font-size: clamp(42px, 11.5vw, 60px);
  }

  .outfit-products h2,
  .more-outfits h2,
  .outfit-scene h2 {
    font-size: clamp(40px, 10vw, 56px);
  }
}
</style>
