<script setup>
import { computed, onMounted, ref } from 'vue'
import { Heart, HeartOff, LoaderCircle, ShoppingBag } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import ProductCard from '@/components/catalog/ProductCard.vue'
import { showToast } from '@/composables/useToast'
import { cancelFavorite, getFavorites } from '@/api/notification/favorites'
import { resolveProductImage } from '@/utils/product-image'

const favorites = ref([])
const loading = ref(false)
const loadError = ref('')
const removingId = ref('')

const availableCount = computed(
  () => favorites.value.filter((item) => item.tone !== 'soldout').length,
)

function favoriteCard(item) {
  return {
    id: item.productId,
    name: item.productName,
    image: resolveProductImage(item.productName, item.mainImageUrl),
    category: '收藏商品',
    meta: item.subtitle || '珍惜每次比较，适合时再带回家。',
    tag: item.available ? '当前可售' : '暂不可售',
    price: Number(item.minPrice || 0),
  }
}

async function loadFavorites() {
  loading.value = true
  loadError.value = ''
  try {
    const records = await getFavorites()
    favorites.value = (records || []).map((record) => ({
      ...record,
      product: favoriteCard(record),
      addedAt: String(record.favoritedAt || '').slice(0, 10),
      availability: record.available ? '当前可售' : '暂不可售',
      tone: record.available ? 'available' : 'soldout',
    }))
  } catch {
    loadError.value = '收藏加载失败，请稍后重试。'
    showToast(loadError.value)
  } finally {
    loading.value = false
  }
}

async function removeFavorite(productId) {
  if (removingId.value) return
  removingId.value = productId
  try {
    await cancelFavorite(productId)
    favorites.value = favorites.value.filter((item) => item.product.id !== productId)
    showToast('已取消收藏')
  } catch {
    showToast('取消收藏失败，请稍后重试')
  } finally {
    removingId.value = ''
  }
}

onMounted(loadFavorites)
</script>

<template>
  <AccountShell
    active="favorites"
    eyebrow="SAVED FAVORITES"
    title="我的收藏。"
    description="把想再比较一下的玩具留在这里，最近收藏会优先展示。"
  >
    <div class="aw-toolbar">
      <div class="aw-toolbar-copy">
        <p>SAVED FOR LATER</p>
        <h2>{{ favorites.length }} 件喜欢的玩具</h2>
        <span>其中 {{ availableCount }} 件当前可售，下架或缺货商品会保留收藏状态。</span>
      </div>
      <div class="aw-toolbar-actions">
        <RouterLink class="aw-button primary" to="/products">
          <ShoppingBag :size="16" aria-hidden="true" />
          继续逛逛
        </RouterLink>
      </div>
    </div>

    <div v-if="loading" class="aw-empty">
      <span class="aw-empty-icon"><LoaderCircle :size="34" aria-hidden="true" /></span>
      <h3>正在整理收藏。</h3>
      <p>最近喜欢过的玩具马上就好。</p>
    </div>

    <div v-else-if="loadError" class="aw-empty">
      <span class="aw-empty-icon"><HeartOff :size="34" aria-hidden="true" /></span>
      <h3>{{ loadError }}</h3>
      <button class="aw-button primary" type="button" @click="loadFavorites">重新加载</button>
    </div>

    <div v-else-if="favorites.length" class="favorite-grid">
      <div v-for="item in favorites" :key="item.product.id" class="favorite-item">
        <ProductCard :product="item.product" compact />
        <span class="availability" :class="item.tone">{{ item.availability }}</span>
        <div class="favorite-meta">
          <span
            ><Heart :size="13" fill="currentColor" aria-hidden="true" />收藏于
            {{ item.addedAt }}</span
          >
          <div class="meta-actions">
            <RouterLink v-if="item.tone === 'soldout'" to="/account/stock-alerts"
              >查看到货提醒</RouterLink
            >
            <RouterLink v-else :to="`/products/${item.product.id}`">查看详情</RouterLink>
            <button
              type="button"
              :aria-label="`取消收藏${item.product.name}`"
              :disabled="removingId === item.product.id"
              @click="removeFavorite(item.product.id)"
            >
              <HeartOff :size="13" aria-hidden="true" />
              取消收藏
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="aw-empty">
      <span class="aw-empty-icon"><Heart :size="34" aria-hidden="true" /></span>
      <h3>收藏夹现在是空的。</h3>
      <p>看到想比较的玩具时先收藏，之后回来就能快速找到。</p>
      <RouterLink class="aw-button primary" to="/products">去发现好物</RouterLink>
    </div>
  </AccountShell>
</template>

<style scoped>
.favorite-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 24px;
}

.favorite-item {
  min-width: 0;
  position: relative;
}

.favorite-item :deep(.product-card) {
  background: #fffdf8;
}

.availability {
  background: var(--mint);
  border-radius: 999px;
  color: var(--ink);
  font-size: 11px;
  font-weight: 900;
  padding: 7px 10px;
  position: absolute;
  right: 19px;
  top: 19px;
}

.availability.low {
  background: var(--sun);
}

.availability.soldout {
  background: var(--coral);
  color: var(--ink);
}

.favorite-meta {
  align-items: center;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  justify-content: space-between;
  padding: 7px 7px 0;
}

.favorite-meta span {
  align-items: center;
  display: inline-flex;
  gap: 5px;
}

.favorite-meta span svg {
  color: var(--coral-ink);
}

.meta-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
}

.meta-actions a,
.meta-actions button {
  color: var(--ink);
  font: inherit;
  font-size: 11px;
  font-weight: 900;
  text-decoration: none;
}

.meta-actions button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  display: inline-flex;
  gap: 4px;
  padding: 0;
}

.meta-actions button:disabled {
  cursor: wait;
  opacity: 0.5;
}

@media (max-width: 1280px) {
  .favorite-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .favorite-grid {
    grid-template-columns: 1fr;
  }
}
</style>
