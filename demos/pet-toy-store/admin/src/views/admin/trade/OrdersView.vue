<script setup>
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw, Search, ShoppingBag } from '@lucide/vue'
import { useRoute } from 'vue-router'
import { getAdminOrders } from '@/api/trade/orders'

const route = useRoute()
const initialKeyword = String(route.query.keyword || '')
const query = reactive({
  keyword: initialKeyword,
  userId: '',
  status: '',
  fulfillmentType: '',
  dateRange: [],
})
const orders = ref([])
const loading = ref(false)

const statusOptions = [
  { value: 1, label: '待支付' },
  { value: 2, label: '待发货' },
  { value: 3, label: '待收货' },
  { value: 4, label: '备货中' },
  { value: 5, label: '待自提' },
  { value: 6, label: '已完成' },
  { value: 7, label: '已取消' },
  { value: 8, label: '售后暂停' },
]

onMounted(loadOrders)

async function loadOrders() {
  loading.value = true
  try {
    orders.value = (await getAdminOrders(buildParams())) || []
  } catch (error) {
    ElMessage.error(error?.message || '订单加载失败')
  } finally {
    loading.value = false
  }
}

function buildParams() {
  return {
    keyword: query.keyword.trim() || undefined,
    userId: query.userId ? Number(query.userId) : undefined,
    status: query.status === '' ? undefined : query.status,
    fulfillmentType: query.fulfillmentType === '' ? undefined : query.fulfillmentType,
    startTime: query.dateRange?.[0] ? `${query.dateRange[0]} 00:00:00` : undefined,
    endTime: query.dateRange?.[1] ? `${query.dateRange[1]} 23:59:59` : undefined,
  }
}

async function refreshTable() {
  await loadOrders()
  ElMessage.success('订单列表已刷新')
}

function resetQuery() {
  Object.assign(query, {
    keyword: '',
    userId: '',
    status: '',
    fulfillmentType: '',
    dateRange: [],
  })
  loadOrders()
}

function statusLabel(status) {
  return statusOptions.find((item) => item.value === status)?.label || '状态未知'
}

function statusType(status) {
  return {
    1: 'warning',
    2: 'warning',
    3: 'primary',
    4: 'primary',
    5: 'primary',
    6: 'success',
    7: 'info',
    8: 'danger',
  }[status]
}

function fulfillmentLabel(type) {
  return type === 2 ? '门店自提' : '快递配送'
}

function paymentLabel(status) {
  return { 1: '未支付', 2: '已支付', 3: '已退款' }[status] || '-'
}

function formatMoney(value) {
  return `¥${Number(value || 0).toFixed(2)}`
}
</script>

<template>
  <div class="admin-page">
    <section class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        clearable
        class="keyword-input"
        placeholder="搜索订单编号或收货人"
        @keyup.enter="loadOrders"
      >
        <template #prefix><Search :size="16" /></template>
      </el-input>
      <el-input
        v-model="query.userId"
        clearable
        class="user-input"
        placeholder="用户 ID"
        @keyup.enter="loadOrders"
      />
      <el-select v-model="query.status" clearable class="status-select" placeholder="全部状态">
        <el-option
          v-for="option in statusOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
      <el-select
        v-model="query.fulfillmentType"
        clearable
        class="fulfillment-select"
        placeholder="全部方式"
      >
        <el-option label="快递配送" :value="1" />
        <el-option label="门店自提" :value="2" />
      </el-select>
      <el-date-picker
        v-model="query.dateRange"
        type="daterange"
        value-format="YYYY-MM-DD"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        class="date-range"
      />
      <el-button type="primary" @click="loadOrders">查询</el-button>
      <el-button @click="resetQuery">重置</el-button>
    </section>

    <section class="admin-panel">
      <header class="admin-panel-head">
        <div>
          <h2>订单列表</h2>
          <span>共 {{ orders.length }} 笔订单</span>
        </div>
        <el-button :loading="loading" @click="refreshTable">
          <RefreshCw :size="15" />
          刷新
        </el-button>
      </header>

      <el-table v-loading="loading" :data="orders" stripe row-key="id">
        <el-table-column label="订单编号" min-width="230">
          <template #default="{ row }">
            <div class="order-no-cell">
              <span><ShoppingBag :size="17" /></span>
              <div>
                <strong>{{ row.orderNo }}</strong>
                <small>{{ row.createdAt }}</small>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="用户 ID" width="100">
          <template #default="{ row }">#{{ row.userId }}</template>
        </el-table-column>
        <el-table-column label="订单状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="履约方式" width="120">
          <template #default="{ row }">{{ fulfillmentLabel(row.fulfillmentType) }}</template>
        </el-table-column>
        <el-table-column label="支付状态" width="110">
          <template #default="{ row }">{{ paymentLabel(row.paymentStatus) }}</template>
        </el-table-column>
        <el-table-column label="实付金额" width="130">
          <template #default="{ row }">{{ formatMoney(row.cashPayableAmount) }}</template>
        </el-table-column>
        <el-table-column label="下单时间" min-width="180">
          <template #default="{ row }">{{ row.createdAt }}</template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <RouterLink class="detail-link" :to="`/admin/orders/${row.id}`">
              查看详情
            </RouterLink>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有匹配的订单" :image-size="72" />
        </template>
      </el-table>

      <footer class="admin-table-footer">
        <span>当前显示 {{ orders.length }} 笔</span>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.keyword-input {
  width: 240px;
}

.user-input {
  width: 110px;
}

.status-select,
.fulfillment-select {
  width: 140px;
}

.date-range {
  max-width: 280px;
}

.order-no-cell {
  align-items: center;
  display: flex;
  gap: 10px;
}

.order-no-cell > span {
  align-items: center;
  background: var(--el-color-primary-light-9);
  border-radius: 8px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.order-no-cell strong,
.order-no-cell small {
  display: block;
}

.order-no-cell strong {
  font-size: 12px;
}

.order-no-cell small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

.detail-link {
  color: var(--el-color-primary-dark-2);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}
</style>
