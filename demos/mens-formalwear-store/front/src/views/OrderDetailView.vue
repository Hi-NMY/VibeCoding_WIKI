<template>
  <div class="portal-page order-detail-page">
    <SiteHeader />
    <main class="portal-container order-detail-main">
      <nav class="order-breadcrumb" aria-label="面包屑">
        <router-link to="/account/orders">我的订单</router-link><span>/</span
        ><span>{{ order.orderNo || '订单详情' }}</span>
      </nav>

      <div v-if="loading" class="order-detail-loading">
        <span></span>
        <p>正在读取订单详情</p>
      </div>

      <div v-else-if="loadError" class="portal-empty order-detail-error">
        <h3>订单暂时无法加载</h3>
        <p>{{ loadError }}</p>
        <router-link class="portal-button portal-button-primary" to="/account/orders">
          返回订单列表
        </router-link>
      </div>

      <template v-else>
        <header class="order-detail-heading">
          <div>
            <p class="portal-kicker">ORDER DETAIL / 订单详情</p>
            <h1 class="portal-title is-compact">{{ order.orderNo }}</h1>
            <p class="portal-lead">
              创建于 {{ order.createdAt }} · {{ paymentStatusLabel(order.paymentStatus) }}
            </p>
          </div>
          <OrderStatusBadge :status="statusMeta.code" :label="statusMeta.label" />
        </header>

        <div class="order-detail-grid">
          <div class="order-detail-content">
            <section class="portal-panel detail-section">
              <div class="portal-section-head">
                <h2>商品信息</h2>
                <span>{{ itemQuantity }} 件商品</span>
              </div>
              <article v-for="item in order.items" :key="item.id" class="detail-product">
                <img :src="item.image" :alt="item.productName" />
                <div>
                  <p>{{ item.colorName }} / {{ item.sizeName }}</p>
                  <h3>{{ item.productName }}</h3>
                  <span>数量 {{ item.quantity }} · 成交单价 {{ formatMoney(item.unitPrice) }}</span>
                </div>
                <strong>{{ formatMoney(item.paidAmount) }}</strong>
              </article>
            </section>

            <section class="portal-panel detail-section">
              <div class="portal-section-head"><h2>收货信息</h2></div>
              <div class="snapshot-address">
                <strong>{{ order.receiverName }} · {{ order.receiverMobile }}</strong>
                <p>{{ order.fullAddress }}</p>
              </div>
            </section>

            <section v-if="order.giftEnabled" class="portal-panel detail-section">
              <div class="portal-section-head"><h2>礼赠信息</h2></div>
              <dl class="gift-summary">
                <div>
                  <dt>包装类型</dt>
                  <dd>{{ order.giftPackType || '未选择' }}</dd>
                </div>
                <div>
                  <dt>祝福卡</dt>
                  <dd>{{ order.giftMessage || '未填写' }}</dd>
                </div>
                <div>
                  <dt>价格展示</dt>
                  <dd>{{ order.hidePrice ? '礼盒内隐藏价格' : '展示商品价格' }}</dd>
                </div>
              </dl>
            </section>

            <section class="portal-panel detail-section">
              <div class="portal-section-head"><h2>支付与物流</h2></div>
              <div class="payment-log">
                <span>支付状态</span>
                <strong>{{ paymentStatusLabel(order.paymentStatus) }}</strong>
                <small v-if="latestPayment">
                  {{ latestPayment.paymentNo }} ·
                  {{ latestPayment.paidAt || latestPayment.failReason || '处理中' }}
                </small>
              </div>

              <div v-if="order.logistics" class="logistics-summary">
                <div>
                  <span>{{ order.logistics.courierName }}</span>
                  <strong>{{ order.logistics.trackingNo }}</strong>
                </div>
                <span class="portal-badge is-info">
                  {{ logisticsStatusLabel(order.logistics.status) }}
                </span>
              </div>

              <div v-if="order.logisticsEvents.length" class="timeline">
                <article v-for="event in [...order.logisticsEvents].reverse()" :key="event.id">
                  <i></i>
                  <div>
                    <strong>{{ logisticsStatusLabel(event.eventStatus) }}</strong>
                    <p>{{ event.description }}</p>
                    <span>{{ event.eventAt }}</span>
                  </div>
                </article>
              </div>
              <div v-else class="logistics-empty">尚未发货，发货后会在这里展示物流节点。</div>
            </section>

            <section v-if="order.payments.length" class="portal-panel detail-section">
              <div class="portal-section-head"><h2>支付记录</h2></div>
              <div class="payment-records">
                <article v-for="payment in order.payments" :key="payment.id">
                  <div>
                    <strong>{{ payment.paymentNo }}</strong>
                    <span>{{ payment.paidAt || payment.failReason || '处理中' }}</span>
                  </div>
                  <span :class="{ failed: payment.paymentResult === 3 }">
                    {{ paymentResultLabel(payment.paymentResult) }}
                  </span>
                  <strong>{{ formatMoney(payment.amount) }}</strong>
                </article>
              </div>
            </section>
          </div>

          <aside class="order-detail-aside">
            <section class="portal-panel amount-panel">
              <p class="portal-kicker">ORDER AMOUNT</p>
              <dl>
                <div>
                  <dt>商品金额</dt>
                  <dd>{{ formatMoney(order.productAmount) }}</dd>
                </div>
                <div>
                  <dt>优惠抵扣</dt>
                  <dd>-{{ formatMoney(order.discountAmount) }}</dd>
                </div>
                <div>
                  <dt>运费</dt>
                  <dd>{{ formatMoney(order.shippingFee) }}</dd>
                </div>
                <div class="total">
                  <dt>应付金额</dt>
                  <dd>{{ formatMoney(order.payableAmount) }}</dd>
                </div>
              </dl>
            </section>
            <section v-if="hasAction" class="portal-panel action-panel">
              <h2>订单操作</h2>
              <router-link
                v-if="order.status === 1"
                class="portal-button portal-button-primary"
                :to="`/payment/${order.id}`"
              >
                继续支付
              </router-link>
              <button
                v-if="order.status === 1"
                class="portal-button portal-button-danger"
                type="button"
                @click="cancelOpen = true"
              >
                取消订单
              </button>
              <button
                v-if="canConfirmReceipt"
                class="portal-button portal-button-primary"
                type="button"
                @click="confirmOpen = true"
              >
                确认收货
              </button>
              <router-link
                v-if="order.status === 4"
                class="portal-button"
                :to="`/orders/${order.id}/after-sales/new`"
              >
                申请售后
              </router-link>
              <router-link
                v-if="order.status === 4"
                class="portal-button"
                :to="`/orders/${order.id}/reviews/new`"
              >
                发表评价
              </router-link>
            </section>
          </aside>
        </div>
      </template>
    </main>
    <AppFooter />

    <Teleport to="body">
      <Transition name="portal-fade">
        <div v-if="cancelOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭取消订单"
            @click="cancelOpen = false"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>CANCEL ORDER</p>
                <h2>确认取消订单？</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭"
                @click="cancelOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <p class="dialog-copy">取消后订单不能继续支付，已冻结的优惠券会恢复为未使用。</p>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="cancelOpen = false">
                暂不取消
              </button>
              <button
                class="portal-button portal-button-danger"
                type="button"
                :disabled="submitting"
                @click="confirmCancel"
              >
                {{ submitting ? '正在取消' : '确认取消' }}
              </button>
            </div>
          </section>
        </div>
      </Transition>

      <Transition name="portal-fade">
        <div v-if="confirmOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭确认收货"
            @click="confirmOpen = false"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>CONFIRM RECEIPT</p>
                <h2>确认已经收到商品？</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭"
                @click="confirmOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <p class="dialog-copy">确认收货后订单会更新为已完成，物流节点会追加已签收记录。</p>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="confirmOpen = false">取消</button>
              <button
                class="portal-button portal-button-primary"
                type="button"
                :disabled="submitting"
                @click="confirmReceipt"
              >
                {{ submitting ? '正在确认' : '确认收货' }}
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { X } from '@lucide/vue'

