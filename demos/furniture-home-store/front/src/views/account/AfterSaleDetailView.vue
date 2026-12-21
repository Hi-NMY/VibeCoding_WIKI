<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, Clock, RefreshCw, RotateCcw, ShoppingBag, Truck, X } from '@lucide/vue'
import { useRoute } from 'vue-router'
import AccountShell from '@/components/account/AccountShell.vue'
import {
  getConsumerAfterSaleDetail,
  markConsumerAfterSaleReturned,
} from '@/api/commerce/aftersales'
import { useToast } from '@/composables/useToast'
import { formatPrice } from '@/data/catalog'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import {
  formatDateTime,
  getAfterSaleReasonLabel,
  getAfterSaleStatusLabel,
  getAfterSaleStatusTone,
  getAfterSaleTypeLabel,
} from '@/lib/order-presenter'

const route = useRoute()
const { showToast } = useToast()
const record = ref(null)
const loading = ref(true)
const pageError = ref('')
const returnDialogOpen = ref(false)
const returnSubmitting = ref(false)
const returnForm = ref({
  note: '',
  trackingNo: '',
})
const returnError = ref('')

const typeLabel = computed(() => getAfterSaleTypeLabel(record.value?.afterSaleType))
const statusLabel = computed(() => getAfterSaleStatusLabel(record.value?.status))
const statusClass = computed(() => {
  const tone = getAfterSaleStatusTone(record.value?.status)
  return tone ? `status-badge--${tone}` : ''
})
const canMarkReturned = computed(() => Number(record.value?.status) === 2)
const nextStep = computed(() => {
  const status = Number(record.value?.status)
  if (status === 1) return '等待商家审核申请。'
  if (status === 2) return '请按商家处理说明将商品退回，并填写退回信息。'
  if (status === 3) return '等待商家确认收到退回商品。'
  if (status === 4) return '商家已确认收货，正在处理退款。'
  if (status === 7) return '维修申请已通过，等待商家安排送修。'
  if (status === 8) return '商品正在维修中，等待维修结果。'
  if (status === 9) return '维修未完成。如仍在退货窗口内，可重新发起退货退款申请。'
  if (status === 5) return '本次售后已完成。'
  if (status === 6) return '本次申请已拒绝，可在有效时限内重新申请。'
  return '当前无需额外操作。'
})

async function loadRecord() {
  loading.value = true
  pageError.value = ''
  try {
    record.value = await getConsumerAfterSaleDetail(route.params.afterSaleId)
  } catch (error) {
    record.value = null
    pageError.value = error?.message || '售后详情加载失败'
  } finally {
    loading.value = false
  }
}

function openReturnDialog() {
  returnForm.value = { note: '', trackingNo: '' }
  returnError.value = ''
  returnDialogOpen.value = true
}

async function submitReturn() {
  if (returnSubmitting.value) return
  returnError.value = ''
  if (!returnForm.value.note.trim()) {
    returnError.value = '请填写退回说明'
    return
  }
  returnSubmitting.value = true
  try {
    await markConsumerAfterSaleReturned({
      afterSaleId: record.value.afterSaleId,
      returnNote: returnForm.value.note.trim(),
      trackingNo: returnForm.value.trackingNo.trim() || null,
    })
    returnDialogOpen.value = false
    await loadRecord()
    showToast('退回信息已提交，等待商家确认收货')
  } catch (error) {
    returnError.value = error?.message || '退回信息提交失败'
    if (Number(error?.status) === 409) await loadRecord()
  } finally {
    returnSubmitting.value = false
  }
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadRecord)
</script>

