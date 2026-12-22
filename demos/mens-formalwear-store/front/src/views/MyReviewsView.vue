<template>
  <AccountShell
    eyebrow="MY REVIEWS / 我的评价"
    title="我的评价"
    description="查看已经提交的评价、结构化穿着反馈和管理员官方回复。"
  >
    <div class="review-head">
      <span>{{ rows.length }} 条有效评价</span>
    </div>
    <div class="submitted-review-list">
      <article v-for="review in rows" :key="review.id">
        <img :src="review.image" :alt="review.productName" />
        <div>
          <p>{{ review.createdAt }} · {{ review.purchasedSku }}</p>
          <h2>{{ review.productName }}</h2>
          <div class="rating-stars" :aria-label="`${review.rating} 星`">
            <Star
              v-for="index in 5"
              :key="index"
              :size="14"
              :stroke-width="1.4"
              :fill="index <= review.rating ? 'currentColor' : 'none'"
            />
          </div>
          <p class="review-content">{{ review.content }}</p>
          <div class="wear-feedback">
            <span>合身感受：{{ review.fitFeedback }}</span
            ><span>选码建议：{{ review.sizeAdvice }}</span>
          </div>
          <div class="admin-reply">
            <strong>官方回复</strong>
            <p>{{ review.adminReply }}</p>
          </div>
        </div>
      </article>
    </div>
    <div v-if="!rows.length" class="portal-empty">
      <h3>还没有评价</h3>
      <p>完成订单后可以对商品行发表一次评价。</p>
    </div>
  </AccountShell>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Star } from '@lucide/vue'

import AccountShell from '@/components/account/AccountShell.vue'
import { getMyReviews } from '@/api/review/reviews'

const rows = ref([])
const fitLabels = { 1: '偏紧', 2: '合身', 3: '偏松' }
const adviceLabels = { 1: '大一码', 2: '保持原码', 3: '小一码' }

document.title = '我的评价 · 正式男士正装'

onMounted(async () => {
  const data = await getMyReviews()
  rows.value = data.map((review) => ({
    id: review.id,
    image: review.image,
    productName: review.productName,
    purchasedSku: `${review.colorName} / ${review.sizeName}`,
    createdAt: review.createdAt,
    rating: review.rating,
    content: review.content,
    fitFeedback: fitLabels[review.fitFeedback] || '未填写',
    sizeAdvice: adviceLabels[review.sizeAdvice] || '未填写',
    adminReply: review.adminReply || '暂未回复',
  }))
})
</script>

<style scoped>
.review-head {
  padding-bottom: 18px;
  color: var(--portal-muted);
  border-bottom: 1px solid var(--portal-line);
  font-size: 13px;
}

.submitted-review-list {
  display: grid;
  gap: 22px;
  margin-top: 22px;
}

.submitted-review-list article {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 22px;
  padding: 22px;
  background: #fff;
  border: 1px solid var(--portal-line);
}

.submitted-review-list img {
  width: 100px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.submitted-review-list article > div > p:first-child {
  margin: 0;
  color: var(--portal-muted);
  font-size: 12px;
}

.submitted-review-list h2 {
  margin: 8px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 600;
}

.rating-stars {
  display: flex;
  gap: 4px;
  margin-top: 9px;
  color: var(--portal-orange);
}

.review-content {
  margin: 13px 0 0;
  font-size: 14px;
  line-height: 1.75;
}

.wear-feedback {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.wear-feedback span {
  padding: 7px 9px;
  color: var(--portal-muted);
  background: #ece9e1;
  font-size: 12px;
}

.admin-reply {
  margin-top: 16px;
  padding: 14px 16px;
  background: #f2f0ea;
}

.admin-reply strong {
  font-size: 12px;
}

.admin-reply p {
  margin: 7px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
  line-height: 1.7;
}

@media (max-width: 560px) {
  .submitted-review-list article {
    grid-template-columns: 1fr;
  }

  .submitted-review-list img {
    width: 100%;
    max-width: 160px;
  }
}
</style>
