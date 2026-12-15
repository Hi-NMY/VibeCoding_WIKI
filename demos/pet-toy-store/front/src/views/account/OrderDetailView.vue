<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Star,
  Store,
  Truck,
  X,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { addCartItem } from '@/api/trade/cart'
import {
  applyAfterSale,
  createReview,
  uploadReviewImage,
} from '@/api/trade/aftersales'
import {
  cancelOrder,
  confirmReceipt as confirmOrderReceipt,
  getOrderFulfillment,
  payOrder,
} from '@/api/trade/orders'
import { showToast } from '@/composables/useToast'
import { formatDateTime, formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const route = useRoute()
const order = ref(null)
const loading = ref(true)
const loadError = ref('')
const paying = ref(false)
const cancelling = ref(false)
const cancelOpen = ref(false)
const receiptOpen = ref(false)
const confirmingReceipt = ref(false)
const reordering = ref(false)
const delivery = ref(null)
const logistics = ref([])
const pickup = ref(null)
const statusRecords = ref([])
const afterSaleOpen = ref(false)
const afterSaleSubmitting = ref(false)
const reviewOpen = ref(false)
const reviewSubmitting = ref(false)
const reviewTarget = ref(null)
const reviewFiles = ref([])
const afterSaleForm = reactive({
  itemId: null,
  type: 'cancel',
  reasonCode: 'NO_LONGER_NEEDED',
  reasonText: '',
})
const reviewForm = reactive({
  rating: 5,
  content: '',
})
const afterSaleReasons = [
  { value: 'NO_LONGER_NEEDED', label: '不需要了' },
  { value: 'SIZE_MISMATCH', label: '尺寸不合适' },
  { value: 'QUALITY_ISSUE', label: '商品质量问题' },
  { value: 'OTHER', label: '其他原因' },
]

const statusMeta = {
  1: { key: 'pending-payment', label: '等待支付', description: '订单已创建，请在 15 分钟内完成支付。', icon: Clock3 },
  2: { key: 'pending-shipment', label: '等待商家发货', description: '支付成功，商家正在准备商品。', icon: Package },
  3: { key: 'pending-receipt', label: '正在配送', description: '商品已发出，请留意物流进度。', icon: Truck },
  4: { key: 'pickup-preparing', label: '正在备货', description: '门店正在准备你的自提商品。', icon: Store },
  5: { key: 'pickup-ready', label: '等待到店自提', description: '商品已备好，请按门店信息到店领取。', icon: Store },
  6: { key: 'completed', label: '订单已完成', description: '这笔订单已经完成。', icon: CheckCircle2 },
  7: { key: 'cancelled', label: '订单已取消', description: '订单已取消，不再继续处理。', icon: RotateCcw },
  8: { key: 'after-sale-hold', label: '售后处理中', description: '订单当前暂停履约，等待处理结果。', icon: RefreshCw },
}

const status = computed(() =>
  statusMeta[order.value?.status] || {
    key: 'unknown',
    label: '状态更新中',
    description: '正在读取订单状态。',
    icon: Package,
  },
)
const isPickup = computed(() => order.value?.fulfillmentType === 2)
const canPay = computed(
  () => order.value?.status === 1 && order.value?.paymentStatus === 1,
)
const canCancel = computed(() => order.value?.status === 1)
const canConfirmReceipt = computed(
  () => order.value?.status === 3 && order.value?.fulfillmentType === 1,
)
const canReorder = computed(() => order.value?.status === 6)
const canApplyWholeCancellation = computed(
  () =>
    [2, 4].includes(order.value?.status)
    && order.value?.paymentStatus === 2
    && order.value?.afterSaleStatus === 1,
)
const canReviewAny = computed(
  () => order.value?.items?.some((item) => canReviewItem(item)) || false,
)
const itemCount = computed(
  () => order.value?.items?.reduce((total, item) => total + item.quantity, 0) || 0,
)
const records = computed(() => {
  if (!order.value) return []
  if (statusRecords.value.length) {
    return statusRecords.value.map((record) => ({
      time: record.createdAt,
      text: record.reasonText || '订单状态更新',
    }))
  }
  return [
    { time: order.value.createdAt, text: '提交订单' },
    order.value.paidAt ? { time: order.value.paidAt, text: '支付成功' } : null,
    order.value.completedAt ? { time: order.value.completedAt, text: '订单完成' } : null,
    order.value.cancelledAt ? { time: order.value.cancelledAt, text: '订单取消' } : null,
  ]
    .filter(Boolean)
    .sort((left, right) => String(right.time).localeCompare(String(left.time)))
})

function itemImage(item) {
  return resolveProductImage(item.productName, item.imageUrl)
}

function logisticsStatusLabel(status) {
  return {
    1: '待揽收',
    2: '运输中',
    3: '派送中',
    4: '已签收',
  }[status] || '物流更新'
}

onMounted(loadOrder)

function canApplyReturn(item) {
  if (order.value?.status !== 6 || item.afterSaleStatus !== 1) return false
  if (!order.value.completedAt) return false
  const deadline = new Date(order.value.completedAt.replace(" ", "T"))
  deadline.setDate(deadline.getDate() + 7)
  return Date.now() <= deadline.getTime()
}

function canReviewItem(item) {
  return (
    order.value?.status === 6
    && item.afterSaleStatus === 1
    && item.reviewStatus === 1
  )
}

async function loadOrder() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await getOrderFulfillment(route.params.orderId)
    order.value = result.order
    delivery.value = result.delivery
    logistics.value = result.logistics || []
    pickup.value = result.pickup
    statusRecords.value = result.statusRecords || []
  } catch (error) {
    loadError.value = error?.message || '订单详情加载失败'
    order.value = null
  } finally {
    loading.value = false
  }
}