<template>
  <AccountShell
    active="after-sales"
    title="售后详情"
    description="查看售后申请、处理进度、维修或退货结果、退款金额及每次状态变化。"
  >
    <div v-if="loading" class="detail-loading" aria-live="polite">
      <span></span>
      <p>正在读取售后详情…</p>
    </div>

    <template v-else-if="record">
      <div class="after-sale-detail-top">
        <RouterLink class="text-button" to="/account/after-sales">
          <ArrowLeft :size="15" :stroke-width="1.5" />
          返回售后服务
        </RouterLink>
        <button
          v-if="canMarkReturned"
          class="storefront-button"
          type="button"
          @click="openReturnDialog"
        >
          <Truck :size="16" :stroke-width="1.5" />
          填写退回信息
        </button>
      </div>

      <section class="after-sale-summary">
        <div>
          <p class="storefront-eyebrow">{{ typeLabel }} / {{ record.businessNo }}</p>
          <h2>{{ statusLabel }}</h2>
          <p>{{ formatDateTime(record.createdAt) }} · 关联订单 {{ record.orderNo }}</p>
        </div>
        <span class="status-badge" :class="statusClass">
          {{ statusLabel }}
        </span>
      </section>

      <div class="after-sale-detail-grid">
        <div class="after-sale-detail-main">
          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>售后商品</h3>
              <span>{{ typeLabel }}</span>
            </div>
            <div class="after-sale-product">
              <div class="after-sale-product-image">
                <img
                  v-if="record.productImageUrl"
                  v-image-state
                  :src="resolveMediaUrl(record.productImageUrl)"
                  :alt="record.productName"
                  loading="lazy"
                  @error="hideBrokenImage"
                />
                <ShoppingBag v-else :size="26" :stroke-width="1.3" />
              </div>
              <div>
                <p>订单 {{ record.orderNo }}</p>
                <h2>{{ record.productName }}</h2>
                <span>
                  申请数量 {{ record.quantity }} ·
                  {{ getAfterSaleReasonLabel(record.reasonCode) }}
                </span>
              </div>
              <strong>
                {{
                  Number(record.afterSaleType) === 2 ? '免费维修' : formatPrice(record.refundAmount)
                }}
              </strong>
            </div>
          </section>

          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>问题说明</h3>
            </div>
            <p class="after-sale-description">{{ record.issueDesc }}</p>
            <div v-if="record.imageUrls?.length" class="after-sale-images">
              <a
                v-for="image in record.imageUrls"
                :key="image"
                :href="resolveMediaUrl(image)"


              >
                <img
                  v-image-state
                  :src="resolveMediaUrl(image)"
                  :alt="`${record.productName} 售后凭证`"
                  loading="lazy"
                  @error="hideBrokenImage"
                />
              </a>
            </div>
          </section>

          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>处理信息</h3>
            </div>
            <div class="after-sale-info-grid">
              <div>
                <span>处理说明</span>
                <strong>{{ record.reviewReason || '尚未审核' }}</strong>
              </div>
              <div v-if="record.returnNote">
                <span>退回说明</span>
                <strong>{{ record.returnNote }}</strong>
              </div>
              <div v-if="record.trackingNo">
                <span>运单号</span>
                <strong>{{ record.trackingNo }}</strong>
              </div>
              <div v-if="record.returnedAt">
                <span>退回时间</span>
                <strong>{{ formatDateTime(record.returnedAt) }}</strong>
              </div>
              <div v-if="record.receivedAt">
                <span>商家确认收货</span>
                <strong>{{ formatDateTime(record.receivedAt) }}</strong>
              </div>
              <div v-if="record.resellable != null">
                <span>退回商品状态</span>
                <strong>{{ record.resellable ? '可再次销售' : '不可再次销售' }}</strong>
              </div>
              <div v-if="record.repairStartedAt">
                <span>开始维修</span>
                <strong>{{ formatDateTime(record.repairStartedAt) }}</strong>
              </div>
              <div v-if="record.repairFinishedAt">
                <span>维修完成</span>
                <strong>{{ formatDateTime(record.repairFinishedAt) }}</strong>
              </div>
              <div v-if="record.repairResult">
                <span>维修结果</span>
                <strong>{{ record.repairResult }}</strong>
              </div>
            </div>
          </section>

          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>处理时间线</h3>
              <Clock :size="18" :stroke-width="1.4" />
            </div>
            <div v-if="record.timeline?.length" class="timeline">
              <div v-for="item in record.timeline" :key="item.logId" class="timeline-item is-done">
                <span class="timeline-dot"></span>
                <div class="timeline-copy">
                  <strong>{{ item.changeReason || getAfterSaleStatusLabel(item.toStatus) }}</strong>
                  <span>
                    {{ getAfterSaleStatusLabel(item.toStatus) }} ·
                    {{ formatDateTime(item.createdAt) }}
                  </span>
                </div>
              </div>
            </div>
            <p v-else class="empty-copy">暂无处理记录</p>
          </section>
        </div>

        <aside class="after-sale-detail-side">
          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>金额</h3>
            </div>
            <div class="summary-lines">
              <div class="summary-line">
                <span>售后类型</span>
                <strong>{{ typeLabel }}</strong>
              </div>
              <div class="summary-line">
                <span>申请数量</span>
                <strong>{{ record.quantity }}</strong>
              </div>
              <div class="summary-line summary-line--total">
                <span>{{ Number(record.afterSaleType) === 2 ? '维修费用' : '退款金额' }}</span>
                <strong>
                  {{
                    Number(record.afterSaleType) === 2 ? '免费' : formatPrice(record.refundAmount)
                  }}
                </strong>
              </div>
            </div>
          </section>

          <section class="after-sale-panel">
            <div class="after-sale-panel-heading">
              <h3>下一步</h3>
            </div>
            <p>{{ nextStep }}</p>
          </section>
        </aside>
      </div>
    </template>

    <div v-else class="empty-state">
      <RotateCcw :size="36" :stroke-width="1.3" />
      <h2>没有找到这条售后记录</h2>
      <p>{{ pageError || '记录可能不存在，或不属于当前账户。' }}</p>
      <RouterLink class="storefront-button" to="/account/after-sales"> 返回售后服务 </RouterLink>
      <button class="text-button detail-retry" type="button" @click="loadRecord">
        <RefreshCw :size="14" :stroke-width="1.5" />
        重新加载
      </button>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="returnDialogOpen"
          class="modal-backdrop"
          @click.self="returnDialogOpen = false"
        ></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="returnDialogOpen"
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="return-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="return-title">确认已退回</h2>
              <p>请填写退回说明。运单号为可选项，不接入真实物流查询。</p>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="returnDialogOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>
          <div class="form-stack">
            <div class="form-field" :class="{ 'has-error': returnError }">
              <label for="return-note">退回说明</label>
              <textarea
                id="return-note"
                v-model="returnForm.note"
                maxlength="500"
                placeholder="请说明包装、商品状态和退回方式"
              ></textarea>
              <span v-if="returnError" class="field-error">{{ returnError }}</span>
            </div>
            <div class="form-field">
              <label for="return-tracking">运单号（可选）</label>
              <input
                id="return-tracking"
                v-model="returnForm.trackingNo"
                type="text"
                maxlength="64"
              />
            </div>
          </div>
          <div class="dialog-actions">
            <button
              class="storefront-button storefront-button--ghost"
              type="button"
              @click="returnDialogOpen = false"
            >
              取消
            </button>
            <button
              class="storefront-button"
              type="button"
              :disabled="returnSubmitting"
              @click="submitReturn"
            >
              {{ returnSubmitting ? '正在提交…' : '提交退回信息' }}
            </button>
          </div>
        </section>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<style scoped>
