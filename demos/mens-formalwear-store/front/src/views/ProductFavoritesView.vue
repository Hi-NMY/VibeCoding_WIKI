<template>
  <AccountShell
    eyebrow="SAVED PRODUCTS / 商品收藏"
    title="商品收藏"
    description="收藏商品的当前价格、库存和可购状态会实时更新，售罄商品仍会保留在收藏中。"
  >
    <div class="favorite-head">
      <span>{{ rows.length }} 件收藏商品</span>
      <router-link to="/products">继续浏览</router-link>
    </div>
    <div v-if="rows.length" class="favorite-grid">
      <article v-for="product in rows" :key="product.id">
        <router-link :to="`/products/${product.id}`" class="favorite-image">
          <img
            :src="product.image"
            :alt="product.alt"
            :style="{ objectPosition: product.position }"
          />
          <span v-if="product.soldOut" class="portal-badge is-danger">已售罄</span>
        </router-link>
        <div class="favorite-copy">
          <p>{{ product.sceneLabel }} · {{ product.category }}</p>
          <h2>{{ product.name }}</h2>
          <div>
            <strong>{{ formatMoney(product.price) }}</strong>
            <span>{{ product.soldOut ? '暂不可购' : '现货可购' }}</span>
          </div>
        </div>
        <footer>
          <router-link :to="`/products/${product.id}`">查看商品</router-link>
          <button type="button" @click="removeFavorite(product)">取消收藏</button>
        </footer>
      </article>
    </div>
    <div v-else class="portal-empty">
      <h3>还没有收藏商品</h3>
      <p>在商品详情点击收藏后，会显示在这里。</p>
    </div>
  </AccountShell>
</template>

<script setup>
import { onMounted, ref } from 'vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import {
  getProductFavorites,
  removeProductFavorite,
} from '@/api/account/favorites'
import { formatMoney } from '@/utils/format'

const { showToast } = useToast()
const rows = ref([])

document.title = '商品收藏 · 正式男士正装'

async function loadFavorites() {
  rows.value = (await getProductFavorites()).map((item) => ({
    id: item.productId,
    favoriteId: item.favoriteId,
    name: item.name,
    image: item.image,
    alt: item.name,
    position: '50% 45%',
    sceneLabel: item.available ? '现货可购' : '当前不可购',
    category: '收藏商品',
    price: Number(item.price),
    soldOut: !item.available,
  }))
}

async function removeFavorite(product) {
  await removeProductFavorite(product.id)
  rows.value = rows.value.filter((item) => item.id !== product.id)
  showToast('已取消商品收藏')
}

onMounted(loadFavorites)
</script>

<style scoped>
.favorite-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--portal-line);
  color: var(--portal-muted);
  font-size: 13px;
}

.favorite-head a {
  padding-bottom: 4px;
  border-bottom: 1px solid var(--portal-line);
}

.favorite-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
  margin-top: 24px;
}

.favorite-grid article {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  grid-template-rows: auto auto;
  column-gap: 24px;
  min-width: 0;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.favorite-image {
  position: relative;
  display: block;
  grid-row: 1 / 3;
  overflow: hidden;
  width: 180px;
  aspect-ratio: 4 / 5;
  background: #ddd9d0;
}

.favorite-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.favorite-image .portal-badge {
  position: absolute;
  right: 12px;
  bottom: 12px;
}

.favorite-copy {
  align-self: end;
  padding-top: 0;
}

.favorite-copy p {
  margin: 0 0 7px;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.favorite-copy h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 600;
}

.favorite-copy > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 12px;
  padding-top: 11px;
  border-top: 1px solid var(--portal-line);
}

.favorite-copy strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
}

.favorite-copy span {
  color: #286b49;
  font-size: 12px;
}

.favorite-grid footer {
  display: flex;
  gap: 16px;
  align-self: start;
  margin-top: 10px;
}

.favorite-grid footer a,
.favorite-grid footer button {
  padding: 0;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  font-size: 12px;
}

@media (max-width: 560px) {
  .favorite-grid article {
    grid-template-columns: 110px minmax(0, 1fr);
    column-gap: 16px;
  }

  .favorite-image {
    width: 110px;
  }

  .favorite-copy h2 {
    font-size: 20px;
  }
}
</style>
