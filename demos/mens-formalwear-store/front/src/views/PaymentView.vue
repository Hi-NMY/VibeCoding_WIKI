<template>
  <div class="portal-page payment-page">
    <SiteHeader />
    <main class="payment-main">
      <p class="portal-kicker">SIMULATED PAYMENT / 模拟收银台</p>
      <h1 class="portal-title">确认支付</h1>
      <p class="payment-lead">这是本地模拟支付，不会产生真实扣款。请明确选择支付成功或支付失败。</p>

      <section v-if="loading" class="payment-loading">
        <span></span>
        <p>正在读取订单信息</p>
      </section>

      <section v-else-if="loadError" class="payment-result is-failed payment-load-error">
        <X :size="28" :stroke-width="1.4" />
        <h2>订单暂时无法加载</h2>
        <p>{{ loadError }}</p>
        <router-link class="portal-button" to="/cart">返回购物车</router-link>
      </section>

      <section v-else class="payment-card">
        <div class="payment-order">
          <span>订单编号</span>
          <strong>{{ order.orderNo }}</strong>
          <small>创建时间 {{ order.createdAt }}</small>
        </div>
        <div class="payment-amount">
          <span>应付金额</span>
          <strong>{{ formatMoney(order.payableAmount) }}</strong>
          <small>{{ countdownLabel }}</small>
        </div>
        <div class="payment-items">
          <article v-for="item in order.items" :key="item.id">
            <img :src="item.image" :alt="item.productName" />
            <div>
              <h2>{{ item.productName }}</h2>
              <p>{{ item.colorName }} / {{ item.sizeName }} · 数量 {{ item.quantity }}</p>
            </div>
          </article>
        </div>
      </section>

      <div v-if="!loading && !loadError && paymentState === 'PENDING'" class="payment-actions">
        <button
          class="portal-button portal-button-primary"
          type="button"
          :disabled="submitting || remainingSeconds <= 0"
          @click="paySuccess"
        >
          模拟支付成功
          <Check :size="18" :stroke-width="1.7" />
        </button>
        <button
          class="portal-button portal-button-danger"
          type="button"
          :disabled="submitting || remainingSeconds <= 0"
          @click="payFail"
        >
          模拟支付失败
          <X :size="18" :stroke-width="1.7" />
        </button>
      </div>

      <div
        v-else-if="!loading && !loadError && paymentState === 'FAILED'"
        class="payment-result is-failed"
      >
        <X :size="28" :stroke-width="1.4" />
        <h2>本次模拟支付失败</h2>
        <p>{{ failureMessage || '订单仍保持待支付状态，可以在支付有效期内重新尝试。' }}</p>
        <button
          class="portal-button portal-button-primary"
          type="button"
          @click="paymentState = 'PENDING'"
        >
          重新支付
        </button>
      </div>

      <div
        v-else-if="!loading && !loadError && paymentState === 'EXPIRED'"
        class="payment-result is-failed"
      >
        <X :size="28" :stroke-width="1.4" />
        <h2>订单已超过支付时限</h2>
        <p>订单超时后会自动取消，请返回购物车重新提交订单。</p>
        <router-link class="portal-button" to="/cart">返回购物车</router-link>
      </div>

      <div
        v-else-if="!loading && !loadError && paymentState === 'CANCELLED'"
        class="payment-result is-failed"
      >
        <X :size="28" :stroke-width="1.4" />
        <h2>订单已取消</h2>
        <p>已取消订单不能继续支付，请重新选择商品下单。</p>
        <router-link class="portal-button" :to="`/orders/${order.id}`">查看订单</router-link>
      </div>

      <div v-else-if="!loading && !loadError" class="payment-result is-success">
        <Check :size="28" :stroke-width="1.4" />
        <h2>模拟支付成功</h2>
        <p>订单已进入待发货状态，可以继续查看订单与物流信息。</p>
        <router-link class="portal-button portal-button-primary" :to="`/orders/${order.id}`">
          查看订单详情
          <ArrowUpRight :size="17" :stroke-width="1.6" />
        </router-link>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight, Check, X } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { getOrderDetail } from '@/api/commerce/orders'
import { submitPayment } from '@/api/commerce/payments'
import { formatMoney } from '@/utils/format'

const route = useRoute()
const { showToast } = useToast()
const order = ref(emptyOrder())
const paymentState = ref('PENDING')
const remainingSeconds = ref(0)
const loading = ref(true)
const submitting = ref(false)
const loadError = ref('')
const failureMessage = ref('')
let timer = null

const countdownLabel = computed(() => {
  if (paymentState.value === 'SUCCESS') {
    return '支付已完成'
  }
  if (paymentState.value === 'FAILED') {
    return '本次支付失败，可重试'
  }
  if (paymentState.value === 'EXPIRED') {
    return '支付时间已结束'
  }
  if (paymentState.value === 'CANCELLED') {
    return '订单已取消'
  }
  const minutes = String(Math.floor(remainingSeconds.value / 60)).padStart(2, '0')
  const seconds = String(remainingSeconds.value % 60).padStart(2, '0')
  return `剩余支付时间 ${minutes}:${seconds}`
})

document.title = '模拟收银台 · 正式男士正装'

