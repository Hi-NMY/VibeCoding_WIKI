<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight, Clock3, Heart, Trash2 } from '@lucide/vue'
import {
  clearBrowseHistory,
  listBrowseHistory,
  listFavoriteProducts,
  toggleFavoriteProduct,
} from '@/api/account/preferences'
import AccountShell from '@/components/account/AccountShell.vue'
import { formatPrice } from '@/data/catalog'
import { useToast } from '@/composables/useToast'
import { normalizeProduct } from '@/lib/catalog-presenter'
import { useCommerceStore } from '@/store/modules/commerce'

const commerce = useCommerceStore()
const { showToast } = useToast()
const activeTab = ref('favorites')
const favoriteProducts = ref([])
const browseProducts = ref([])
const loading = ref(true)
const pageError = ref('')

const items = computed(() =>
  activeTab.value === 'favorites' ? favoriteProducts.value : browseProducts.value,
)

async function loadPreferences() {
  loading.value = true
  pageError.value = ''
  try {
    const [favorites, history] = await Promise.all([
      listFavoriteProducts(),
      listBrowseHistory(),
    ])
    favoriteProducts.value = favorites.map(normalizeProduct)
    browseProducts.value = history.map(normalizeProduct)
    commerce.replaceFavoriteIds(favoriteProducts.value.map((item) => item.id))
    commerce.replaceBrowseIds(browseProducts.value.map((item) => item.id))
  } catch (error) {
    pageError.value = error?.message || '收藏与浏览记录加载失败'
  } finally {
    loading.value = false
  }
}

async function clearHistory() {
  try {
    await clearBrowseHistory()
    browseProducts.value = []
    commerce.replaceBrowseIds([])
    showToast('最近浏览记录已清空')
  } catch (error) {
    showToast(error?.message || '清空记录失败')
  }
}

async function removeFavorite(product) {
  try {
    await toggleFavoriteProduct(product.id)
    favoriteProducts.value = favoriteProducts.value.filter(
      (item) => item.id !== product.id,
    )
    commerce.setFavoriteState(product.id, false)
    showToast('已取消收藏')
  } catch (error) {
    showToast(error?.message || '取消收藏失败')
  }
}

onMounted(loadPreferences)
</script>

<template>
  <AccountShell
    active="favorites"
    title="收藏与最近浏览"
    description="最近收藏会排在最前，最近浏览最多保留 20 件家具。"
  >
    <div class="favorites-toolbar">
      <div class="segmented">
        <button type="button" :class="{ 'is-active': activeTab === 'favorites' }" @click="activeTab = 'favorites'">
          <Heart :size="14" :stroke-width="1.5" />
          我的收藏
        </button>
        <button type="button" :class="{ 'is-active': activeTab === 'browse' }" @click="activeTab = 'browse'">
          <Clock3 :size="14" :stroke-width="1.5" />
          最近浏览
        </button>
      </div>
      <button v-if="activeTab === 'browse' && commerce.browseIds.length" class="text-button text-button--danger" type="button" @click="clearHistory">
        <Trash2 :size="14" :stroke-width="1.5" />
        清空记录
      </button>
      <span v-else>{{ items.length }} 件家具</span>
    </div>

    <p v-if="pageError" class="field-error page-alert" role="alert">{{ pageError }}</p>
    <div v-if="loading" class="empty-state"><p>正在加载收藏与最近浏览…</p></div>
    <div v-else-if="items.length" class="favorite-grid">
      <article v-for="product in items" :key="product.id">
        <RouterLink :to="`/products/${product.id}`">
          <img
            v-image-state
            :src="product.image"
            :srcset="
              product.imageSmall && product.imageSmall !== product.image
                ? `${product.imageSmall} 960w, ${product.image} 1600w`
                : undefined
            "
            sizes="(max-width: 760px) 100vw, 33vw"
            :alt="product.alt"
            width="1600"
            height="900"
            loading="lazy"
          />
          <span>{{ product.categoryName }}</span>
        </RouterLink>
        <div class="favorite-copy">
          <RouterLink :to="`/products/${product.id}`">
            <h2>{{ product.name }}</h2>
          </RouterLink>
          <p>{{ product.subtitle }}</p>
          <strong>{{ formatPrice(product.price) }}</strong>
        </div>
        <div class="favorite-actions">
          <RouterLink :to="`/products/${product.id}`">
            查看详情
            <ArrowUpRight :size="15" :stroke-width="1.5" />
          </RouterLink>
          <button
            v-if="activeTab === 'favorites'"
            class="text-button text-button--danger"
            type="button"
            @click="removeFavorite(product)"
          >
            <Heart :size="14" :stroke-width="1.5" />
            取消收藏
          </button>
          <span v-else>最近浏览</span>
        </div>
      </article>
    </div>

    <div v-else class="empty-state">
      <Heart v-if="activeTab === 'favorites'" :size="36" :stroke-width="1.3" />
      <Clock3 v-else :size="36" :stroke-width="1.3" />
      <h2>{{ activeTab === 'favorites' ? '还没有收藏家具' : '还没有浏览过家具' }}</h2>
      <p>从商品列表或场景导购中查看家具详情，喜欢的内容会保存在这里。</p>
      <RouterLink class="storefront-button" to="/products">浏览全部家具</RouterLink>
    </div>
  </AccountShell>
</template>

<style scoped>
.favorites-toolbar {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.favorites-toolbar .segmented button {
  display: inline-flex;
  gap: 7px;
  align-items: center;
}

.favorites-toolbar > span {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.favorite-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 36px 18px;
  padding-top: 26px;
}

.favorite-grid article > a:first-child {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3.2;
  overflow: hidden;
  background: #e7dfd6;
}

.favorite-grid article > a:first-child img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
}

.favorite-grid article > a:first-child:hover img {
  transform: scale(1.03);
}

.favorite-grid article > a:first-child span {
  position: absolute;
  bottom: 12px;
  left: 12px;
  padding: 5px 7px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 68%);
  font-size: 8px;
}

.favorite-copy {
  padding-top: 15px;
}

.favorite-copy a {
  color: var(--store-ink);
  text-decoration: none;
}

.favorite-copy h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 24px;
  font-weight: 500;
}

.favorite-copy p {
  margin: 8px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.favorite-copy strong {
  display: block;
  margin-top: 12px;
  font-size: 12px;
}

.favorite-actions {
  display: flex;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--store-line);
}

.favorite-actions > a {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  color: var(--store-ink);
  font-size: 10px;
  text-decoration: none;
}

.favorite-actions > span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

@media (max-width: 1080px) {
  .favorite-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .favorites-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .favorite-grid {
    grid-template-columns: 1fr;
  }
}
</style>
