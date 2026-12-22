<template>
  <div class="portal-page write-review-page">
    <SiteHeader />
    <main class="portal-container write-review-main">
      <nav class="simple-breadcrumb">
        <router-link to="/account/orders">我的订单</router-link><span>/</span><span>发表评价</span>
      </nav>
      <header>
        <p class="portal-kicker">WEARER FEEDBACK / 发表评价</p>
        <h1 class="portal-title is-compact">分享真实穿着反馈</h1>
        <p class="portal-lead">
          每件商品只能评价一次。购买颜色和尺码来自本订单，提交后不可修改。
        </p>
      </header>

      <form class="review-form" @submit.prevent="submitReview">
        <section class="portal-panel review-product-section">
          <article v-for="item in order.items" :key="item.id">
            <input
              v-model="form.itemId"
              type="radio"
              :value="item.id"
              :aria-label="`选择${item.productName}`"
            />
            <img :src="item.image" :alt="item.productName" />
            <div>
              <p>{{ item.colorName }} / {{ item.sizeName }}</p>
              <h2>{{ item.productName }}</h2>
              <span>订单完成时间 {{ order.completedAt }}</span>
            </div>
          </article>
        </section>

        <section class="portal-panel review-editor">
          <div class="portal-section-head">
            <h2>商品评价</h2>
            <span>{{ form.rating }} / 5 星</span>
          </div>
          <div class="rating-input" role="radiogroup" aria-label="评分">
            <button
              v-for="index in 5"
              :key="index"
              type="button"
              :aria-label="`${index} 星`"
              :aria-checked="form.rating === index"
              role="radio"
              @click="form.rating = index"
            >
              <Star
                :size="28"
                :stroke-width="1.3"
                :fill="index <= form.rating ? 'currentColor' : 'none'"
              />
            </button>
          </div>
          <label class="portal-field"
            ><span>评价内容</span
            ><textarea
              v-model.trim="form.content"
              class="portal-textarea"
              maxlength="1000"
              placeholder="描述版型、面料、做工或穿着感受"
            ></textarea
            ><small v-if="errors.content" class="portal-field-error">{{
              errors.content
            }}</small></label
          >
          <div class="portal-field image-upload">
            <span>评价图片（可选）</span>
            <label class="image-upload-control">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                aria-label="选择评价图片"
                @change="selectImages"
              />
              <span class="image-upload-trigger">选择图片</span>
              <span class="image-upload-copy">
                <strong>
                  {{ files.length ? `已选择 ${files.length} 张图片` : '点击选择评价图片' }}
                </strong>
                <small>
                  {{ files.length ? imageNames : '支持 JPG、PNG、WebP，最多 6 张' }}
                </small>
              </span>
            </label>
          </div>
        </section>

        <section class="portal-panel wear-section">
          <div class="portal-section-head">
            <h2>穿着反馈（可选）</h2>
            <p>身高与体重仅用于合身统计，对外展示为区间。</p>
          </div>
          <div class="portal-form-grid">
            <label class="portal-field"
              ><span>身高 / cm</span
              ><input v-model.number="form.height" class="portal-input" type="number"
            /></label>
            <label class="portal-field"
              ><span>体重 / kg</span
              ><input v-model.number="form.weight" class="portal-input" type="number"
            /></label>
            <div class="portal-field">
              <span>合身感受</span>
              <div class="portal-choice-row">
                <button
                  v-for="fit in fits"
                  :key="fit.value"
                  type="button"
                  :class="{ active: form.fitFeedback === fit.value }"
                  @click="form.fitFeedback = fit.value"
                >
                  {{ fit.label }}
                </button>
              </div>
            </div>
            <div class="portal-field">
              <span>选码建议</span>
              <div class="portal-choice-row">
                <button
                  v-for="advice in sizeAdvices"
                  :key="advice.value"
                  type="button"
                  :class="{ active: form.sizeAdvice === advice.value }"
                  @click="form.sizeAdvice = advice.value"
                >
                  {{ advice.label }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <div class="submit-review-bar">
          <span>提交后不可修改，管理员可进行一次官方回复。</span
          ><button class="portal-button portal-button-primary" type="submit" :disabled="submitting">
            {{ submitting ? '正在提交' : '提交评价' }}
          </button>
        </div>
      </form>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Star } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { getOrderDetail } from '@/api/commerce/orders'
