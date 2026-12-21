<script setup>
import { onMounted, ref } from 'vue'
import { ArrowRight, RefreshCw, RotateCcw, ShoppingBag } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { listConsumerAfterSales } from '@/api/commerce/aftersales'
import { formatPrice } from '@/data/catalog'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import {
  formatDateTime,
  getAfterSaleReasonLabel,
  getAfterSaleStatusLabel,
  getAfterSaleStatusTone,
  getAfterSaleTypeLabel,
} from '@/lib/order-presenter'

const activeType = ref('ALL')
const filters = [
  { id: 'ALL', label: '全部售后' },
  { id: 1, label: '退货退款' },
  { id: 2, label: '维修' },
]
const records = ref([])
const total = ref(0)
const loading = ref(true)
const loadingMore = ref(false)
const pageNum = ref(1)
const pageSize = 10
const pageError = ref('')

async function loadRecords({ append = false } = {}) {
  if (append) loadingMore.value = true
  else {
    loading.value = true
    records.value = []
    pageNum.value = 1
  }
  pageError.value = ''
  try {
    const query = {
      pageNum: pageNum.value,
      pageSize,
    }
    if (activeType.value !== 'ALL') query.afterSaleType = Number(activeType.value)
    const result = await listConsumerAfterSales(query)
    const content = result.content || []
    records.value = append ? [...records.value, ...content] : content
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    pageError.value = error?.message || '售后记录加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function selectType(type) {
  if (String(activeType.value) === String(type)) return
  activeType.value = type
  loadRecords()
}

function loadMore() {
  if (loadingMore.value || records.value.length >= total.value) return
  pageNum.value += 1
  loadRecords({ append: true })
}

function statusClass(status) {
  const tone = getAfterSaleStatusTone(status)
  return tone ? `status-badge--${tone}` : ''
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadRecords)
</script>

<template>
  <AccountShell
    active="after-sales"
    title="售后服务"
    description="查看退货退款和维修申请，了解当前处理进度和下一步操作。"
  >
    <div class="after-sales-filter">
      <div class="segmented">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          :class="{ 'is-active': String(activeType) === String(filter.id) }"
          @click="selectType(filter.id)"
        >
          {{ filter.label }}
        </button>
      </div>
      <span>{{ loading ? '正在查询…' : `${total} 条记录` }}</span>
    </div>

    <p v-if="pageError" class="field-error page-alert" role="alert">
      {{ pageError }}
    </p>

    <div v-if="loading" class="after-sales-loading" aria-live="polite">
      <span></span>
      <p>正在读取售后记录…</p>
    </div>

    <div v-else-if="records.length" class="after-sales-list">
      <article v-for="record in records" :key="record.afterSaleId">
        <header>
          <div>
            <span>{{ getAfterSaleTypeLabel(record.afterSaleType) }}</span>
            <strong>{{ record.businessNo }}</strong>
          </div>
          <span class="status-badge" :class="statusClass(record.status)">
            {{ getAfterSaleStatusLabel(record.status) }}
          </span>
        </header>
        <div class="after-sales-body">
          <div class="after-sale-product-image">
            <img
              v-if="record.productImageUrl"
              v-image-state
              :src="resolveMediaUrl(record.productImageUrl)"
              :alt="record.productName"
              loading="lazy"
              @error="hideBrokenImage"
            />
            <ShoppingBag v-else :size="24" :stroke-width="1.3" />
          </div>
          <div>
            <p>订单 {{ record.orderNo }}</p>
            <h2>{{ record.productName }}</h2>
            <span>
              申请数量 {{ record.quantity }} ·
              {{ getAfterSaleReasonLabel(record.reasonCode) }}
            </span>
          </div>
          <div class="after-sales-amount">
            <span>{{ Number(record.afterSaleType) === 2 ? '维修费用' : '退款金额' }}</span>
            <strong>
              {{ Number(record.afterSaleType) === 2 ? '免费' : formatPrice(record.refundAmount) }}
            </strong>
          </div>
        </div>
        <footer>
          <span>{{ formatDateTime(record.createdAt) }}</span>
          <RouterLink
            class="storefront-button storefront-button--ghost"
            :to="`/account/after-sales/${record.afterSaleId}`"
          >
            查看进度
            <ArrowRight :size="16" :stroke-width="1.5" />
          </RouterLink>
        </footer>
      </article>

      <button
        v-if="records.length < total"
        class="text-button after-sales-load-more"
        type="button"
        :disabled="loadingMore"
        @click="loadMore"
      >
        {{ loadingMore ? '正在加载…' : '加载更多售后记录' }}
      </button>
    </div>

    <div v-else class="empty-state">
      <RotateCcw :size="36" :stroke-width="1.3" />
      <h2>当前类型下没有售后记录</h2>
      <p>切换其他售后类型查看，或从已完成订单的商品明细发起售后。</p>
      <RouterLink class="storefront-button" to="/account/orders">查看我的订单</RouterLink>
    </div>

    <button
      v-if="pageError && !loading"
      class="text-button after-sales-retry"
      type="button"
      @click="loadRecords()"
    >
      <RefreshCw :size="14" :stroke-width="1.5" />
      重新加载
    </button>
  </AccountShell>
</template>

<style scoped>
.after-sales-filter {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.after-sales-filter > span {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.page-alert {
  margin: 18px 0 0;
}

.after-sales-loading {
  display: grid;
  min-height: 300px;
  place-items: center;
  align-content: center;
  gap: 16px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.after-sales-loading span {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: after-sales-spin 800ms linear infinite;
}

.after-sales-list {
  display: grid;
  gap: 18px;
  padding-top: 24px;
}

.after-sales-list article {
  background: rgb(251 248 244 / 72%);
}

.after-sales-list header,
.after-sales-list footer {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
}

.after-sales-list header {
  border-bottom: 1px solid var(--store-line);
}

.after-sales-list header > div {
  display: flex;
  min-width: 0;
  gap: 12px;
  align-items: center;
}

.after-sales-list header span:first-child {
  color: var(--store-walnut);
  font-size: 10px;
  font-weight: 600;
}

.after-sales-list header strong {
  overflow: hidden;
  font-size: 10px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sales-body {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px 20px;
}

.after-sale-product-image {
  display: grid;
  width: 112px;
  aspect-ratio: 4 / 3;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.after-sales-body p {
  overflow: hidden;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sales-body h2 {
  overflow: hidden;
  margin: 8px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 24px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sales-body > div:nth-child(2) > span {
  display: block;
  margin-top: 8px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.after-sales-amount {
  text-align: right;
}

.after-sales-amount span {
  display: block;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.after-sales-amount strong {
  display: block;
  margin-top: 8px;
  font-size: 14px;
}

.after-sales-list footer {
  border-top: 1px solid var(--store-line);
}

.after-sales-list footer > span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.after-sales-load-more,
.after-sales-retry {
  justify-self: center;
}

.after-sales-retry {
  margin-top: 18px;
}

@keyframes after-sales-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 760px) {
  .after-sales-filter,
  .after-sales-list header,
  .after-sales-list footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .after-sales-body {
    grid-template-columns: 82px minmax(0, 1fr);
    padding-inline: 16px;
  }

  .after-sale-product-image {
    width: 82px;
  }

  .after-sales-amount {
    grid-column: 2;
    text-align: left;
  }

  .after-sales-list footer .storefront-button {
    width: 100%;
  }
}
</style>
