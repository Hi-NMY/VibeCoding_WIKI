<script setup>
import { onMounted, ref } from 'vue'
import { ArrowRight, Package, ReceiptText, RefreshCw, ShoppingBag } from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { getConsumerOrderDetail, listConsumerOrders } from '@/api/commerce/orders'
import { formatPrice } from '@/data/catalog'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import {
  formatDateTime,
  getDeliveryModeLabel,
  getOrderStatusLabel,
  getOrderStatusTone,
} from '@/lib/order-presenter'

const filters = [
  { id: 'ALL', label: '全部订单' },
  { id: 1, label: '待支付' },
  { id: 2, label: '待配送' },
  { id: 3, label: '取消审核' },
  { id: 4, label: '已取消' },
  { id: 5, label: '送装中' },
  { id: 6, label: '待收货' },
  { id: 7, label: '待验收' },
  { id: 8, label: '已完成' },
]

const activeStatus = ref('ALL')
const orders = ref([])
const totalSize = ref(0)
const pageNum = ref(1)
const pageSize = 6
const loading = ref(true)
const loadingMore = ref(false)
const pageError = ref('')

function statusClass(status) {
  const tone = getOrderStatusTone(status)
  return tone ? `status-badge--${tone}` : ''
}

function buildOrderCard(item, detail) {
  return {
    ...item,
    statusLabel: getOrderStatusLabel(item.status),
    deliveryModeLabel: getDeliveryModeLabel(item.deliveryMode),
    createdAtText: formatDateTime(item.createdAt),
    items: detail?.items ?? [],
  }
}