function emptyOrder() {
  return {
    id: '',
    orderNo: '',
    status: 1,
    paymentStatus: 1,
    payableAmount: 0,
    createdAt: '',
    expireAt: '',
    items: [],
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

function parseDateTime(value) {
  if (!value) {
    return 0
  }
  return new Date(value.replace(' ', 'T')).getTime()
}

function updateCountdown() {
  const expiresAt = parseDateTime(order.value.expireAt)
  remainingSeconds.value = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
  if (remainingSeconds.value <= 0 && order.value.status === 1 && paymentState.value === 'PENDING') {
    paymentState.value = 'EXPIRED'
  }
}

function applyOrderState() {
  if (order.value.status === 2 || order.value.paymentStatus === 2) {
    paymentState.value = 'SUCCESS'
    return
  }
  if (order.value.status === 5) {
    paymentState.value = 'CANCELLED'
    return
  }
  paymentState.value = 'PENDING'
  updateCountdown()
}

async function loadOrder() {
  try {
    loading.value = true
    loadError.value = ''
    order.value = await getOrderDetail(route.params.orderId)
    applyOrderState()
  } catch (error) {
    loadError.value = errorMessage(error)
  } finally {
    loading.value = false
  }
}

async function submitResult(result) {
  if (remainingSeconds.value <= 0 && paymentState.value === 'PENDING') {
    paymentState.value = 'EXPIRED'
    showToast('订单已超过支付时限', 'error')
    return
  }
  try {
    submitting.value = true
    failureMessage.value = ''
    const payment = await submitPayment({
      orderId: order.value.id,
      result,
      requestNo: crypto.randomUUID(),
    })
    if (payment.paymentResult === 2) {
      paymentState.value = 'SUCCESS'
      order.value.status = 2
      order.value.paymentStatus = 2
      order.value.paidAt = payment.paidAt
      showToast('模拟支付成功，订单已进入待发货')
      return
    }
    paymentState.value = 'FAILED'
    order.value.paymentStatus = 3
    failureMessage.value = payment.failReason || '本次模拟支付失败'
    showToast(failureMessage.value, 'error')
  } catch (error) {
    showToast(errorMessage(error), 'error')
    if (remainingSeconds.value <= 0) {
      paymentState.value = 'EXPIRED'
    }
  } finally {
    submitting.value = false
  }
}

function paySuccess() {
  return submitResult('SUCCESS')
}

function payFail() {
  return submitResult('FAIL')
}

onMounted(async () => {
  await loadOrder()
  timer = window.setInterval(updateCountdown, 1000)
})

onBeforeUnmount(() => {
  if (timer) {
    window.clearInterval(timer)
  }
})
</script>

<style scoped>
.payment-main {
  width: min(1080px, calc(100% - 48px));
  min-height: 760px;
  margin-inline: auto;
  padding: 154px 0 120px;
}

.payment-lead {
  max-width: 620px;
  margin: 20px 0 0;
  color: var(--portal-muted);
  font-size: 15px;
  line-height: 1.8;
}

.payment-card {
  margin-top: 48px;
  background: #fff;
  border: 1px solid var(--portal-line);
}

.payment-loading {
  display: grid;
  min-height: 340px;
  margin-top: 48px;
  border: 1px solid var(--portal-line);
  place-content: center;
  place-items: center;
}

.payment-loading span {
  width: 30px;
  height: 30px;
  border: 2px solid rgba(2, 23, 62, 0.16);
  border-top-color: var(--portal-ink);
  border-radius: 50%;
  animation: payment-spin 800ms linear infinite;
}

.payment-loading p {
  margin: 15px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

.payment-load-error {
  margin-top: 48px;
}

@keyframes payment-spin {
  to {
    transform: rotate(360deg);
  }
}

.payment-order,
.payment-amount {
  display: grid;
  grid-template-columns: 140px 1fr auto;
  gap: 20px;
  align-items: center;
  padding: 22px 26px;
  border-bottom: 1px solid var(--portal-line);
}

.payment-order span,
.payment-amount span,
.payment-order small,
.payment-amount small {
  color: var(--portal-muted);
  font-size: 12px;
}

.payment-order strong,
.payment-amount strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 18px;
  font-weight: 500;
}

.payment-order strong {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-all;
}

.payment-amount strong {
  font-size: 34px;
}

.payment-items {
  padding: 0 26px;
}

.payment-items article {
  display: grid;
  grid-template-columns: 80px 1fr;
  gap: 16px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.payment-items article:last-child {
  border-bottom: 0;
}

.payment-items img {
  width: 80px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.payment-items h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 21px;
  font-weight: 600;
}

.payment-items p {
  margin: 8px 0 0;
  color: var(--portal-muted);
  font-size: 12px;
}

.payment-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 28px;
}

.payment-actions .portal-button {
  min-height: 56px;
}

.payment-result {
  display: grid;
  margin-top: 30px;
  padding: 34px;
  text-align: center;
  border: 1px solid var(--portal-line);
  place-items: center;
}

.payment-result.is-success {
  color: #286b49;
  background: #eef5f0;
}

.payment-result.is-failed {
  color: #8f3f30;
  background: #f8efed;
}

.payment-result h2 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 34px;
  font-weight: 600;
}

.payment-result p {
  margin: 12px 0 24px;
  color: var(--portal-muted);
  font-size: 14px;
}

@media (max-width: 900px) {
  .payment-main {
    width: calc(100% - 40px);
    padding-top: 110px;
    padding-bottom: 80px;
  }

  .payment-order,
  .payment-amount {
    grid-template-columns: minmax(0, 1fr);
    gap: 7px;
  }

  .payment-card {
    overflow: hidden;
  }

  .payment-order strong {
    max-width: 100%;
    font-size: 15px;
    line-height: 1.5;
  }

  .payment-items {
    padding-inline: 20px;
  }

  .payment-actions {
    grid-template-columns: 1fr;
  }
}
</style>