import OrderStatusBadge from '@/components/account/OrderStatusBadge.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import {
  cancelOrder as cancelCustomerOrder,
  confirmOrderReceipt,
  getOrderDetail,
} from '@/api/commerce/orders'
import { formatMoney } from '@/utils/format'

const route = useRoute()
const { showToast } = useToast()
const order = ref(emptyOrder())
const loading = ref(true)
const submitting = ref(false)
const loadError = ref('')
const cancelOpen = ref(false)
const confirmOpen = ref(false)
const activeOverlay = computed(() =>
  cancelOpen.value ? 'cancel-order' : confirmOpen.value ? 'confirm-receipt' : '',
)

function dismissActiveOverlay() {
  if (cancelOpen.value) {
    cancelOpen.value = false
  } else {
    confirmOpen.value = false
  }
}

usePortalOverlayGroup(activeOverlay, dismissActiveOverlay)

const statusMeta = computed(
  () =>
    ({
      1: { code: 'PENDING_PAYMENT', label: '待支付' },
      2: { code: 'WAITING_SHIP', label: '待发货' },
      3: { code: 'SHIPPED', label: '已发货' },
      4: { code: 'COMPLETED', label: '已完成' },
      5: { code: 'CANCELED', label: '已取消' },
    })[order.value.status] ?? { code: 'UNKNOWN', label: '未知状态' },
)
const itemQuantity = computed(() =>
  order.value.items.reduce((total, item) => total + item.quantity, 0),
)
const latestPayment = computed(() => order.value.payments.at(-1) ?? null)
const canConfirmReceipt = computed(
  () => order.value.status === 3 && order.value.logistics?.status === 3,
)
const hasAction = computed(
  () => order.value.status === 1 || canConfirmReceipt.value || order.value.status === 4,
)

