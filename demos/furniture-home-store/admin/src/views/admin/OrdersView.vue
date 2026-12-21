<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="applyFilter">
          <div class="order-query-grid">
            <el-form-item label="订单或消费者">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="订单号、用户名或手机号"
                :prefix-icon="Search"
                @keyup.enter="applyFilter"
              />
            </el-form-item>
            <el-form-item label="支付状态">
              <el-select v-model="query.payStatus" clearable placeholder="全部支付状态">
                <el-option label="已支付" value="PAID" />
                <el-option label="待支付" value="UNPAID" />
              </el-select>
            </el-form-item>
            <el-form-item label="订单/履约状态">
              <el-select v-model="query.status" clearable placeholder="全部状态">
                <el-option
                  v-for="item in statusOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="取消状态">
              <el-select v-model="query.cancelStatus" clearable placeholder="全部">
                <el-option label="取消审核中" value="REVIEWING" />
                <el-option label="已取消" value="CANCELLED" />
              </el-select>
            </el-form-item>
            <el-form-item label="下单时间">
              <el-date-picker
                v-model="query.dateRange"
                type="daterange"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                range-separator="至"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" :icon="Search" :loading="loading" @click="applyFilter">
                查询
              </el-button>
              <el-button :icon="RotateCcw" @click="resetFilter">重置</el-button>
            </div>
          </div>
        </el-form>
      </div>
    </section>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <section class="admin-panel">
      <header class="admin-panel__header">
        <div>
          <h2>订单列表</h2>
          <span class="muted-text">{{ loading ? '正在查询' : `共 ${total} 笔订单` }}</span>
        </div>
        <el-tooltip content="刷新订单" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新订单"
            :loading="loading"
            @click="loadOrders"
          />
        </el-tooltip>
      </header>
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="orders"
          row-key="orderId"
          empty-text="暂无符合条件的订单"
        >
          <el-table-column prop="orderNo" label="订单号" min-width="250">
            <template #default="{ row }">
              <span class="order-number">{{ row.orderNo }}</span>
            </template>
          </el-table-column>
          <el-table-column label="消费者" min-width="170">
            <template #default="{ row }">
              <div class="consumer-name">
                <strong>{{ row.consumer }}</strong>
                <small>{{ row.mobile || '未记录手机号' }}</small>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="订单金额" min-width="130" align="right">
            <template #default="{ row }">{{ formatMoney(row.payableAmount) }}</template>
          </el-table-column>
          <el-table-column label="支付状态" width="112">
            <template #default="{ row }">
              <el-tag :type="row.paidAt ? 'success' : 'info'" effect="plain">
                {{ row.paidAt ? '已支付' : '待支付' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="履约状态" min-width="132">
            <template #default="{ row }">
              <span class="fulfillment-label" :class="statusTone(row.status)">
                {{ statusLabel(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="履约方式" width="110">
            <template #default="{ row }">
              {{ Number(row.deliveryMode) === 2 ? '送装一体' : '普通配送' }}
            </template>
          </el-table-column>
          <el-table-column label="下单时间" min-width="178">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="128" fixed="right">
            <template #default="{ row }">
              <div class="inline-actions">
                <el-button link type="primary" :icon="Eye" @click="openDetail(row.orderId)">
                  查看详情
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          background
          layout="total, prev, pager, next"
          :page-size="pageSize"
          :total="total"
          @current-change="loadOrders"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, RefreshCw, RotateCcw, Search } from '@lucide/vue'
import { listAdminOrders } from '@/api/commerce/orders'

const router = useRouter()
const route = useRoute()
const statusOptions = [
  { value: 1, label: '待支付' },
  { value: 2, label: '待履约' },
  { value: 3, label: '取消审核中' },
  { value: 4, label: '已取消' },
  { value: 5, label: '履约中' },
  { value: 6, label: '待确认收货' },
  { value: 7, label: '待安装验收' },
  { value: 8, label: '已完成' },
]
const statusLabels = Object.fromEntries(statusOptions.map((item) => [item.value, item.label]))
const query = reactive({
  keyword: '',
  payStatus: '',
  status: '',
  cancelStatus: '',
  dateRange: [],
})
if (['PAID', 'UNPAID'].includes(String(route.query.payStatus || ''))) {
  query.payStatus = String(route.query.payStatus)
}
if (statusLabels[String(route.query.status || '')]) {
  query.status = Number(route.query.status)
}
if (['REVIEWING', 'CANCELLED'].includes(String(route.query.cancelStatus || ''))) {
  query.cancelStatus = String(route.query.cancelStatus)
}
const orders = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 10
const loading = ref(false)
const pageError = ref('')

function statusLabel(status) {
  return statusLabels[Number(status)] || '状态未知'
}

function statusTone(status) {
  if (Number(status) === 8) return 'success'
  if ([2, 5, 6, 7].includes(Number(status))) return 'progress'
  if ([3, 4].includes(Number(status))) return 'muted'
  return 'pending'
}

function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDateTime(value) {
  return value ? String(value).replace('T', ' ') : '-'
}

async function loadOrders() {
  loading.value = true
  pageError.value = ''
  try {
    const params = {
      pageNum: pageNum.value,
      pageSize,
    }
    if (query.keyword) params.keyword = query.keyword
    if (query.payStatus) params.payStatus = query.payStatus
    if (query.status) params.status = query.status
    if (query.cancelStatus) params.cancelStatus = query.cancelStatus
    if (query.dateRange?.length === 2) {
      params.startDate = query.dateRange[0]
      params.endDate = query.dateRange[1]
    }
    const result = await listAdminOrders(params)
    orders.value = (result.content || []).map((row) => ({
      ...row,
      consumer: row.nickname || row.username || `用户 ${row.userId}`,
      mobile: row.receiverMobile,
    }))
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    orders.value = []
    total.value = 0
    pageError.value = error?.message || '订单列表加载失败'
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  pageNum.value = 1
  loadOrders()
}

function resetFilter() {
  Object.assign(query, {
    keyword: '',
    payStatus: '',
    status: '',
    cancelStatus: '',
    dateRange: [],
  })
  applyFilter()
}

function openDetail(orderId) {
  router.push(`/admin/orders/${orderId}`)
}

onMounted(loadOrders)
</script>

<style scoped>
.order-query-grid {
  display: grid;
  grid-template-columns:
    minmax(240px, 1.35fr) repeat(3, minmax(150px, 0.75fr))
    minmax(260px, 1.2fr) auto;
  gap: 12px;
  align-items: end;
}

.admin-panel__header > div {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.admin-panel__header .muted-text {
  font-size: 11px;
}

.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.table-wrap {
  padding: 0 10px;
  overflow-x: auto;
}

.order-number {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  color: #3f352c;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.consumer-name {
  display: grid;
  gap: 2px;
}

.consumer-name strong {
  color: #2d2318;
  font-size: 12px;
}

.consumer-name small {
  color: #6f6257;
  font-size: 11px;
  white-space: nowrap;
}

.fulfillment-label {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  font-size: 11px;
  white-space: nowrap;
}

.fulfillment-label.pending {
  color: #846100;
  background: #f4eedf;
}

.fulfillment-label.progress {
  color: #7a563d;
  background: #f0ebe6;
}

.fulfillment-label.success {
  color: #2e5040;
  background: #e8f0ec;
}

.fulfillment-label.muted {
  color: #5f544a;
  background: #f0edeb;
}

@media (max-width: 1500px) {
  .order-query-grid {
    grid-template-columns: repeat(3, minmax(180px, 1fr));
  }
}

@media (max-width: 760px) {
  .order-query-grid {
    grid-template-columns: 1fr;
  }

  .query-actions {
    width: 100%;
  }
}
</style>