async function handlePay() {
  if (paying.value || !canPay.value) return
  paying.value = true
  try {
    await payOrder(order.value.id)
    showToast('支付成功，订单已进入处理流程', 'success')
    await loadOrder()
  } catch (error) {
    showToast(error?.message || '支付失败，请稍后重试')
  } finally {
    paying.value = false
  }
}

async function handleCancel() {
  if (cancelling.value || !canCancel.value) return
  cancelling.value = true
  try {
    await cancelOrder(order.value.id)
    cancelOpen.value = false
    showToast('订单已取消，相关积分已退回', 'success')
    await loadOrder()
  } catch (error) {
    showToast(error?.message || '订单取消失败')
  } finally {
    cancelling.value = false
  }
}

async function handleConfirmReceipt() {
  if (confirmingReceipt.value || !canConfirmReceipt.value) return
  confirmingReceipt.value = true
  try {
    await confirmOrderReceipt(order.value.id)
    receiptOpen.value = false
    showToast('已确认收货，订单完成', 'success')
    await loadOrder()
  } catch (error) {
    showToast(error?.message || '确认收货失败')
  } finally {
    confirmingReceipt.value = false
  }
}

async function reorder() {
  if (reordering.value || !order.value?.items?.length) return
  reordering.value = true
  let added = 0
  let skipped = 0
  try {
    for (const item of order.value.items) {
      try {
        await addCartItem({ skuId: item.skuId, quantity: item.quantity })
        added += 1
      } catch {
        skipped += 1
      }
    }
    window.dispatchEvent(new CustomEvent("pet-toy-store:cart-updated"))
    if (added) {
      showToast(`已加入 ${added} 种商品${skipped ? `，跳过 ${skipped} 种` : ''}`, 'success')
    } else {
      showToast('商品当前不可售，未加入玩具袋')
    }
  } finally {
    reordering.value = false
  }
}

async function reorderItem(item) {
  try {
    await addCartItem({ skuId: item.skuId, quantity: item.quantity })
    window.dispatchEvent(new CustomEvent("pet-toy-store:cart-updated"))
    showToast(`${item.productName} 已加入玩具袋`, 'success')
  } catch {
    showToast("该商品当前不可售")
  }
}

