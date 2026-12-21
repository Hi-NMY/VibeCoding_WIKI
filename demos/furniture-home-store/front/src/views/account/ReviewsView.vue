<script setup>
import { onMounted, ref } from 'vue'
import { ArrowUpRight, RefreshCw, ShoppingBag, Star } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { listConsumerReviews } from '@/api/commerce/reviews'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import { formatDateTime } from '@/lib/order-presenter'

const reviews = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 8
const loading = ref(true)
const loadingMore = ref(false)
const pageError = ref('')

async function loadReviews({ append = false } = {}) {
  if (append) loadingMore.value = true
  else {
    loading.value = true
    reviews.value = []
    pageNum.value = 1
  }
  pageError.value = ''
  try {
    const result = await listConsumerReviews({
      pageNum: pageNum.value,
      pageSize,
      sortBy: 'latest',
    })
    const content = result.content || []
    reviews.value = append ? [...reviews.value, ...content] : content
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    pageError.value = error?.message || '评价记录加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function loadMore() {
  if (loadingMore.value || reviews.value.length >= total.value) return
  pageNum.value += 1
  loadReviews({ append: true })
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadReviews)
</script>

<template>
  <AccountShell
    active="reviews"
    title="我的评价"
    description="查看已发表的使用评价、评分和图片。评价提交后暂不支持修改。"
  >
    <div class="reviews-heading">
      <p>{{ loading ? '正在加载评价…' : `已发表 ${total} 条评价` }}</p>
      <span>评价展示时会隐藏用户名和手机号，仅显示昵称。</span>
    </div>

    <p v-if="pageError" class="field-error page-alert" role="alert">
      {{ pageError }}
    </p>

    <div v-if="loading" class="reviews-loading" aria-live="polite">
      <span></span>
      <p>正在加载评价…</p>
    </div>

    <div v-else-if="reviews.length" class="reviews-list">
      <article v-for="review in reviews" :key="review.reviewId">
        <RouterLink
          :to="`/products/${review.productId}`"


          class="review-product-image"
        >
          <img
            v-if="review.productImageUrl || review.imageUrls?.[0]"
            v-image-state
            :src="resolveMediaUrl(review.productImageUrl || review.imageUrls[0])"
            :alt="`${review.productName} 商品图`"
            loading="lazy"
            @error="hideBrokenImage"
          />
          <ShoppingBag v-else :size="26" :stroke-width="1.3" />
        </RouterLink>
        <div class="review-content">
          <div class="review-topline">
            <span>{{ formatDateTime(review.createdAt) }}</span>
            <span
              class="status-badge"
              :class="Number(review.status) === 1 ? 'status-badge--success' : 'status-badge--muted'"
            >
              {{ Number(review.status) === 1 ? '公开展示' : '已隐藏' }}
            </span>
          </div>
          <RouterLink :to="`/products/${review.productId}`">
            {{ review.productName }}
          </RouterLink>
          <p class="review-sku">订单 {{ review.orderNo }}</p>
          <div class="review-stars" :aria-label="`${review.rating} 星`">
            <Star
              v-for="star in 5"
              :key="star"
              :size="16"
              :stroke-width="1.4"
              :class="{ 'is-active': review.rating >= star }"
            />
          </div>
          <p class="review-text">{{ review.content }}</p>
          <div v-if="review.imageUrls?.length" class="review-images">
            <a
              v-for="image in review.imageUrls.slice(0, 4)"
              :key="image"
              :href="resolveMediaUrl(image)"


            >
              <img
                v-image-state
                :src="resolveMediaUrl(image)"
                :alt="`${review.productName} 评价图片`"
                loading="lazy"
                @error="hideBrokenImage"
              />
            </a>
          </div>
          <p v-else class="review-no-images">本条评价未上传图片</p>
          <p v-if="review.hiddenReason" class="review-hidden-reason">
            隐藏原因：{{ review.hiddenReason }}
          </p>
        </div>
        <RouterLink
          class="review-product-link"
          :to="`/products/${review.productId}`"


        >
          查看商品
          <ArrowUpRight :size="15" :stroke-width="1.5" />
        </RouterLink>
      </article>

      <button
        v-if="reviews.length < total"
        class="text-button review-load-more"
        type="button"
        :disabled="loadingMore"
        @click="loadMore"
      >
        {{ loadingMore ? '正在加载…' : '加载更多评价' }}
      </button>
    </div>

    <div v-else class="empty-state">
      <Star :size="36" :stroke-width="1.3" />
      <h2>还没有发表评价</h2>
      <p>完成订单收货后，可以在订单详情中对每件家具发表一次评价。</p>
      <RouterLink class="storefront-button" to="/account/orders">查看我的订单</RouterLink>
    </div>

    <button
      v-if="pageError && !loading"
      class="text-button reviews-retry"
      type="button"
      @click="loadReviews()"
    >
      <RefreshCw :size="14" :stroke-width="1.5" />
      重新加载
    </button>
  </AccountShell>
</template>

<style scoped>
.reviews-heading {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.reviews-heading p,
.reviews-heading span {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.page-alert {
  margin: 18px 0 0;
}

.reviews-loading {
  display: grid;
  min-height: 300px;
  place-items: center;
  align-content: center;
  gap: 16px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.reviews-loading span {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: reviews-spin 800ms linear infinite;
}

.reviews-list {
  display: grid;
  gap: 18px;
  padding-top: 24px;
}

.reviews-list article {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr) 120px;
  gap: 24px;
  align-items: start;
  padding: 20px;
  background: rgb(251 248 244 / 72%);
}

.review-product-image {
  display: grid;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.review-product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review-topline {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.review-topline > span:first-child {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.review-content {
  min-width: 0;
}

.review-content > a {
  display: block;
  overflow: hidden;
  margin-top: 14px;
  color: var(--store-ink);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 500;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-sku {
  overflow: hidden;
  margin: 6px 0 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-stars {
  display: flex;
  gap: 4px;
  margin-top: 12px;
  color: rgb(45 35 24 / 18%);
}

.review-stars svg.is-active {
  color: #846100;
  fill: rgb(132 97 0 / 14%);
}

.review-text {
  margin: 16px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
}

.review-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.review-images a {
  width: 66px;
  height: 66px;
  overflow: hidden;
}

.review-images img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review-no-images,
.review-hidden-reason {
  margin: 14px 0 0;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.review-hidden-reason {
  color: #9a4438;
}

.review-product-link {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  justify-self: end;
  color: var(--store-ink);
  font-size: 10px;
  text-decoration: none;
}

.review-load-more,
.reviews-retry {
  justify-self: center;
}

.reviews-retry {
  margin-top: 18px;
}

@keyframes reviews-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .reviews-list article {
    grid-template-columns: 140px minmax(0, 1fr);
  }

  .review-product-link {
    grid-column: 2;
    justify-self: start;
  }
}

@media (max-width: 760px) {
  .reviews-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .reviews-list article {
    grid-template-columns: 1fr;
  }

  .review-product-image {
    aspect-ratio: 16 / 9;
  }

  .review-product-link {
    grid-column: 1;
  }
}
</style>