.detail-loading {
  display: grid;
  min-height: 420px;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.detail-loading span {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: detail-spin 800ms linear infinite;
}

.after-sale-detail-top {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--store-line);
}

.after-sale-summary {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  justify-content: space-between;
  padding-block: 40px;
}

.after-sale-summary h2 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 44px;
  font-weight: 500;
}

.after-sale-summary p:last-child {
  margin: 10px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.after-sale-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 24px;
  align-items: start;
}

.after-sale-detail-main,
.after-sale-detail-side {
  display: grid;
  gap: 20px;
}

.after-sale-panel {
  padding: 24px;
  background: rgb(251 248 244 / 72%);
}

.after-sale-panel-heading {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--store-line);
}

.after-sale-panel-heading h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 500;
}

.after-sale-panel-heading span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.after-sale-product {
  display: grid;
  grid-template-columns: 128px minmax(0, 1fr) auto;
  gap: 20px;
  align-items: center;
  padding-top: 18px;
}

.after-sale-product-image {
  display: grid;
  width: 128px;
  aspect-ratio: 4 / 3;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.after-sale-product p {
  overflow: hidden;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sale-product h2 {
  overflow: hidden;
  margin: 8px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 24px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sale-product span {
  display: block;
  margin-top: 8px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.after-sale-product > strong {
  font-size: 14px;
}

.after-sale-description {
  margin: 20px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
}

.after-sale-images {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.after-sale-images a {
  width: 84px;
  height: 84px;
  overflow: hidden;
  background: #e7dfd6;
}

.after-sale-images img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.after-sale-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin-top: 18px;
  overflow: hidden;
  background: var(--store-line);
}

.after-sale-info-grid > div {
  min-width: 0;
  padding: 14px;
  background: var(--store-sand);
}

.after-sale-info-grid span,
.after-sale-info-grid strong {
  display: block;
}

.after-sale-info-grid span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.after-sale-info-grid strong {
  margin-top: 5px;
  overflow-wrap: anywhere;
  font-size: 11px;
  line-height: 1.7;
}

.after-sale-detail-side .summary-lines {
  margin-top: 20px;
}

.after-sale-detail-side .after-sale-panel:last-child p {
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.75;
}

.empty-copy {
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.detail-retry {
  margin-top: 14px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 180ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dialog-enter-active,
.dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%);
}

@keyframes detail-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1080px) {
  .after-sale-detail-grid {
    grid-template-columns: 1fr;
  }

  .after-sale-detail-side {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .after-sale-detail-top,
  .after-sale-summary {
    align-items: flex-start;
    flex-direction: column;
  }

  .after-sale-detail-side {
    grid-template-columns: 1fr;
  }

  .after-sale-product,
  .after-sale-info-grid {
    grid-template-columns: 1fr;
  }

  .after-sale-product-image {
    width: 100%;
    aspect-ratio: 16 / 9;
  }

  .dialog-enter-from,
  .dialog-leave-to {
    transform: translateY(24px);
  }
}
</style>