function openAfterSale(item = null) {
  afterSaleForm.itemId = item?.id || null
  afterSaleForm.type = item ? 'return' : 'cancel'
  afterSaleForm.reasonCode = item ? "QUALITY_ISSUE" : "NO_LONGER_NEEDED"
  afterSaleForm.reasonText = ''
  afterSaleOpen.value = true
}

async function submitAfterSale() {
  if (afterSaleSubmitting.value) return
  afterSaleSubmitting.value = true
  try {
    await applyAfterSale({
      orderId: order.value.id,
      orderItemId: afterSaleForm.type === 'return' ? afterSaleForm.itemId : null,
      reasonCode: afterSaleForm.reasonCode,
      reasonText: afterSaleForm.reasonText.trim(),
    })
    afterSaleOpen.value = false
    showToast('售后申请已提交，等待商家审核', 'success')
    await loadOrder()
  } catch (error) {
    showToast(error?.message || '售后申请提交失败')
  } finally {
    afterSaleSubmitting.value = false
  }
}

function openReview(item) {
  reviewTarget.value = item
  reviewForm.rating = 5
  reviewForm.content = ''
  reviewFiles.value = []
  reviewOpen.value = true
}

function selectReviewFiles(event) {
  const files = [...event.target.files]
  if (files.length > 3) {
    showToast('最多选择 3 张评价图片')
    event.target.value = ''
    reviewFiles.value = []
    return
  }
  reviewFiles.value = files
}

async function submitReview() {
  if (reviewSubmitting.value) return
  if (!reviewForm.content.trim()) {
    showToast('写几句使用感受再提交')
    return
  }
  reviewSubmitting.value = true
  try {
    const imageUrls = []
    for (const file of reviewFiles.value) {
      const uploaded = await uploadReviewImage(file)
      imageUrls.push(uploaded.url)
    }
    await createReview(order.value.id, {
      orderItemId: reviewTarget.value.id,
      rating: reviewForm.rating,
      content: reviewForm.content.trim(),
      imageUrls,
    })
    reviewOpen.value = false
    showToast('评价已提交，感谢你的分享', 'success')
    await loadOrder()
  } catch (error) {
    showToast(error?.message || '评价提交失败')
  } finally {
    reviewSubmitting.value = false
  }
}
</script>

