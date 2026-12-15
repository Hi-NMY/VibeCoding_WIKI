<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Coins,
  CreditCard,
  FileText,
  RefreshCw,
  RotateCcw,
  Undo2,
  XCircle,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { getAfterSale, withdrawAfterSale } from '@/api/trade/aftersales'
import { showToast } from '@/composables/useToast'
import { formatDateTime, formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const route = useRoute()
const record = ref(null)
const loading = ref(true)
const withdrawOpen = ref(false)
const withdrawing = ref(false)

const statusMeta = computed(() => {
  const map = {
    1: {
      icon: Clock3,
      kicker: '申请待审核',
      text: '处理期间相关订单暂停履约，审核前可以撤回申请。',
      tone: 'review',
    },
    2: {
      icon: RotateCcw,
      kicker: '等待退款',
      text: '商家已通过申请，退款正在处理中。',
      tone: 'refund',
    },
    3: {
      icon: CheckCircle2,
      kicker: '退款已完成',
      text: '退款金额与积分调整已经同步。',
      tone: 'completed',
    },
    4: {
      icon: XCircle,
      kicker: '申请已拒绝',
      text: '请查看商家拒绝原因。',
      tone: 'rejected',
    },
    5: {
      icon: Undo2,
      kicker: '申请已撤回',
      text: '订单或商品已恢复原状态。',
      tone: 'withdrawn',
    },
  }
  return map[record.value?.status] || map[1]
})

const progress = computed(() => {
  if (!record.value) return []
  return [
    { time: record.value.appliedAt, title: '提交申请', text: '售后申请已提交。' },
    record.value.approvedAt
      ? { time: record.value.approvedAt, title: '审核通过', text: '申请进入待退款阶段。' }
      : null,
    record.value.rejectedAt
      ? { time: record.value.rejectedAt, title: '审核拒绝', text: record.value.rejectReason }
      : null,
    record.value.withdrawnAt
      ? { time: record.value.withdrawnAt, title: '撤回申请', text: '申请已撤回。' }
      : null,
    record.value.completedAt
      ? { time: record.value.completedAt, title: '退款完成', text: '退款与积分变更已同步。' }
      : null,
  ]
    .filter(Boolean)
    .sort((left, right) => String(right.time).localeCompare(String(left.time)))
})

onMounted(loadRecord)

async function loadRecord() {
  loading.value = true
  try {
    record.value = await getAfterSale(route.params.aftersaleId)
  } catch (error) {
    record.value = null
    showToast(error?.message || '售后详情加载失败')
  } finally {
    loading.value = false
  }
}

async function confirmWithdraw() {
  if (withdrawing.value) return
  withdrawing.value = true
  try {
    record.value = await withdrawAfterSale(record.value.id)
    withdrawOpen.value = false
    showToast('售后申请已撤回', 'success')
  } catch (error) {
    showToast(error?.message || '撤回失败')
  } finally {
    withdrawing.value = false
  }
}

function itemImage() {
  return resolveProductImage(record.value?.productName, record.value?.productImageUrl)
}
</script>

<template>
  <AccountShell
    active="aftersales"
    eyebrow="AFTER SALES DETAIL"
    title="售后详情。"
    :description="record ? `售后单 ${record.afterSaleNo}` : '查看售后处理进度'"
  >
    <section v-if="loading" class="detail-state">
      <RefreshCw :size="28" class="spinning" aria-hidden="true" />
      <p>正在读取售后记录…</p>
    </section>

    <section v-else-if="!record" class="detail-state">
      <h2>没有找到这张售后单。</h2>
      <RouterLink to="/account/aftersales">返回售后中心</RouterLink>
    </section>

    <template v-else>
      <RouterLink class="back-to-list" to="/account/aftersales">
        <ArrowLeft :size="15" aria-hidden="true" />
        返回售后中心
      </RouterLink>

      <section class="after-status" :class="statusMeta.tone">
        <span class="status-icon">
          <component :is="statusMeta.icon" :size="30" stroke-width="1.6" aria-hidden="true" />
        </span>
        <div>
          <p>AFTER SALES STATUS</p>
          <h2>{{ statusMeta.kicker }}</h2>
          <span>{{ statusMeta.text }}</span>
        </div>
        <div class="status-side">
          <span>{{ record.afterSaleTypeLabel }}</span>
          <strong>{{ record.statusLabel }}</strong>
          <small>{{ formatDateTime(record.appliedAt) }}</small>
        </div>
      </section>

      <div class="after-detail-grid">
        <div class="detail-main">
          <section class="aw-panel">
            <header class="aw-panel-head">
              <div>
                <p>REFUND ITEM</p>
                <h3>售后商品</h3>
              </div>
            </header>
            <div class="after-item">
              <img :src="itemImage()" :alt="record.productName" loading="lazy" />
              <div>
                <h3>{{ record.productName }}</h3>
                <p>{{ record.specText }}</p>
                <small>关联订单 {{ record.orderNo }}</small>
              </div>
              <strong>{{ record.refundAmount ? formatMoney(record.refundAmount) : '待退款' }}</strong>
            </div>
          </section>

          <section class="aw-panel">
            <header class="aw-panel-head">
              <div>
                <p>REQUEST REASON</p>
                <h3>申请信息</h3>
              </div>
              <FileText :size="19" aria-hidden="true" />
            </header>
            <dl class="reason-grid">
              <div><dt>售后类型</dt><dd>{{ record.afterSaleTypeLabel }}</dd></div>
              <div><dt>申请原因</dt><dd>{{ record.reasonText || record.reasonCode }}</dd></div>
              <div><dt>申请时间</dt><dd>{{ formatDateTime(record.appliedAt) }}</dd></div>
              <div v-if="record.deadlineAt">
                <dt>申请截止</dt><dd>{{ formatDateTime(record.deadlineAt) }}</dd>
              </div>
              <div v-if="record.rejectReason" class="reject-note">
                <dt>拒绝原因</dt><dd>{{ record.rejectReason }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside class="detail-side">
          <section class="aw-panel refund-panel">
            <header class="aw-panel-head">
              <div>
                <p>REFUND SUMMARY</p>
                <h3>退款明细</h3>
              </div>
            </header>
            <div class="refund-amount">
              <CreditCard :size="18" aria-hidden="true" />
              <span>退款金额</span>
              <strong>{{ record.refundAmount ? formatMoney(record.refundAmount) : '待退款' }}</strong>
            </div>
            <dl>
              <div><dt>返还抵扣积分</dt><dd>{{ record.pointsReturned }}</dd></div>
              <div><dt>扣回消费积分</dt><dd>{{ record.pointsDeducted }}</dd></div>
            </dl>
            <div class="points-tip">
              <Coins :size="16" aria-hidden="true" />
              退款后积分余额允许为负，后续获得积分时会自动抵消。
            </div>
          </section>

          <section class="aw-panel">
            <header class="aw-panel-head">
              <div>
                <p>PROGRESS</p>
                <h3>处理进度</h3>
              </div>
            </header>
            <ol class="after-timeline">
              <li v-for="(step, index) in progress" :key="`${step.time}-${index}`">
                <span></span>
                <div>
                  <strong>{{ step.title }}</strong>
                  <p>{{ step.text }}</p>
                  <time>{{ formatDateTime(step.time) }}</time>
                </div>
              </li>
            </ol>
          </section>

          <section class="after-actions">
            <div>
              <p>关联订单</p>
              <RouterLink :to="`/account/orders/${record.orderId}`">
                {{ record.orderNo }}
                <span>查看订单 →</span>
              </RouterLink>
            </div>
            <button
              v-if="record.status === 1"
              class="aw-button danger"
              type="button"
              @click="withdrawOpen = true"
            >
              撤回售后申请
            </button>
          </section>
        </aside>
      </div>
    </template>
  </AccountShell>

  <Transition name="aw-modal">
    <div v-if="withdrawOpen" class="aw-modal-layer">
      <button
        class="aw-backdrop"
        type="button"
        aria-label="关闭撤回确认"
        @click="withdrawOpen = false"
      ></button>
      <section class="aw-modal-panel" role="dialog" aria-modal="true">
        <span class="aw-modal-icon danger"><Undo2 :size="21" aria-hidden="true" /></span>
        <h2>撤回这次售后申请？</h2>
        <p>撤回后本次售后结束，订单或商品恢复原有状态。</p>
        <div class="aw-modal-actions">
          <button class="aw-button soft" type="button" @click="withdrawOpen = false">
            继续等待
          </button>
          <button
            class="aw-button danger"
            type="button"
            :disabled="withdrawing"
            @click="confirmWithdraw"
          >
            {{ withdrawing ? '撤回中…' : '确认撤回' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.detail-state {
  align-items: center;
  background: #fffdf8;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  min-height: 420px;
}

.detail-state a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  padding: 12px 16px;
  text-decoration: none;
}

.spinning {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.back-to-list {
  align-items: center;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
  margin-bottom: 15px;
  text-decoration: none;
}

.after-status {
  align-items: center;
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 18px;
  grid-template-columns: auto 1fr auto;
  padding: 25px 27px;
}

.status-icon {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  color: var(--ink);
  display: flex;
  height: 64px;
  justify-content: center;
  width: 64px;
}

.after-status.refund .status-icon,
.after-status.completed .status-icon {
  background: var(--mint);
}

.after-status.rejected .status-icon,
.after-status.withdrawn .status-icon {
  background: var(--coral);
}

.after-status p {
  color: var(--sun);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0 0 5px;
}

.after-status h2 {
  font-size: 27px;
  margin: 0;
}

.after-status > div:nth-child(2) > span {
  color: rgba(255, 255, 255, 0.62);
  display: block;
  font-size: 11px;
  line-height: 1.65;
  margin-top: 6px;
}

.status-side {
  text-align: right;
}

.status-side span,
.status-side strong,
.status-side small {
  display: block;
}

.status-side span,
.status-side small {
  color: rgba(255, 255, 255, 0.52);
  font-size: 11px;
}

.status-side strong {
  color: var(--sun);
  margin: 5px 0;
}

.after-detail-grid {
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) 330px;
  margin-top: 16px;
}

.detail-main,
.detail-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.after-item {
  align-items: center;
  display: grid;
  gap: 14px;
  grid-template-columns: 72px 1fr auto;
  padding-top: 15px;
}

.after-item img {
  border-radius: 9px;
  height: 72px;
  object-fit: cover;
  width: 72px;
}

.after-item h3 {
  font-size: 17px;
  margin: 0;
}

.after-item p,
.after-item small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin: 4px 0 0;
}

.after-item > strong {
  color: var(--coral-ink);
  font-size: 18px;
}

.reason-grid {
  display: grid;
  gap: 0;
  grid-template-columns: 1fr 1fr;
  margin: 5px 0 0;
}

.reason-grid > div {
  border-bottom: 1px solid var(--line);
  padding: 14px 0;
}

.reason-grid dt {
  color: var(--muted-ink);
  font-size: 11px;
}

.reason-grid dd {
  font-size: 12px;
  font-weight: 800;
  margin: 5px 0 0;
}

.reason-grid .reject-note {
  grid-column: 1 / -1;
}

.reason-grid .reject-note dd {
  color: var(--coral-ink);
}

.refund-amount {
  align-items: center;
  background: var(--canvas);
  border-radius: 11px;
  display: grid;
  gap: 5px;
  grid-template-columns: auto 1fr;
  margin-top: 16px;
  padding: 14px;
}

.refund-amount svg {
  color: var(--coral-ink);
  grid-row: span 2;
}

.refund-amount span {
  color: var(--muted-ink);
  font-size: 11px;
}

.refund-amount strong {
  color: var(--coral-ink);
  font-size: 25px;
}

.refund-panel > dl {
  margin: 10px 0 0;
}

.refund-panel > dl > div {
  display: flex;
  font-size: 11px;
  justify-content: space-between;
  padding: 7px 0;
}

.refund-panel dd {
  margin: 0;
}

.points-tip {
  align-items: flex-start;
  background: rgba(245, 200, 76, 0.18);
  border-radius: 8px;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  gap: 7px;
  line-height: 1.6;
  margin-top: 12px;
  padding: 10px;
}

.after-timeline {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
}

.after-timeline li {
  display: grid;
  gap: 12px;
  grid-template-columns: 14px 1fr;
  padding-bottom: 18px;
}

.after-timeline li > span {
  background: var(--mint);
  border: 3px solid #fffdf8;
  border-radius: 50%;
  height: 14px;
  width: 14px;
}

.after-timeline p {
  color: var(--muted-ink);
  font-size: 11px;
  margin: 4px 0;
}

.after-timeline time {
  color: #53616b;
  font-size: 11px;
}

.after-actions {
  background: var(--sun);
  border-radius: 16px;
  padding: 20px;
}

.after-actions > div > a {
  color: var(--ink);
  font-size: 12px;
  font-weight: 900;
  text-decoration: none;
}

.after-actions > div > a span {
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.after-actions .aw-button {
  margin-top: 18px;
  width: 100%;
}

@media (max-width: 1160px) {
  .after-detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-side {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .after-actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 760px) {
  .after-status {
    align-items: start;
    grid-template-columns: auto 1fr;
    padding: 22px 18px;
  }

  .status-side {
    grid-column: 2;
    text-align: left;
  }

  .detail-side {
    display: flex;
  }

  .reason-grid {
    grid-template-columns: 1fr;
  }

  .reason-grid .reject-note {
    grid-column: auto;
  }
}
</style>
