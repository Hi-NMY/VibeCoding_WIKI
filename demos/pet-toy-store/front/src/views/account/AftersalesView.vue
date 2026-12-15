<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowRight, CheckCircle2, Clock3, Headphones, RotateCcw, XCircle } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { getAfterSales } from '@/api/trade/aftersales'
import { showToast } from '@/composables/useToast'
import { formatDateTime, formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const records = ref([])
const loading = ref(true)
const activeFilter = ref('ALL')

const statusMeta = {
  1: { icon: Clock3, tone: 'review', label: '待审核' },
  2: { icon: RotateCcw, tone: 'refund', label: '待退款' },
  3: { icon: CheckCircle2, tone: 'completed', label: '已完成' },
  4: { icon: XCircle, tone: 'rejected', label: '已拒绝' },
  5: { icon: XCircle, tone: 'withdrawn', label: '已撤回' },
}

const filterOptions = computed(() => [
  { value: 'ALL', label: '全部售后', count: records.value.length },
  {
    value: 'REVIEW',
    label: '待审核',
    count: records.value.filter((item) => item.status === 1).length,
  },
  {
    value: 'REFUND',
    label: '待退款',
    count: records.value.filter((item) => item.status === 2).length,
  },
  {
    value: 'COMPLETED',
    label: '已完成',
    count: records.value.filter((item) => item.status === 3).length,
  },
  {
    value: 'CLOSED',
    label: '已关闭',
    count: records.value.filter((item) => [4, 5].includes(item.status)).length,
  },
])

const visibleRecords = computed(() => {
  if (activeFilter.value === 'ALL') return records.value
  if (activeFilter.value === 'REVIEW') {
    return records.value.filter((item) => item.status === 1)
  }
  if (activeFilter.value === 'REFUND') {
    return records.value.filter((item) => item.status === 2)
  }
  if (activeFilter.value === 'COMPLETED') {
    return records.value.filter((item) => item.status === 3)
  }
  return records.value.filter((item) => [4, 5].includes(item.status))
})

const summary = computed(() => [
  {
    label: '待审核',
    value: records.value.filter((item) => item.status === 1).length,
    hint: '可撤回申请',
  },
  {
    label: '待退款',
    value: records.value.filter((item) => item.status === 2).length,
    hint: '退款处理中',
  },
  {
    label: '退款完成',
    value: records.value.filter((item) => item.status === 3).length,
    hint: '累计完成',
  },
])

onMounted(loadRecords)

async function loadRecords() {
  loading.value = true
  try {
    records.value = (await getAfterSales()) || []
  } catch (error) {
    showToast(error?.message || '售后记录加载失败')
  } finally {
    loading.value = false
  }
}

function metaOf(item) {
  return statusMeta[item.status] || statusMeta[1]
}

function itemImage(item) {
  return resolveProductImage(item.productName, item.productImageUrl)
}
</script>

<template>
  <AccountShell
    active="aftersales"
    eyebrow="AFTER SALES"
    title="售后中心。"
    description="查看整单取消与退货退款进度，审核前可以主动撤回申请。"
  >
    <section class="after-summary">
      <div>
        <p>AFTER SALES OVERVIEW</p>
        <h2>每个问题都能继续追踪。</h2>
        <span>待审核期间相关订单会暂停履约，撤回或拒绝后恢复原有状态。</span>
      </div>
      <div class="summary-metrics">
        <article v-for="item in summary" :key="item.label">
          <strong>{{ item.value }}</strong>
          <span>{{ item.label }}</span>
          <small>{{ item.hint }}</small>
        </article>
      </div>
    </section>

    <div class="aw-toolbar after-toolbar">
      <div class="aw-tabs" role="tablist" aria-label="售后状态筛选">
        <button
          v-for="option in filterOptions"
          :key="option.value"
          class="aw-tab"
          :class="{ active: activeFilter === option.value }"
          type="button"
          @click="activeFilter = option.value"
        >
          {{ option.label }} <span>{{ option.count }}</span>
        </button>
      </div>
      <RouterLink class="aw-button soft" to="/account/orders">
        <Headphones :size="16" aria-hidden="true" />
        查看订单
      </RouterLink>
    </div>

    <div v-if="loading" class="aw-empty after-empty">
      <span class="aw-empty-icon"><RotateCcw :size="34" aria-hidden="true" /></span>
      <h3>正在读取售后记录…</h3>
    </div>

    <div v-else-if="visibleRecords.length" class="after-list">
      <article v-for="item in visibleRecords" :key="item.id" class="after-card">
        <header>
          <div>
            <span>{{ item.afterSaleTypeLabel }}</span>
            <p>售后单 {{ item.afterSaleNo }}</p>
          </div>
          <strong :class="metaOf(item).tone">
            <component :is="metaOf(item).icon" :size="14" aria-hidden="true" />
            {{ item.statusLabel }}
          </strong>
        </header>

        <div class="after-body">
          <div class="after-products">
            <img :src="itemImage(item)" :alt="item.productName" loading="lazy" />
            <div>
              <p>{{ item.productName }}</p>
              <span>{{ item.specText }} · {{ item.reasonText || item.reasonCode }}</span>
            </div>
          </div>
          <dl>
            <div>
              <dt>退款金额</dt>
              <dd>{{ item.refundAmount ? formatMoney(item.refundAmount) : '待退款' }}</dd>
            </div>
            <div>
              <dt>申请时间</dt>
              <dd>{{ formatDateTime(item.appliedAt) }}</dd>
            </div>
          </dl>
        </div>

        <footer>
          <span v-if="item.status === 1">待审核期间可以撤回申请</span>
          <span v-else-if="item.status === 2">商家已通过，退款正在处理中</span>
          <span v-else-if="item.status === 4">{{ item.rejectReason }}</span>
          <span v-else-if="item.status === 5">申请已撤回</span>
          <span v-else>退款和积分影响已完成</span>
          <RouterLink :to="`/account/aftersales/${item.id}`">
            查看处理进度
            <ArrowRight :size="14" aria-hidden="true" />
          </RouterLink>
        </footer>
      </article>
    </div>

    <div v-else class="aw-empty after-empty">
      <span class="aw-empty-icon"><RotateCcw :size="34" aria-hidden="true" /></span>
      <h3>这个状态下没有售后记录。</h3>
      <p>切换筛选查看其他售后，或前往订单处理收货和评价。</p>
      <RouterLink class="aw-button primary" to="/account/orders">返回我的订单</RouterLink>
    </div>
  </AccountShell>
</template>

<style scoped>
.after-summary {
  align-items: end;
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 30px;
  grid-template-columns: 1fr auto;
  padding: 28px 30px;
}

.after-summary > div:first-child > p {
  color: var(--sun);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0;
}

.after-summary h2 {
  font-size: clamp(30px, 2.3vw, 44px);
  letter-spacing: -1.6px;
  line-height: 1.25;
  margin: 13px 0 8px;
}

.after-summary > div:first-child > span {
  color: rgba(255, 255, 255, 0.58);
  font-size: 11px;
}

.summary-metrics {
  display: flex;
  gap: 1px;
}

.summary-metrics article {
  background: rgba(255, 255, 255, 0.08);
  min-width: 92px;
  padding: 13px 17px;
  text-align: center;
}

.summary-metrics strong,
.summary-metrics span,
.summary-metrics small {
  display: block;
}

.summary-metrics strong {
  color: var(--sun);
  font-size: 25px;
}

.summary-metrics span {
  font-size: 11px;
  font-weight: 900;
  margin-top: 3px;
}

.summary-metrics small {
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  margin-top: 3px;
}

.after-toolbar {
  align-items: center;
  margin-top: 24px;
}

.after-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 16px;
}