document.title = '订单详情 · 正式男士正装'

function emptyOrder() {
  return {
    id: '',
    orderNo: '',
    status: 1,
    paymentStatus: 1,
    productAmount: 0,
    discountAmount: 0,
    shippingFee: 0,
    payableAmount: 0,
    receiverName: '',
    receiverMobile: '',
    fullAddress: '',
    giftEnabled: false,
    giftPackType: '',
    giftMessage: '',
    hidePrice: false,
    createdAt: '',
    items: [],
    payments: [],
    logistics: null,
    logisticsEvents: [],
  }
}

function errorMessage(error) {
  return (
    error?.response?.data?.message ??
    error?.data?.message ??
    error?.message ??
    '请求失败，请稍后重试'
  )
}

function paymentStatusLabel(status) {
  return (
    {
      1: '未支付',
      2: '支付成功',
      3: '支付失败',
    }[status] ?? '未知支付状态'
  )
}

function paymentResultLabel(result) {
  return (
    {
      1: '支付中',
      2: '支付成功',
      3: '支付失败',
    }[result] ?? '未知结果'
  )
}

function logisticsStatusLabel(status) {
  return (
    {
      1: '已发货',
      2: '运输中',
      3: '派送中',
      4: '已签收',
      5: '运单更正',
    }[status] ?? '物流状态未知'
  )
}

async function loadOrder() {
  try {
    loading.value = true
    loadError.value = ''
    order.value = await getOrderDetail(route.params.orderId)
    document.title = `${order.value.orderNo} · 订单详情`
  } catch (error) {
    loadError.value = errorMessage(error)
  } finally {
    loading.value = false
  }
}