<template>
  <AccountShell
    active="orders"
    eyebrow="ORDER DETAIL"
    title="订单详情。"
    :description="order ? `订单号 ${order.orderNo}` : '查看订单状态和交易明细'"
  >
    <section v-if="loading" class="detail-state">
      <RefreshCw :size="28" class="spinning" aria-hidden="true" />
      <p>正在读取订单…</p>
    </section>

    <section v-else-if="loadError || !order" class="detail-state">
      <h2>没有找到这笔订单。</h2>
      <p>{{ loadError }}</p>
      <RouterLink to="/account/orders">返回订单列表</RouterLink>
    </section>

    <template v-else>
      <section class="order-status" :class="`status-${status.key}`">
        <div class="status-symbol">
          <component :is="status.icon" :size="30" stroke-width="1.5" aria-hidden="true" />
        </div>
        <div>
          <p>ORDER STATUS</p>
          <h2>{{ status.label }}</h2>
          <span>{{ status.description }}</span>
        </div>
        <div class="status-meta">
          <span>下单时间</span>
          <strong>{{ formatDateTime(order.createdAt) }}</strong>
          <span>{{ isPickup ? '固定门店自提' : '快递配送' }}</span>
        </div>
      </section>

      <div class="order-detail-grid">
        <div class="detail-stack">
          <section class="detail-panel">
            <header class="panel-head">
              <div>
                <p>ORDER ITEMS</p>
                <h2>商品清单</h2>
              </div>
              <small>{{ order.items.length }} 种 · {{ itemCount }} 件</small>
            </header>
            <div class="detail-items">
              <article v-for="item in order.items" :key="item.id">
                <RouterLink :to="`/products/${item.productId}`">
                  <img :src="itemImage(item)" :alt="item.productName" loading="lazy" />
                </RouterLink>
                <div class="detail-item-copy">
                  <h3>{{ item.productName }}</h3>
                  <p>{{ item.specText }} · × {{ item.quantity }}</p>
                  <small v-if="item.linePointsUsed">
                    使用 {{ item.linePointsUsed }} 积分
                  </small>
                  <div class="item-actions">
                    <button
                      v-if="canReorder"
                      type="button"
                      @click="reorderItem(item)"
                    >
                      再次购买
                    </button>
                    <button
                      v-if="canReviewItem(item)"
                      type="button"
                      @click="openReview(item)"
                    >
                      评价商品
                    </button>
                    <button
                      v-if="canApplyReturn(item)"
                      type="button"
                      @click="openAfterSale(item)"
                    >
                      申请退货
                    </button>
                  </div>
                </div>
                <strong>{{ formatMoney(item.lineAmount) }}</strong>
              </article>
            </div>
            <dl class="amount-list">
              <div><dt>商品金额</dt><dd>{{ formatMoney(order.itemAmount) }}</dd></div>
              <div>
                <dt>积分抵扣</dt>
                <dd>-{{ formatMoney(order.pointsDiscountAmount) }}</dd>
              </div>
              <div><dt>配送费用</dt><dd>¥0</dd></div>
              <div class="paid">
                <dt>实际支付</dt>
                <dd>{{ formatMoney(order.cashPayableAmount) }}</dd>
              </div>
            </dl>
          </section>

          <section v-if="logistics.length" class="detail-panel">
            <header class="panel-head">
              <div>
                <p>LOGISTICS</p>
                <h2>物流时间线</h2>
              </div>
              <small>{{ delivery?.logisticsCompany }} · {{ delivery?.trackingNo }}</small>
            </header>
            <ol class="timeline">
              <li
                v-for="(record, index) in logistics"
                :key="record.id"
                :class="{ latest: index === 0 }"
              >
                <span></span>
                <div>
                  <strong>{{ logisticsStatusLabel(record.logisticsStatus) }}</strong>
                  <p>{{ record.description || '物流状态已更新' }}</p>
                  <time>{{ formatDateTime(record.recordTime) }}</time>
                </div>
              </li>
            </ol>
          </section>

          <section class="detail-panel">
            <header class="panel-head">
              <div>
                <p>ORDER ACTIVITY</p>
                <h2>订单记录</h2>
              </div>
            </header>
            <ol class="activity-list">
              <li v-for="record in records" :key="`${record.time}-${record.text}`">
                <span>{{ record.text }}</span>
                <time>{{ formatDateTime(record.time) }}</time>
              </li>
            </ol>
          </section>
        </div>

        <aside class="detail-side">
          <section class="detail-panel side-panel">
            <header class="panel-head">
              <div>
                <p>{{ isPickup ? 'PICKUP' : 'DELIVERY' }}</p>
                <h2>{{ isPickup ? '自提信息' : '收货信息' }}</h2>
              </div>
            </header>
            <div v-if="isPickup" class="address-block">
              <Store :size="19" aria-hidden="true" />
              <div>
                <strong>{{ order.storeNameSnapshot }}</strong>
                <p>{{ order.storeAddressSnapshot }}</p>
                <small>{{ order.storeHoursSnapshot }} · {{ order.storePhoneSnapshot }}</small>
                <small>{{ order.pickupContactName }} · {{ order.pickupContactPhone }}</small>
              </div>
            </div>
            <div v-else class="address-block">
              <MapPin :size="19" aria-hidden="true" />
              <div>
                <strong>{{ order.recipientName }} · {{ order.recipientPhone }}</strong>
                <p>{{ order.addressSnapshot }}</p>
              </div>
            </div>
            <div v-if="pickup" class="pickup-code">
              <span>自提码</span>
              <strong>{{ pickup.pickupCode }}</strong>
              <small>
                {{ pickup.codeStatus === 1 ? '到店核验后立即失效' : '该自提码已使用' }}
              </small>
            </div>
          </section>

          <section class="detail-panel actions-panel">
            <header class="panel-head">
              <div>
                <p>ACTIONS</p>
                <h2>订单操作</h2>
              </div>
            </header>
            <template v-if="canPay">
              <button class="primary-button" type="button" :disabled="paying" @click="handlePay">
                <CreditCard :size="16" aria-hidden="true" />
                {{ paying ? '正在支付…' : '立即支付' }}
              </button>
              <button class="soft-button" type="button" @click="cancelOpen = true">
                取消订单
              </button>
            </template>
            <button
              v-if="canConfirmReceipt"
              class="primary-button"
              type="button"
              @click="receiptOpen = true"
            >
              <CheckCircle2 :size="16" aria-hidden="true" />
              确认收货
            </button>
            <button
              v-if="canApplyWholeCancellation"
              class="soft-button"
              type="button"
              @click="openAfterSale()"
            >
              申请取消退款
            </button>
            <button
              v-if="canReviewAny"
              class="soft-button"
              type="button"
              @click="openReview(order.items.find((item) => canReviewItem(item)))"
            >
              评价商品
            </button>
            <button
              v-if="canReorder"
              class="soft-button"
              type="button"
              :disabled="reordering"
              @click="reorder"
            >
              {{ reordering ? '正在加入玩具袋…' : '整单再来一单' }}
            </button>
            <RouterLink
              v-if="order.afterSaleStatus === 2"
              class="soft-button"
              to="/account/aftersales"
            >
              查看售后进度
            </RouterLink>
            <p
              v-if="
                !canPay
                && !canConfirmReceipt
                && !canApplyWholeCancellation
                && !canReviewAny
                && !canReorder
                && order.afterSaleStatus !== 2
              "
              class="action-hint"
            >
              {{ order.status === 7 ? '订单已关闭。' : '订单当前无需额外操作。' }}
            </p>
          </section>
        </aside>
      </div>
    </template>
  </AccountShell>

  <Transition name="modal">
    <div v-if="cancelOpen" class="modal-layer">
      <button class="modal-backdrop" type="button" aria-label="关闭" @click="cancelOpen = false"></button>
      <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
        <button class="close-button" type="button" aria-label="关闭" @click="cancelOpen = false">
          <X :size="18" aria-hidden="true" />
        </button>
        <span class="dialog-icon"><RotateCcw :size="23" aria-hidden="true" /></span>
        <p class="dialog-eyebrow">CANCEL ORDER</p>
        <h2 id="cancel-title">取消这笔订单？</h2>
        <p>取消后，本单使用的积分会自动退回。</p>
        <div class="dialog-actions">
          <button type="button" @click="cancelOpen = false">保留订单</button>
          <button class="danger-button" type="button" :disabled="cancelling" @click="handleCancel">
            {{ cancelling ? '正在取消…' : '确认取消' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="receiptOpen" class="modal-layer">
      <button
        class="modal-backdrop"
        type="button"
        aria-label="关闭"
        @click="receiptOpen = false"
      ></button>
      <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
        <button class="close-button" type="button" aria-label="关闭" @click="receiptOpen = false">
          <X :size="18" aria-hidden="true" />
        </button>
        <span class="dialog-icon"><CheckCircle2 :size="23" aria-hidden="true" /></span>
        <p class="dialog-eyebrow">CONFIRM RECEIPT</p>
        <h2 id="receipt-title">确认已经收到商品？</h2>
        <p>确认后订单将完成，消费积分会按当前会员倍率发放。</p>
        <div class="dialog-actions">
          <button type="button" @click="receiptOpen = false">再等等</button>
          <button
            class="primary-button"
            type="button"
            :disabled="confirmingReceipt"
            @click="handleConfirmReceipt"
          >
            {{ confirmingReceipt ? '确认中…' : '确认收货' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="afterSaleOpen" class="modal-layer">
      <button
        class="modal-backdrop"
        type="button"
        aria-label="关闭"
        @click="afterSaleOpen = false"
      ></button>
      <section class="confirm-dialog after-sale-dialog" role="dialog" aria-modal="true">
        <button class="close-button" type="button" aria-label="关闭" @click="afterSaleOpen = false">
          <X :size="18" aria-hidden="true" />
        </button>
        <span class="dialog-icon"><RotateCcw :size="23" aria-hidden="true" /></span>
        <p class="dialog-eyebrow">AFTER SALES</p>
        <h2>{{ afterSaleForm.type === 'cancel' ? '申请整单取消退款' : '申请退货退款' }}</h2>
        <p>
          {{
            afterSaleForm.type === 'cancel'
              ? '提交后订单暂停履约，商家审核通过并退款后订单取消。'
              : '退货需按整件商品申请，退款成功前请保留商品与包装。'
          }}
        </p>
        <span class="field-label">申请原因</span>
        <div class="reason-options">
          <button
            v-for="reason in afterSaleReasons"
            :key="reason.value"
            type="button"
            :class="{ active: afterSaleForm.reasonCode === reason.value }"
            @click="afterSaleForm.reasonCode = reason.value"
          >
            {{ reason.label }}
          </button>
        </div>
        <label class="field-label" for="after-sale-note">补充说明</label>
        <textarea
          id="after-sale-note"
          v-model="afterSaleForm.reasonText"
          rows="4"
          maxlength="500"
          placeholder="可以补充更多情况"
        ></textarea>
        <div class="dialog-actions">
          <button type="button" @click="afterSaleOpen = false">暂不申请</button>
          <button
            class="primary-button"
            type="button"
            :disabled="afterSaleSubmitting"
            @click="submitAfterSale"
          >
            {{ afterSaleSubmitting ? '提交中…' : '提交申请' }}
          </button>
        </div>
      </section>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="reviewOpen" class="modal-layer">
      <button
        class="modal-backdrop"
        type="button"
        aria-label="关闭"
        @click="reviewOpen = false"
      ></button>
      <section class="confirm-dialog review-dialog" role="dialog" aria-modal="true">
        <button class="close-button" type="button" aria-label="关闭" @click="reviewOpen = false">
          <X :size="18" aria-hidden="true" />
        </button>
        <span class="dialog-icon"><Star :size="23" aria-hidden="true" /></span>
        <p class="dialog-eyebrow">WRITE A REVIEW</p>
        <h2>说说它玩起来怎么样。</h2>
        <div class="rating-picker">
          <button
            v-for="star in 5"
            :key="star"
            type="button"
            :aria-label="`${star} 星`"
            @click="reviewForm.rating = star"
          >
            <Star :size="25" :fill="star <= reviewForm.rating ? 'currentColor' : 'none'" />
          </button>
        </div>
        <textarea
          v-model="reviewForm.content"
          rows="5"
          maxlength="1000"
          placeholder="聊聊尺寸、材质和宠物的真实反应"
        ></textarea>
        <label class="upload-field">
          <span>添加图片</span>
          <input type="file" accept="image/*" multiple @change="selectReviewFiles" />
          <small>最多 3 张，已选 {{ reviewFiles.length }} 张</small>
        </label>
        <button
          class="primary-button full-button"
          type="button"
          :disabled="reviewSubmitting"
          @click="submitReview"
        >
          {{ reviewSubmitting ? '提交中…' : '提交评价' }}
        </button>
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
  padding: 48px 24px;
  text-align: center;
}

.detail-state h2,
.detail-state p {
  margin: 0;
}

.detail-state p {
  color: var(--muted-ink);
  font-size: 12px;
}

.detail-state a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 900;
  margin-top: 8px;
  padding: 12px 16px;
  text-decoration: none;
}

.spinning {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.order-status {
  align-items: center;
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 18px;
  grid-template-columns: auto 1fr auto;
  padding: 26px 28px;
}

.order-status.status-cancelled,
.order-status.status-after-sale-hold {
  background: #6f3f35;
}

.status-symbol {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  color: var(--ink);
  display: flex;
  height: 66px;
  justify-content: center;
  width: 66px;
}

.order-status p,
.panel-head p {
  color: var(--sun);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0 0 6px;
}

.order-status h2 {
  font-size: 28px;
  margin: 0;
}

.order-status > div:nth-child(2) > span {
  color: rgba(255, 255, 255, 0.68);
  display: block;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 6px;
}

.status-meta {
  text-align: right;
}

.status-meta span {
  color: rgba(255, 255, 255, 0.55);
  display: block;
  font-size: 11px;
}

.status-meta strong {
  display: block;
  font-size: 12px;
  margin: 4px 0 7px;
}

.order-detail-grid {
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) 310px;
  margin-top: 16px;
}

.detail-stack,
.detail-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.detail-panel {
  background: #fffdf8;
  border-radius: 16px;
  padding: 22px;
}

.panel-head {
  align-items: end;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding-bottom: 14px;
}

.panel-head p {
  color: var(--coral-ink);
  margin-bottom: 5px;
}

.panel-head h2 {
  font-size: 21px;
  margin: 0;
}

.panel-head small {
  color: var(--muted-ink);
  font-size: 11px;
}

.detail-items {
  display: flex;
  flex-direction: column;
}

.detail-items article {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 14px;
  grid-template-columns: 76px 1fr auto;
  padding: 15px 0;
}

.detail-items article:last-child {
  border-bottom: 0;
}

.detail-items img {
  aspect-ratio: 1;
  border-radius: 9px;
  object-fit: cover;
  width: 76px;
}

.detail-item-copy > span {
  color: var(--coral-ink);
  font-size: 10px;
  font-weight: 900;
}

.detail-item-copy h3 {
  font-size: 18px;
  margin: 4px 0 0;
}

.detail-item-copy p,
.detail-item-copy small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin: 4px 0 0;
}

.item-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 11px;
  margin-top: 7px;
}

