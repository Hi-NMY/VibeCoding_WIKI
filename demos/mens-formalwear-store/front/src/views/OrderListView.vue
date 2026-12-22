<template>
  <AccountShell
    eyebrow="ORDER HISTORY / 我的订单"
    title="订单列表"
    description="按订单状态和创建时间查看历史订单。待支付订单可继续支付或取消，已发货订单可查看物流进度。"
  >
    <div class="order-tabs" role="tablist" aria-label="订单状态筛选">
      <button
        v-for="tab in tabs"
        :key="String(tab.value)"
        type="button"
        role="tab"
        :aria-selected="activeStatus === tab.value"
        :class="{ active: activeStatus === tab.value }"
        @click="changeStatus(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="order-filter-row">
      <div class="range-options" role="group" aria-label="创建时间筛选">
        <button
          v-for="option in rangeOptions"
          :key="option.value"
          type="button"
          :class="{ active: activeRange === option.value }"
          @click="changeRange(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
      <span>共 {{ page.totalSize }} 笔订单</span>
    </div>

    <div v-if="loading" class="order-loading">
      <span></span>
      <p>正在读取订单</p>
    </div>

    <div v-else class="order-list">
      <article v-for="order in rows" :key="order.id">
        <header>
          <div>
            <span>{{ order.createdAt }}</span>
            <strong>订单号 {{ order.orderNo }}</strong>
          </div>
          <OrderStatusBadge
            :status="statusMeta(order.status).code"
            :label="statusMeta(order.status).label"
          />
        </header>
        <div class="order-products">
          <router-link
            v-for="item in order.items"
            :key="item.id"
            :to="`/products/${item.productId}`"
            class="order-product"
          >
            <img :src="item.image" :alt="item.productName" />
            <div>
              <h2>{{ item.productName }}</h2>
              <p>{{ item.colorName }} / {{ item.sizeName }} · 数量 {{ item.quantity }}</p>
            </div>
          </router-link>
        </div>
        <footer>
          <div class="order-amount">
            <span>应付金额</span><strong>{{ formatMoney(order.payableAmount) }}</strong>
          </div>
          <div class="order-actions">
            <button v-if="order.status === 1" type="button" @click="openCancel(order)">
              取消订单
            </button>
            <router-link
              v-if="order.status === 1"
              class="portal-button portal-button-primary"
              :to="`/payment/${order.id}`"
            >
              继续支付
            </router-link>
            <router-link class="portal-button" :to="`/orders/${order.id}`"> 查看详情 </router-link>
          </div>
        </footer>
      </article>
    </div>

    <div v-if="!loading && !rows.length" class="portal-empty">
      <h3>当前条件下没有订单</h3>
      <p>切换状态或时间范围查看其他订单。</p>
    </div>

    <div v-if="page.totalPages > 1" class="order-pagination">
      <button
        class="portal-button"
        type="button"
        :disabled="page.pageNum <= 1 || loading"
        @click="changePage(page.pageNum - 1)"
      >
        上一页
      </button>
      <span>{{ page.pageNum }} / {{ page.totalPages }}</span>
      <button
        class="portal-button"
        type="button"
        :disabled="page.pageNum >= page.totalPages || loading"
        @click="changePage(page.pageNum + 1)"
      >
        下一页
      </button>
    </div>

    <Teleport to="body">
      <Transition name="portal-fade">
        <div v-if="cancelTarget" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭取消订单"
            @click="cancelTarget = null"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>CANCEL ORDER</p>
                <h2>取消待支付订单</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭取消订单"
                @click="cancelTarget = null"
              >
                <X :size="20" />
              </button>
            </header>
            <p class="cancel-note">取消后订单不能继续支付，已冻结的优惠券会恢复为未使用。</p>
            <div class="portal-choice-row cancel-reasons">
              <button
                v-for="reason in cancelReasons"
                :key="reason"
                type="button"
                :class="{ active: cancelReason === reason }"
                @click="cancelReason = reason"
              >
                {{ reason }}
              </button>
            </div>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="cancelTarget = null">
                暂不取消
              </button>
              <button
                class="portal-button portal-button-danger"
                type="button"
                :disabled="cancelling"
                @click="confirmCancel"
              >
                {{ cancelling ? '正在取消' : '确认取消' }}
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { X } from '@lucide/vue'

import AccountShell from '@/components/account/AccountShell.vue'
import OrderStatusBadge from '@/components/account/OrderStatusBadge.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import { cancelOrder as cancelCustomerOrder, getCustomerOrders } from '@/api/commerce/orders'
import { formatMoney } from '@/utils/format'

const { showToast } = useToast()
const activeStatus = ref(null)
const activeRange = ref('ALL')
const loading = ref(false)
const cancelling = ref(false)
const rows = ref([])
const page = reactive({
  pageNum: 1,
  pageSize: 5,
  totalSize: 0,
  totalPages: 0,
})
const cancelTarget = ref(null)
const cancelReason = ref('不再需要')
const cancelReasons = ['不再需要', '信息填写错误', '希望更换商品', '其他原因']
const activeOverlay = computed(() => (cancelTarget.value ? 'cancel-order' : ''))
const tabs = [
  { value: null, label: '全部' },
  { value: 1, label: '待支付' },
  { value: 2, label: '待发货' },
  { value: 3, label: '已发货' },
  { value: 4, label: '已完成' },
  { value: 5, label: '已取消' },
]
const rangeOptions = [
  { value: 'ALL', label: '全部时间' },
  { value: 7, label: '近 7 天' },
  { value: 30, label: '近 30 天' },
]