async function confirmCancel() {
  try {
    submitting.value = true
    await cancelCustomerOrder({ orderId: order.value.id, reason: '顾客主动取消' })
    cancelOpen.value = false
    showToast('订单已取消')
    await loadOrder()
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

async function confirmReceipt() {
  try {
    submitting.value = true
    order.value = await confirmOrderReceipt({ orderId: order.value.id })
    confirmOpen.value = false
    showToast('已确认收货，订单已完成')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(loadOrder)
</script>

<style scoped>
.order-detail-main {
  padding-top: 138px;
  padding-bottom: 120px;
}

.order-breadcrumb {
  display: flex;
  gap: 10px;
  overflow: hidden;
  color: var(--portal-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-detail-loading {
  display: grid;
  min-height: 460px;
  place-content: center;
  place-items: center;
}

.order-detail-loading span {
  width: 30px;
  height: 30px;
  border: 2px solid rgba(2, 23, 62, 0.16);
  border-top-color: var(--portal-ink);
  border-radius: 50%;
  animation: order-detail-spin 800ms linear infinite;
}

.order-detail-loading p {
  margin: 15px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

.order-detail-error {
  margin-top: 40px;
}

@keyframes order-detail-spin {
  to {
    transform: rotate(360deg);
  }
}

.order-detail-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
  margin-top: 30px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--portal-line);
}

.order-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: clamp(30px, 4vw, 64px);
  align-items: start;
  margin-top: 34px;
}

.order-detail-content {
  display: grid;
  gap: 24px;
}

.detail-section {
  padding: 26px;
}

.detail-section .portal-section-head span {
  color: var(--portal-muted);
  font-size: 12px;
}

.detail-product {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.detail-product img {
  width: 84px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  background: #ddd9d0;
}

.detail-product p {
  margin: 0;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.detail-product h3 {
  margin: 7px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.detail-product span {
  display: block;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
}

.detail-product > strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
}

.snapshot-address {
  padding: 20px 0 4px;
}

.snapshot-address strong {
  font-size: 14px;
}

.snapshot-address p {
  margin: 10px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
  line-height: 1.7;
}

.gift-summary {
  margin: 8px 0 0;
}

.gift-summary > div {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr);
  gap: 20px;
  padding: 14px 0;
  border-bottom: 1px solid var(--portal-line);
}

.gift-summary dt {
  color: var(--portal-muted);
  font-size: 12px;
}

.gift-summary dd {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}

.payment-log {
  display: grid;
  grid-template-columns: 100px 1fr auto;
  gap: 18px;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid var(--portal-line);
}

.payment-log span,
.payment-log small {
  color: var(--portal-muted);
  font-size: 12px;
}

.payment-log strong {
  font-size: 14px;
}

.logistics-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.logistics-summary span,
.logistics-summary strong {
  display: block;
}

.logistics-summary span {
  color: var(--portal-muted);
  font-size: 12px;
}

.logistics-summary strong {
  margin-top: 6px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
}

.timeline {
  padding-top: 12px;
}

.timeline article {
  display: grid;
  grid-template-columns: 16px 1fr;
  gap: 14px;
  padding: 12px 0;
}

.timeline i {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  background: var(--portal-orange);
  border-radius: 50%;
}

.timeline strong {
  font-size: 13px;
}

.timeline p {
  margin: 5px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
  line-height: 1.7;
}

.timeline span {
  display: block;
  margin-top: 5px;
  color: var(--portal-muted);
  font-size: 12px;
}

.logistics-empty {
  padding: 22px 0 4px;
  color: var(--portal-muted);
  font-size: 13px;
}

.payment-records article {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 100px 120px;
  gap: 18px;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid var(--portal-line);
}

.payment-records article > div strong,
.payment-records article > div span {
  display: block;
}

.payment-records article > div strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 13px;
  font-weight: 500;
}

.payment-records article > div span {
  margin-top: 6px;
  color: var(--portal-muted);
  font-size: 12px;
}

.payment-records article > span {
  color: #286b49;
  font-size: 12px;
}

.payment-records article > span.failed {
  color: #8f3f30;
}

.payment-records article > strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
  text-align: right;
}

.order-detail-aside {
  position: sticky;
  top: 24px;
  display: grid;
  gap: 18px;
}

.amount-panel,
.action-panel {
  padding: 24px;
}

.amount-panel dl {
  margin: 18px 0 0;
}

.amount-panel dl > div {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 13px 0;
  color: var(--portal-muted);
  border-top: 1px solid var(--portal-line);
  font-size: 13px;
}

.amount-panel dt,
.amount-panel dd {
  margin: 0;
}

.amount-panel .total {
  color: var(--portal-ink);
}

.amount-panel .total dd {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 24px;
}

.action-panel h2 {
  margin: 0 0 18px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 28px;
  font-weight: 600;
}

.action-panel .portal-button {
  width: 100%;
  margin-top: 9px;
}

.action-empty {
  margin: 0;
  color: var(--portal-muted);
  font-size: 13px;
}

.dialog-copy {
  margin: 22px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.75;
}

@media (max-width: 1100px) {
  .order-detail-grid {
    grid-template-columns: 1fr;
  }

  .order-detail-aside {
    position: static;
  }
}

@media (max-width: 900px) {
  .order-detail-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .order-detail-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-detail-heading .portal-title {
    max-width: 100%;
    overflow-wrap: anywhere;
    font-size: clamp(30px, 8.5vw, 42px);
    line-height: 1.18;
    word-break: break-all;
  }

  .detail-product {
    grid-template-columns: 74px minmax(0, 1fr);
  }

  .detail-product > strong {
    grid-column: 2;
  }

  .payment-log {
    grid-template-columns: 1fr;
    gap: 7px;
  }

  .payment-records article {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .payment-records article > strong {
    grid-column: 1 / -1;
    text-align: left;
  }
}
</style>