.item-actions button {
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 900;
  padding: 0 0 2px;
}

.detail-items article > strong {
  color: var(--coral-ink);
  font-size: 18px;
}

.amount-list {
  margin: 12px 0 0 auto;
  max-width: 300px;
  padding: 8px 0 0;
}

.amount-list div {
  display: flex;
  font-size: 12px;
  justify-content: space-between;
  padding: 6px 0;
}

.amount-list dt {
  color: var(--muted-ink);
}

.amount-list dd {
  margin: 0;
}

.amount-list .paid {
  border-top: 1px solid var(--line);
  margin-top: 5px;
  padding-top: 12px;
}

.amount-list .paid dd {
  color: var(--coral-ink);
  font-size: 18px;
  font-weight: 900;
}

.activity-list {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
}

.activity-list li {
  display: flex;
  font-size: 11px;
  justify-content: space-between;
  padding: 8px 0;
}

.activity-list time {
  color: #53616b;
}

.timeline {
  list-style: none;
  margin: 18px 0 0;
  padding: 0 0 0 5px;
}

.timeline li {
  display: grid;
  gap: 14px;
  grid-template-columns: 15px 1fr;
  padding-bottom: 20px;
  position: relative;
}

.timeline li:last-child {
  padding-bottom: 0;
}

.timeline li:not(:last-child)::before {
  background: var(--line);
  content: "";
  height: calc(100% - 10px);
  left: 7px;
  position: absolute;
  top: 9px;
  width: 1px;
}