async function loadOrders({ append = false } = {}) {
  if (append) {
    loadingMore.value = true
  } else {
    loading.value = true
    orders.value = []
    pageNum.value = 1
  }
  pageError.value = ''
  try {
    const query = {
      pageNum: pageNum.value,
      pageSize,
    }
    if (activeStatus.value !== 'ALL') {
      query.status = Number(activeStatus.value)
    }
    const result = await listConsumerOrders(query)
    const details = await Promise.allSettled(
      (result.content || []).map((item) => getConsumerOrderDetail(item.orderId)),
    )
    const cards = (result.content || []).map((item, index) => {
      const detailResult = details[index]
      return buildOrderCard(item, detailResult?.status === 'fulfilled' ? detailResult.value : null)
    })
    orders.value = append ? [...orders.value, ...cards] : cards
    totalSize.value = Number(result.totalSize || 0)
  } catch (error) {
    pageError.value = error?.message || '订单列表加载失败'
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function selectStatus(status) {
  if (String(activeStatus.value) === String(status)) return
  activeStatus.value = status
  loadOrders()
}

function loadMore() {
  if (loadingMore.value || orders.value.length >= totalSize.value) return
  pageNum.value += 1
  loadOrders({ append: true })
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadOrders)
</script>

<template>
  <AccountShell
    active="orders"
    title="我的订单"
    description="查看订单状态、商品信息、金额和配送进度，并继续完成支付或取消申请。"
  >
    <div class="orders-filter">
      <div class="segmented orders-segmented">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          :class="{ 'is-active': String(activeStatus) === String(filter.id) }"
          @click="selectStatus(filter.id)"
        >
          {{ filter.label }}
        </button>
      </div>
      <span>{{ loading ? '正在查询…' : `共 ${totalSize} 笔订单` }}</span>
    </div>

    <p v-if="pageError" class="field-error page-alert" role="alert">
      {{ pageError }}
    </p>

    <div v-if="loading" class="orders-loading" aria-live="polite">
      <span></span>
      <p>正在加载订单…</p>
    </div>

    <div v-else-if="orders.length" class="order-list">
      <article v-for="order in orders" :key="order.orderId" class="order-card">
        <header>
          <div>
            <span>{{ order.createdAtText }}</span>
            <strong>{{ order.orderNo }}</strong>
          </div>
          <span class="status-badge" :class="statusClass(order.status)">
            {{ order.statusLabel }}
          </span>
        </header>

        <div v-if="order.items.length" class="order-products">
          <RouterLink
            v-for="item in order.items"
            :key="item.orderItemId"
            :to="`/products/${item.productId}`"


          >
            <div class="order-product-image">
              <img
                v-if="item.imageUrl"
                v-image-state
                :src="resolveMediaUrl(item.imageUrl)"
                :alt="item.productName"
                loading="lazy"
                @error="hideBrokenImage"
              />
              <ShoppingBag v-else :size="22" :stroke-width="1.3" />
            </div>
            <div>
              <h2>{{ item.productName }}</h2>
              <p>{{ item.specText }}</p>
              <span>× {{ item.quantity }}</span>
            </div>
            <strong>{{ formatPrice(item.itemAmount) }}</strong>
          </RouterLink>
        </div>

        <div v-else class="order-products-empty">
          订单包含 {{ order.itemCount }} 件商品，进入详情查看已购买的商品。
        </div>

        <footer>
          <div>
            <span>{{ order.deliveryModeLabel }}</span>
            <span>共 {{ order.itemCount }} 件</span>
            <span>服务费 {{ formatPrice(order.serviceFee) }}</span>
            <strong>应付 {{ formatPrice(order.payableAmount) }}</strong>
          </div>
          <RouterLink
            class="storefront-button storefront-button--ghost"
            :to="`/account/orders/${order.orderId}`"
          >
            {{ Number(order.status) === 1 ? '查看并支付' : '查看详情' }}
            <ArrowRight :size="16" :stroke-width="1.5" />
          </RouterLink>
        </footer>
      </article>

      <button
        v-if="orders.length < totalSize"
        class="text-button order-load-more"
        type="button"
        :disabled="loadingMore"
        @click="loadMore"
      >
        {{ loadingMore ? '正在加载…' : '加载更多订单' }}
      </button>
    </div>

    <div v-else class="empty-state">
      <ReceiptText :size="36" :stroke-width="1.3" />
      <h2>当前状态下没有订单</h2>
      <p>切换其他订单状态查看，或从空间场景开始挑选家具。</p>
      <RouterLink class="storefront-button" to="/products">
        <Package :size="16" :stroke-width="1.5" />
        浏览全部家具
      </RouterLink>
    </div>

    <button
      v-if="pageError && !loading"
      class="text-button orders-retry"
      type="button"
      @click="loadOrders()"
    >
      <RefreshCw :size="14" :stroke-width="1.5" />
      重新加载
    </button>
  </AccountShell>
</template>

<style scoped>
.orders-filter {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--store-line);
}

.orders-segmented {
  min-width: 0;
  overflow-x: auto;
}

.orders-filter > span {
  flex: 0 0 auto;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.page-alert {
  margin: 18px 0 0;
}

.orders-loading {
  display: grid;
  min-height: 300px;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.orders-loading span {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: orders-spin 800ms linear infinite;
}

.order-list {
  display: grid;
  gap: 18px;
  padding-top: 24px;
}

.order-card {
  background: rgb(251 248 244 / 72%);
}

.order-card > header,
.order-card > footer {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
}

.order-card > header {
  border-bottom: 1px solid var(--store-line);
}

.order-card > header > div {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.order-card > header span {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-card > header strong {
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-products {
  padding-inline: 22px;
}

.order-products > a {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding-block: 18px;
  color: var(--store-ink);
  border-bottom: 1px solid var(--store-line);
  text-decoration: none;
}

.order-product-image {
  display: grid;
  width: 112px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.order-product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.order-products > a > div:nth-child(2) {
  min-width: 0;
}

.order-products h2 {
  overflow: hidden;
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 23px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-products p {
  overflow: hidden;
  margin: 8px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-products span {
  display: block;
  margin-top: 7px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-products > a > strong {
  font-size: 12px;
  font-weight: 600;
}

.order-products-empty {
  padding: 22px;
  color: var(--store-ink-soft);
  border-bottom: 1px solid var(--store-line);
  font-size: 11px;
}

.order-card > footer {
  border-top: 1px solid var(--store-line);
}

.order-card > footer > div {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 18px;
  align-items: center;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-card > footer strong {
  color: var(--store-ink);
  font-size: 13px;
}

.order-card > footer .storefront-button {
  flex: 0 0 auto;
}

.order-load-more,
.orders-retry {
  justify-self: center;
  margin-top: 12px;
}

.orders-retry {
  margin-top: 20px;
}

@keyframes orders-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 760px) {
  .orders-filter {
    align-items: flex-start;
    flex-direction: column;
  }

  .orders-segmented {
    width: 100%;
    flex-wrap: nowrap;
  }

  .orders-segmented button {
    flex: 0 0 auto;
  }

  .order-card > header,
  .order-card > footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-card > footer .storefront-button {
    width: 100%;
  }

  .order-products {
    padding-inline: 16px;
  }

  .order-products > a {
    grid-template-columns: 82px minmax(0, 1fr);
  }

  .order-product-image {
    width: 82px;
  }

  .order-products > a > strong {
    grid-column: 2;
  }
}
</style>
