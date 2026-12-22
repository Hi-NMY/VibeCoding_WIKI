<template>
  <AccountShell
    eyebrow="SAVED OUTFITS / 搭配收藏"
    title="搭配收藏"
    description="收藏会保留搭配中的商品组合；打开时更新商品价格、库存和可查看状态。"
  >
    <div class="outfit-favorite-head">
      <span>{{ rows.length }} 套收藏搭配</span>
    </div>
    <div v-if="rows.length" class="saved-outfit-list">
      <article v-for="outfit in rows" :key="outfit.id">
        <router-link :to="`/outfits/${outfit.id}`" class="saved-cover">
          <img
            :src="outfit.cover"
            :alt="outfit.name"
            :style="{ objectPosition: outfit.position }"
          />
          <span>{{ outfit.sourceActive ? '搭配可查看' : '搭配已下线' }}</span>
        </router-link>
        <div class="saved-copy">
          <p>{{ outfit.sceneLabel }} · 收藏于 {{ outfit.savedAt }}</p>
          <h2>{{ outfit.name }}</h2>
          <p>{{ outfit.summary }}</p>
          <div class="snapshot-products">
            <span v-for="product in outfit.snapshotProducts" :key="product.id">
              {{ product.name }} · {{ product.soldOut ? '售罄' : '可购' }}
            </span>
          </div>
          <footer>
            <router-link v-if="outfit.sourceActive" :to="`/outfits/${outfit.id}`">
              打开搭配
            </router-link>
            <span v-else>原搭配已下线，仅展示收藏时的搭配内容</span>
            <button type="button" @click="removeFavorite(outfit)">取消收藏</button>
          </footer>
        </div>
      </article>
    </div>
    <div v-else class="portal-empty">
      <h3>还没有收藏搭配</h3>
      <p>在搭配详情点击收藏后，会保存当时的商品组合。</p>
    </div>
  </AccountShell>
</template>

<script setup>
import { onMounted, ref } from 'vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { useToast } from '@/composables/useToast'
import {
  getOutfitFavorites,
  removeOutfitFavorite,
} from '@/api/account/favorites'

const { showToast } = useToast()
const rows = ref([])
document.title = '搭配收藏 · 正式男士正装'

async function loadFavorites() {
  rows.value = (await getOutfitFavorites()).map((item) => ({
    id: String(item.sourceContentId),
    sourceContentId: String(item.sourceContentId),
    name: item.name,
    cover: item.coverUrl,
    position: '50% 45%',
    sourceActive: item.sourceAvailable,
    sceneLabel: '正装搭配',
    savedAt: item.favoritedAt,
    summary: item.summary,
    snapshotProducts: item.items.map((product) => ({
      id: product.productId,
      name: product.name,
      soldOut: !product.available,
    })),
  }))
}

async function removeFavorite(outfit) {
  await removeOutfitFavorite(outfit.sourceContentId)
  rows.value = rows.value.filter((item) => item.sourceContentId !== outfit.sourceContentId)
  showToast('已取消搭配收藏')
}

onMounted(loadFavorites)
</script>

<style scoped>
.outfit-favorite-head {
  padding-bottom: 18px;
  color: var(--portal-muted);
  border-bottom: 1px solid var(--portal-line);
  font-size: 13px;
}

.saved-outfit-list {
  display: grid;
  gap: 30px;
  margin-top: 24px;
}

.saved-outfit-list article {
  display: grid;
  grid-template-columns: minmax(260px, 0.7fr) minmax(0, 1fr);
  gap: 28px;
  padding-bottom: 30px;
  border-bottom: 1px solid var(--portal-line);
}

.saved-cover {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 16 / 10;
  background: #ddd9d0;
}

.saved-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.saved-cover span {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 7px 9px;
  color: #fff;
  background: rgba(2, 23, 62, 0.82);
  font-size: 12px;
}

.saved-copy > p:first-child {
  margin: 0;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.saved-copy h2 {
  margin: 13px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 28px;
  font-weight: 600;
}

.saved-copy > p:nth-of-type(2) {
  margin: 12px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.75;
}

.snapshot-products {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.snapshot-products span {
  padding: 7px 9px;
  color: var(--portal-muted);
  background: #ece9e1;
  font-size: 12px;
}

.saved-copy footer {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 22px;
  padding-top: 14px;
  border-top: 1px solid var(--portal-line);
}

.saved-copy footer a,
.saved-copy footer button {
  padding: 0;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  font-size: 12px;
}

.saved-copy footer span {
  color: #8f3f30;
  font-size: 12px;
}

@media (max-width: 900px) {
  .saved-outfit-list article {
    grid-template-columns: 1fr;
  }
}
</style>