.timeline li > span {
  background: #bdc4c7;
  border: 3px solid #fffdf8;
  border-radius: 50%;
  height: 15px;
  position: relative;
  width: 15px;
  z-index: 1;
}

.timeline li.latest > span {
  background: var(--mint);
}

.timeline strong {
  display: block;
  font-size: 13px;
}

.timeline p {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.6;
  margin: 5px 0;
}

.timeline time {
  color: #53616b;
  font-size: 11px;
}

.address-block {
  align-items: flex-start;
  display: flex;
  gap: 11px;
  padding-top: 16px;
}

.address-block svg {
  color: var(--coral-ink);
  flex-shrink: 0;
  margin-top: 2px;
}

.address-block strong {
  display: block;
  font-size: 13px;
}

.address-block p,
.address-block small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  line-height: 1.65;
  margin: 5px 0 0;
}

.pickup-code {
  background: var(--canvas);
  border-radius: 12px;
  margin-top: 18px;
  padding: 17px;
  text-align: center;
}

.pickup-code span {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
}

.pickup-code strong {
  color: var(--coral-ink);
  display: block;
  font-family: Georgia, serif;
  font-size: 36px;
  letter-spacing: 6px;
  margin: 7px 0;
}

.pickup-code small {
  color: var(--muted-ink);
  font-size: 11px;
}