.after-card {
  background: #fffdf8;
  border-radius: 16px;
  padding: 21px;
}

.after-card > header {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding-bottom: 14px;
}

.after-card > header > div {
  align-items: center;
  display: flex;
  gap: 11px;
}

.after-card > header span {
  background: var(--canvas);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
  padding: 6px 9px;
}

.after-card > header p {
  color: var(--muted-ink);
  font-size: 11px;
  margin: 0;
}

.after-card > header strong {
  align-items: center;
  border-radius: 999px;
  display: inline-flex;
  font-size: 11px;
  gap: 5px;
  padding: 7px 10px;
}

.after-card > header strong.review {
  background: rgba(245, 200, 76, 0.25);
  color: #775600;
}

.after-card > header strong.refund {
  background: rgba(104, 201, 190, 0.17);
  color: #2f6f67;
}

.after-card > header strong.completed {
  background: var(--canvas);
  color: var(--muted-ink);
}

.after-card > header strong.rejected,
.after-card > header strong.withdrawn {
  background: #f8ded6;
  color: var(--coral-ink);
}

.after-body {
  align-items: center;
  display: flex;
  gap: 24px;
  justify-content: space-between;
  padding: 17px 0;
}

.after-products {
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
}

.after-products img {
  border-radius: 9px;
  height: 64px;
  object-fit: cover;
  width: 64px;
}

.after-products p {
  font-size: 16px;
  font-weight: 900;
  margin: 0;
}

.after-products span {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.after-body dl {
  display: flex;
  gap: 30px;
  margin: 0;
  text-align: right;
}

.after-body dt {
  color: var(--muted-ink);
  font-size: 11px;
}

.after-body dd {
  font-size: 11px;
  font-weight: 800;
  margin: 5px 0 0;
}

.after-card > footer {
  align-items: center;
  border-top: 1px solid var(--line);
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding-top: 14px;
}

.after-card > footer > span {
  color: var(--muted-ink);
  font-size: 11px;
}

.after-card > footer a {
  align-items: center;
  background: var(--ink);
  border-radius: 7px;
  color: #fff;
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
  padding: 9px 11px;
  text-decoration: none;
}

.after-empty {
  margin-top: 16px;
}

@media (max-width: 1040px) {
  .after-summary {
    align-items: start;
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .summary-metrics {
    width: 100%;
  }

  .summary-metrics article {
    flex: 1;
  }

  .after-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .after-body {
    align-items: flex-start;
    flex-direction: column;
  }

  .after-body dl {
    text-align: left;
  }

  .after-card > footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