const startTime = computed(() => {
  if (activeRange.value === 'ALL') {
    return undefined
  }
  const date = new Date()
  date.setDate(date.getDate() - Number(activeRange.value))
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
})

function dismissActiveOverlay() {
  cancelTarget.value = null
}

usePortalOverlayGroup(activeOverlay, dismissActiveOverlay)

document.title = '订单列表 · 正式男士正装'

function statusMeta(status) {
  return (
    {
      1: { code: 'PENDING_PAYMENT', label: '待支付' },
      2: { code: 'WAITING_SHIP', label: '待发货' },
      3: { code: 'SHIPPED', label: '已发货' },
      4: { code: 'COMPLETED', label: '已完成' },
      5: { code: 'CANCELED', label: '已取消' },
    }[status] ?? { code: 'UNKNOWN', label: '未知状态' }
  )
}

function errorMessage(error) {
  return (
    error?.response?.data?.message ??
    error?.data?.message ??
    error?.message ??
    '请求失败，请稍后重试'
  )
}

async function loadOrders() {
  try {
    loading.value = true
    const result = await getCustomerOrders({
      status: activeStatus.value ?? undefined,
      startTime: startTime.value,
      pageNum: page.pageNum,
      pageSize: page.pageSize,
    })
    rows.value = result.content
    page.pageNum = result.pageNum
    page.pageSize = result.pageSize
    page.totalSize = result.totalSize
    page.totalPages = result.totalPages
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    loading.value = false
  }
}

function changeStatus(status) {
  activeStatus.value = status
  page.pageNum = 1
  loadOrders()
}

function changeRange(range) {
  activeRange.value = range
  page.pageNum = 1
  loadOrders()
}

function changePage(pageNum) {
  page.pageNum = pageNum
  loadOrders()
}

function openCancel(order) {
  cancelTarget.value = order
  cancelReason.value = cancelReasons[0]
}

async function confirmCancel() {
  try {
    cancelling.value = true
    await cancelCustomerOrder({
      orderId: cancelTarget.value.id,
      reason: cancelReason.value,
    })
    cancelTarget.value = null
    showToast('订单已取消')
    await loadOrders()
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    cancelling.value = false
  }
}

onMounted(loadOrders)
</script>

<style scoped>
.order-tabs {
  display: flex;
  overflow-x: auto;
  border-bottom: 1px solid var(--portal-line);
}

.order-tabs button {
  flex: 0 0 auto;
  min-height: 46px;
  padding: 0 17px;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  font-size: 13px;
}

.order-tabs button.active {
  color: var(--portal-ink);
  border-bottom: 2px solid var(--portal-orange);
}

.order-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 18px;
}

.order-filter-row > span {
  color: var(--portal-muted);
  font-size: 12px;
}

.range-options {
  display: flex;
  border: 1px solid var(--portal-line);
}

.range-options button {
  min-height: 38px;
  padding: 0 14px;
  color: var(--portal-muted);
  background: #fff;
  border: 0;
  border-right: 1px solid var(--portal-line);
  font-size: 12px;
}

.range-options button:last-child {
  border-right: 0;
}

.range-options button.active {
  color: #fff;
  background: var(--portal-ink);
}

.order-loading {
  display: grid;
  min-height: 260px;
  margin-top: 22px;
  border: 1px solid var(--portal-line);
  place-content: center;
  place-items: center;
}

.order-loading span {
  width: 28px;
  height: 28px;
  border: 2px solid rgba(2, 23, 62, 0.16);
  border-top-color: var(--portal-ink);
  border-radius: 50%;
  animation: order-spin 800ms linear infinite;
}

.order-loading p {
  margin: 14px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

@keyframes order-spin {
  to {
    transform: rotate(360deg);
  }
}

.order-list {
  display: grid;
  gap: 18px;
  margin-top: 22px;
}

.order-list > article {
  background: #fff;
  border: 1px solid var(--portal-line);
}

.order-list > article > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 20px;
  background: #f2f0ea;
}

.order-list > article > header span,
.order-list > article > header strong {
  display: block;
  color: var(--portal-muted);
  font-size: 12px;
}

.order-list > article > header strong {
  margin-top: 5px;
  color: var(--portal-ink);
}

.order-products {
  padding: 0 20px;
}

.order-product {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid var(--portal-line);
}

.order-product img {
  width: 76px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  background: #ddd9d0;
}

.order-product h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 21px;
  font-weight: 600;
}

.order-product p {
  margin: 8px 0 0;
  color: var(--portal-muted);
  font-size: 12px;
}

.order-list > article > footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  padding: 18px 20px;
}

.order-amount {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.order-amount span {
  color: var(--portal-muted);
  font-size: 12px;
}

.order-amount strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 18px;
  font-weight: 500;
}

.order-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.order-actions > button {
  min-height: 42px;
  padding: 0 15px;
  color: #8f3f30;
  background: transparent;
  border: 1px solid rgba(143, 63, 48, 0.24);
  font-size: 12px;
}

.order-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 24px;
}

.order-pagination span {
  color: var(--portal-muted);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

.cancel-note {
  margin: 22px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.75;
}

.cancel-reasons {
  margin-top: 20px;
}

@media (max-width: 900px) {
  .order-filter-row,
  .order-list > article > footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-list > article > header {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .order-list > article > header strong {
    overflow-wrap: anywhere;
    word-break: break-all;
  }

  .range-options {
    width: 100%;
  }

  .range-options button {
    flex: 1;
    padding-inline: 8px;
  }

  .order-actions {
    width: 100%;
  }

  .order-actions .portal-button,
  .order-actions > button {
    flex: 1;
  }
}
</style>