.actions-panel {
  display: flex;
  flex-direction: column;
}

.primary-button,
.soft-button {
  align-items: center;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  gap: 6px;
  justify-content: center;
  margin-top: 10px;
  min-height: 43px;
  padding: 0 15px;
}

.primary-button {
  background: var(--ink);
  color: #fff;
}

.soft-button {
  background: var(--canvas);
  color: var(--ink);
}

.primary-button:disabled,
.soft-button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.action-hint {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.7;
  margin: 16px 0 0;
}

.modal-layer {
  align-items: center;
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 20px;
  position: fixed;
  z-index: 130;
}

.modal-backdrop {
  background: rgba(24, 37, 46, 0.48);
  border: 0;
  inset: 0;
  position: absolute;
  width: 100%;
}

.confirm-dialog {
  background: #fffdf8;
  border-radius: 18px;
  max-width: 460px;
  padding: 32px;
  position: relative;
  width: 100%;
}

.close-button {
  align-items: center;
  background: var(--canvas);
  border: 0;
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 38px;
  justify-content: center;
  position: absolute;
  right: 18px;
  top: 18px;
  width: 38px;
}

.dialog-icon {
  align-items: center;
  background: #f8ded6;
  border-radius: 50%;
  color: var(--coral-ink);
  display: flex;
  height: 52px;
  justify-content: center;
  width: 52px;
}