import { uploadCustomerFiles } from '@/api/files'
import { submitReview as submitReviewRequest } from '@/api/review/reviews'

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()
const order = ref({ items: [] })
const fits = [
  { value: 1, label: '偏紧' },
  { value: 2, label: '合身' },
  { value: 3, label: '偏松' },
]
const sizeAdvices = [
  { value: 1, label: '大一码' },
  { value: 2, label: '保持原码' },
  { value: 3, label: '小一码' },
]
const form = reactive({
  itemId: '',
  rating: 5,
  content: '',
  height: 178,
  weight: 72,
  fitFeedback: 2,
  sizeAdvice: 2,
})
const errors = reactive({ content: '' })
const imageNames = ref('未选择图片')
const files = ref([])
const submitting = ref(false)

document.title = '发表评价 · 正式男士正装'

function errorMessage(error) {
  return error?.response?.data?.message ?? error?.data?.message ?? '请求失败，请稍后重试'
}

function selectImages(event) {
  files.value = [...event.target.files].slice(0, 6)
  imageNames.value = files.value.map((file) => file.name).join('、') || '未选择图片'
}

async function submitReview() {
  errors.content = form.content.length >= 10 ? '' : '评价内容至少需要 10 个字'
  if (errors.content || !form.itemId) return
  try {
    submitting.value = true
    const uploaded = files.value.length ? await uploadCustomerFiles('review', files.value) : []
    await submitReviewRequest({
      orderId: order.value.id,
      orderItemId: form.itemId,
      rating: form.rating,
      content: form.content,
      heightCm: form.height,
      weightKg: form.weight,
      fitFeedback: form.fitFeedback,
      sizeAdvice: form.sizeAdvice,
      imageUrls: uploaded.map((file) => file.url),
    })
    showToast('评价已提交')
    await router.push('/account/reviews')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    order.value = await getOrderDetail(route.params.orderId)
    form.itemId = order.value.items[0]?.id || ''
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
})
</script>

<style scoped>
.write-review-main {
  padding-top: 138px;
  padding-bottom: 120px;
}

.simple-breadcrumb {
  display: flex;
  gap: 10px;
  color: var(--portal-muted);
  font-size: 12px;
}

.write-review-main > header {
  margin-top: 28px;
}

.review-form {
  display: grid;
  gap: 22px;
  margin-top: 42px;
}

.review-product-section,
.review-editor,
.wear-section {
  padding: 26px;
}

.review-product-section article {
  display: grid;
  grid-template-columns: 22px 86px 1fr;
  gap: 16px;
  align-items: center;
}

.review-product-section input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

.review-product-section img {
  width: 86px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.review-product-section p {
  margin: 0;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.review-product-section h2 {
  margin: 7px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.review-product-section span {
  display: block;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
}

.review-editor .portal-section-head span {
  color: var(--portal-muted);
  font-size: 12px;
}

.rating-input {
  display: flex;
  gap: 6px;
  margin: 22px 0;
  color: var(--portal-orange);
}

.rating-input button {
  padding: 0;
  background: transparent;
  border: 0;
}

.review-editor > .portal-field,
.image-upload {
  margin-top: 18px;
}

.image-upload-control {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 66px;
  overflow: hidden;
  padding: 10px 14px;
  color: var(--portal-ink);
  background: #fff;
  border: 1px solid var(--portal-line);
  cursor: pointer;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease;
}

.image-upload-control:hover,
.image-upload-control:focus-within {
  border-color: var(--portal-ink);
  box-shadow: 0 0 0 3px rgba(2, 23, 62, 0.08);
}

.image-upload-control input {
  position: absolute;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.image-upload-trigger {
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 40px;
  padding: 0 16px;
  color: #fff;
  background: var(--portal-ink);
  font-size: 13px;
  font-weight: 600;
}

.image-upload-copy {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 4px;
  min-width: 0;
}

.image-upload-copy strong {
  color: var(--portal-ink);
  font-size: 13px;
  font-weight: 600;
}

.image-upload-copy small {
  overflow: hidden;
  color: #4e5866;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wear-section .portal-form-grid {
  margin-top: 22px;
}

.submit-review-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  padding: 20px 24px;
  color: #bec6d2;
  background: var(--portal-ink);
  font-size: 12px;
}

.submit-review-bar .portal-button {
  color: var(--portal-ink);
  background: var(--portal-orange);
  border-color: var(--portal-orange);
}

@media (max-width: 900px) {
  .write-review-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .review-product-section,
  .review-editor,
  .wear-section {
    padding: 20px 18px;
  }

  .submit-review-bar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
