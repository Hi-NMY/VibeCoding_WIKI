<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  RefreshCw,
  Store,
  Truck,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { getOrders } from '@/api/trade/orders'
import { showToast } from '@/composables/useToast'
import { formatDateTime, formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const activeStatus = ref(null)
const refreshing = ref(false)
const orders = ref([])
const loading = ref(true)
const loadError = ref('')

const statusOptions = [
  { value: null, label: '全部订单' },
  { value: 1, label: '待支付' },
  { value: 2, label: '待发货' },
  { value: 3, label: '待收货' },
  { value: 4, label: '备货中' },
  { value: 5, label: '待自提' },
  { value: 6, label: '已完成' },
  { value: 7, label: '已取消' },
  { value: 8, label: '售后暂停' },
]

const statusMeta = {
  1: { key: 'pending-payment', label: '待支付', icon: Clock3, action: '去支付' },
  2: { key: 'pending-shipment', label: '待发货', icon: Box, action: '查看详情' },
  3: { key: 'pending-receipt', label: '待收货', icon: Truck, action: '查看详情' },
  4: { key: 'pickup-preparing', label: '备货中', icon: Store, action: '查看详情' },
  5: { key: 'pickup-ready', label: '待自提', icon: Store, action: '查看详情' },
  6: { key: 'completed', label: '已完成', icon: CheckCircle2, action: '再买一次' },
  7: { key: 'cancelled', label: '已取消', icon: RefreshCw, action: '查看详情' },
  8: { key: 'after-sale-hold', label: '售后暂停', icon: RefreshCw, action: '查看详情' },
}

const visibleOrders = computed(() => orders.value)

onMounted(() => loadOrders())

async function loadOrders() {
  refreshing.value = true
  loadError.value = ''
  try {
    const params = activeStatus.value === null ? {} : { status: activeStatus.value }
    orders.value = (await getOrders(params)) || []
  } catch (error) {
    loadError.value = error?.message || '订单加载失败'
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function selectStatus(value) {
  if (activeStatus.value === value || refreshing.value) return
  activeStatus.value = value
  loading.value = true
  await loadOrders()
}

async function refreshOrders() {
  if (refreshing.value) return
  await loadOrders()
  showToast('订单状态已刷新', 'success')
}

function statusOf(order) {
  return statusMeta[order.status] || {
    key: 'unknown',
    label: '状态更新中',
    icon: Box,
    action: '查看详情',
  }
}

function fulfillmentLabel(order) {
  return order.fulfillmentType === 2 ? '门店自提' : '快递配送'
}

function productSummary(order) {
  const items = order.items || []
  if (!items.length) return '订单商品'
  const first = items[0].productName
  return items.length > 1 ? `${first} 等 ${items.length} 种商品` : first
}

function amountText(order) {
  return formatMoney(order.cashPayableAmount)
}

function itemImage(item) {
  return resolveProductImage(item.productName, item.imageUrl)
}
</script>

<template>
  <AccountShell
    active="orders"
    eyebrow="YOUR ORDERS"
    title="我的订单。"
    description="查看付款、备货、物流、自提和售后状态，订单里的每一步都能继续追踪。"
  >
    <section class="orders-panel">
      <div class="orders-toolbar">
        <div class="status-tabs" role="tablist" aria-label="订单状态筛选">
          <button
            v-for="option in statusOptions"
            :key="option.value"
            type="button"
            :class="{ active: activeStatus === option.value }"
            @click="selectStatus(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <button
          class="refresh-button"
          type="button"
          title="刷新订单"
          :disabled="refreshing || loading"
          @click="refreshOrders"
        >
          <RefreshCw :size="16" :class="{ spinning: refreshing }" aria-hidden="true" />
        </button>
      </div>

      <div v-if="loading" class="orders-state">
        <RefreshCw :size="26" class="spinning" aria-hidden="true" />
        <p>正在读取订单…</p>
      </div>

      <div v-else-if="loadError" class="orders-state">
        <h2>订单暂时没有加载出来。</h2>
        <p>{{ loadError }}</p>
        <button type="button" @click="loadOrders">重新加载</button>
      </div>

      <div v-else-if="visibleOrders.length" class="order-list">
        <article v-for="order in visibleOrders" :key="order.id" class="order-card">
          <header class="order-head">
            <div>
              <p>{{ formatDateTime(order.createdAt) }}</p>
              <span>订单号 {{ order.orderNo }}</span>
            </div>
            <strong :class="`status-${statusOf(order).key}`">
              <component :is="statusOf(order).icon" :size="14" aria-hidden="true" />
              {{ statusOf(order).label }}
            </strong>
          </header>

          <div class="order-body">
            <div class="order-products">
              <RouterLink
                v-for="item in order.items"
                :key="item.id"
                :to="`/products/${item.productId}`"
              >
                <img :src="itemImage(item)" :alt="item.productName" loading="lazy" />
                <span v-if="item.quantity > 1">×{{ item.quantity }}</span>
              </RouterLink>
              <div class="order-product-copy">
                <span>{{ fulfillmentLabel(order) }}</span>
                <h2>{{ productSummary(order) }}</h2>
                <p>{{ statusOf(order).label }} · 共 {{ order.items.length }} 种商品</p>
              </div>
            </div>
            <div class="order-amount">
              <span>实付</span>
              <strong>{{ amountText(order) }}</strong>
              <small v-if="order.pointsUsed">积分抵扣 {{ order.pointsUsed }}</small>
            </div>
          </div>

          <footer class="order-footer">
            <div class="fulfillment-note">
              <MapPin v-if="order.fulfillmentType === 1" :size="15" aria-hidden="true" />
              <Store v-else :size="15" aria-hidden="true" />
              <span v-if="order.fulfillmentType === 1">
                {{ order.addressSnapshot || `${order.recipientName} · ${order.recipientPhone}` }}
              </span>
              <span v-else>
                {{ order.storeNameSnapshot }} · {{ order.storeHoursSnapshot }}
              </span>
            </div>
            <div class="order-actions">
              <RouterLink class="primary-action" :to="`/account/orders/${order.id}`">
                {{ statusOf(order).action }}
                <ArrowRight :size="15" aria-hidden="true" />
              </RouterLink>
            </div>
          </footer>
        </article>
      </div>

      <div v-else class="empty-orders">
        <div><PackageCheck :size="42" stroke-width="1.4" aria-hidden="true" /></div>
        <h2>这里还没有订单。</h2>
        <p>换一个状态筛选，或去发现适合当下宠物的玩具。</p>
        <RouterLink to="/products">去发现好物 →</RouterLink>
      </div>
    </section>
  </AccountShell>
</template>

<style scoped>
.orders-panel {
  min-width: 0;
}

.orders-toolbar {
  align-items: center;
  display: flex;
  gap: 20px;
  justify-content: space-between;
}

.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.status-tabs button {
  align-items: center;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  gap: 7px;
  padding: 9px 12px;
}

.status-tabs button span {
  align-items: center;
  background: var(--canvas);
  border-radius: 50%;
  display: flex;
  font-size: 11px;
  height: 18px;
  justify-content: center;
  min-width: 18px;
}

.status-tabs button.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.status-tabs button.active span {
  background: var(--sun);
  color: var(--ink);
}

.refresh-button {
  align-items: center;
  background: #fffdf8;
  border: 1px solid var(--line);
  border-radius: 50%;
  color: var(--muted-ink);
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  width: 40px;
}

.refresh-button:disabled {
  cursor: wait;
}

.refresh-button svg.spinning {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-top: 24px;
}

.order-card {
  background: #fffdf8;
  border-radius: 16px;
  padding: 22px;
}

.order-head {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding-bottom: 15px;
}

.order-head p {
  color: var(--muted-ink);
  font-size: 11px;
  margin: 0 0 5px;
}

.order-head span {
  color: var(--muted-ink);
  font-size: 11px;
}

.order-head > strong {
  align-items: center;
  background: rgba(104, 201, 190, 0.16);
  border-radius: 999px;
  color: #2f6f67;
  display: inline-flex;
  font-size: 11px;
  gap: 5px;
  padding: 7px 10px;
}

.order-head > strong.status-pending-payment {
  background: rgba(245, 200, 76, 0.24);
  color: #735000;
}

.order-head > strong.status-completed {
  background: var(--canvas);
  color: var(--muted-ink);
}

.order-head > strong.status-cancelled,
.order-head > strong.status-after-sale-hold {
  background: rgba(245, 119, 86, 0.14);
  color: var(--coral-ink);
}

.orders-state {
  align-items: center;
  background: #fffdf8;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  margin-top: 24px;
  min-height: 360px;
  padding: 46px 24px;
  text-align: center;
}

.orders-state h2,
.orders-state p {
  margin: 0;
}

.orders-state p {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.7;
}

.orders-state button {
  background: var(--ink);
  border: 0;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  margin-top: 8px;
  min-height: 42px;
  padding: 0 18px;
}

.orders-state .spinning {
  animation: spin 0.8s linear infinite;
}

.order-body {
  align-items: center;
  display: flex;
  gap: 24px;
  justify-content: space-between;
  padding: 18px 0;
}

.order-products {
  align-items: center;
  display: flex;
  gap: 9px;
  min-width: 0;
}

.order-products > a {
  border-radius: 9px;
  flex-shrink: 0;
  overflow: hidden;
  position: relative;
}

.order-products img {
  aspect-ratio: 1;
  display: block;
  height: 74px;
  object-fit: cover;
  width: 74px;
}

.order-products > a span {
  background: rgba(37, 54, 69, 0.8);
  bottom: 4px;
  color: #fff;
  font-size: 11px;
  padding: 2px 5px;
  position: absolute;
  right: 4px;
}

.order-product-copy {
  margin-left: 8px;
  min-width: 0;
}

.order-product-copy > span {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
}

.order-product-copy h2 {
  font-size: 20px;
  margin: 6px 0 0;
}

.order-product-copy p {
  color: var(--muted-ink);
  font-size: 12px;
  margin: 5px 0 0;
}

.order-amount {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.order-amount > span {
  color: var(--muted-ink);
  font-size: 11px;
}

.order-amount strong {
  color: var(--coral-ink);
  font-size: 23px;
  margin-top: 3px;
}

.order-amount small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 5px;
}

.order-footer {
  align-items: center;
  border-top: 1px solid var(--line);
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding-top: 15px;
}

.fulfillment-note {
  align-items: center;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  gap: 7px;
  min-width: 0;
}

.fulfillment-note span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-actions {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
}

.order-actions a {
  align-items: center;
  border-radius: 7px;
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 4px;
  padding: 9px 12px;
  text-decoration: none;
}

.soft-action {
  background: var(--canvas);
  color: var(--ink);
}

.primary-action {
  background: var(--ink);
  color: #fff;
}

.empty-orders {
  align-items: center;
  background: #fffdf8;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  margin-top: 24px;
  min-height: 420px;
  padding: 60px 24px;
  text-align: center;
}

.empty-orders > div {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  height: 84px;
  justify-content: center;
  width: 84px;
}

.empty-orders h2 {
  font-size: 28px;
  margin: 24px 0 8px;
}

.empty-orders p {
  color: var(--muted-ink);
  font-size: 13px;
  margin: 0;
}

.empty-orders a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 900;
  margin-top: 22px;
  padding: 12px 16px;
  text-decoration: none;
}

@media (max-width: 1120px) {
  .order-body {
    align-items: flex-start;
  }
}

@media (max-width: 720px) {
  .orders-toolbar {
    align-items: flex-start;
  }

  .status-tabs {
    flex-wrap: nowrap;
    max-width: calc(100vw - 88px);
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .status-tabs button {
    flex-shrink: 0;
  }

  .order-card {
    padding: 18px 16px;
  }

  .order-body {
    flex-direction: column;
  }

  .order-amount {
    align-items: flex-start;
  }

  .order-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .fulfillment-note span {
    white-space: normal;
  }

  .order-actions {
    justify-content: flex-end;
    width: 100%;
  }
}

@media (max-width: 480px) {
  .order-products {
    align-items: flex-start;
  }

  .order-products img {
    height: 62px;
    width: 62px;
  }

  .order-product-copy h2 {
    font-size: 18px;
  }
}
</style>