.dialog-eyebrow {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 18px 0 8px;
}

.confirm-dialog h2 {
  font-size: 27px;
  letter-spacing: -0.8px;
  margin: 0;
}

.confirm-dialog > p:not(.dialog-eyebrow) {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
  margin: 11px 0 0;
}

.dialog-actions {
  display: grid;
  gap: 9px;
  grid-template-columns: 1fr 1fr;
  margin-top: 24px;
}

.dialog-actions button {
  background: var(--canvas);
  border: 0;
  border-radius: 8px;
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  min-height: 46px;
}

.dialog-actions .danger-button {
  background: var(--coral-ink);
  color: #fff;
}

.after-sale-dialog,
.review-dialog {
  max-width: 520px;
}

.field-label {
  display: block;
  font-size: 12px;
  font-weight: 900;
  margin: 18px 0 8px;
}

.reason-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.reason-options button {
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  padding: 9px 12px;
}

.reason-options button.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.after-sale-dialog textarea,
.review-dialog textarea {
  background: var(--canvas);
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--ink);
  font: inherit;
  font-size: 16px;
  padding: 11px 12px;
  resize: vertical;
  width: 100%;
}

.rating-picker {
  display: flex;
  gap: 5px;
  margin: 20px 0 16px;
}

.rating-picker button {
  background: transparent;
  border: 0;
  color: #735000;
  cursor: pointer;
  padding: 0;
}

.upload-field {
  align-items: center;
  background: var(--canvas);
  border: 1px dashed var(--line);
  border-radius: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding: 11px 12px;
}

.upload-field span {
  font-size: 12px;
  font-weight: 900;
}

.upload-field input {
  color: var(--muted-ink);
  font-size: 11px;
}

.upload-field small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-left: auto;
}

.full-button {
  margin-top: 18px;
  width: 100%;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 190ms ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 1100px) {
  .order-detail-grid {
    grid-template-columns: 1fr;
  }

  .detail-side {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 720px) {
  .order-status {
    align-items: start;
    grid-template-columns: auto 1fr;
  }

  .status-meta {
    grid-column: 2;
    text-align: left;
  }

  .detail-side {
    display: flex;
  }

  .detail-items article {
    grid-template-columns: 62px 1fr auto;
  }

  .detail-items img {
    width: 62px;
  }

  .dialog-actions {
    grid-template-columns: 1fr;
  }
}
</style>
