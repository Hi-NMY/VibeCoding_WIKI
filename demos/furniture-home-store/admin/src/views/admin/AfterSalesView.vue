<template>
  <div class="page-stack">
    <section class="admin-panel query-panel">
      <div class="admin-panel__body">
        <el-form :model="query" label-position="top" @submit.prevent="applyFilter">
          <div class="after-sale-query-grid">
            <el-form-item label="售后类型">
              <el-select v-model="query.afterSaleType" clearable placeholder="全部类型">
                <el-option label="退货退款" :value="1" />
                <el-option label="免费维修" :value="2" />
              </el-select>
            </el-form-item>
            <el-form-item label="售后状态">
              <el-select v-model="query.status" clearable placeholder="全部状态">
                <el-option
                  v-for="item in statusOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="售后、订单或消费者">
              <el-input
                v-model.trim="query.keyword"
                clearable
                placeholder="请输入编号、商品、用户名或昵称"
                :prefix-icon="Search"
                @keyup.enter="applyFilter"
              />
            </el-form-item>
            <el-form-item label="申请日期">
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
          <h2>售后申请</h2>
          <span class="muted-text">{{ loading ? '正在查询' : `共 ${total} 条记录` }}</span>
        </div>
        <el-tooltip content="刷新售后列表" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新售后列表"
            :loading="loading"
            @click="loadAfterSales"
          />
        </el-tooltip>
      </header>

      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="afterSales"
          row-key="afterSaleId"
          empty-text="暂无符合条件的售后申请"
        >
          <el-table-column label="售后编号" min-width="206">
            <template #default="{ row }">
              <span class="number-cell">{{ row.businessNo || row.afterSaleId }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="orderNo" label="订单号" min-width="226">
            <template #default="{ row }">
              <span class="number-cell">{{ row.orderNo || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="消费者" min-width="152">
            <template #default="{ row }">
              <div class="consumer-cell">
                <strong>{{ consumerName(row) }}</strong>
                <small>{{ row.username || '未记录账号' }}</small>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="商品与售后原因" min-width="282">
            <template #default="{ row }">
              <div class="product-cell">
                <strong :title="row.productName">{{ row.productName || '商品信息缺失' }}</strong>
                <small>{{ row.quantity || 0 }} 件 · {{ reasonLabel(row.reasonCode) }}</small>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="112">
            <template #default="{ row }">
              <el-tag
                :type="Number(row.afterSaleType) === 1 ? 'warning' : 'info'"
                effect="plain"
                class="nowrap"
              >
                {{ typeLabel(row.afterSaleType) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="当前状态" width="130">
            <template #default="{ row }">
              <span class="status-pill" :class="statusTone(row.status)">
                {{ statusLabel(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="退款金额" width="146" align="right">
            <template #default="{ row }">
              <span class="amount-cell">
                {{ Number(row.afterSaleType) === 1 ? formatMoney(row.refundAmount) : '免费维修' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="申请时间" width="178">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="102" fixed="right" align="center">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                :icon="Eye"
                class="nowrap-action"
                @click="openDetail(row.afterSaleId)"
              >
                查看
              </el-button>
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
          @current-change="loadAfterSales"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, RefreshCw, RotateCcw, Search } from '@lucide/vue'
import { listAdminAfterSales } from '@/api/commerce/aftersales'

const router = useRouter()
const route = useRoute()
const statusOptions = [
  { value: 1, label: '待审核' },
  { value: 2, label: '待退回' },
  { value: 3, label: '待确认收货' },
  { value: 4, label: '退款处理中' },
  { value: 5, label: '已完成' },
  { value: 6, label: '已拒绝' },
  { value: 7, label: '待送修' },
  { value: 8, label: '维修中' },
  { value: 9, label: '维修失败' },
  { value: 10, label: '已取消' },
]
const reasonOptions = {
  QUALITY: '商品质量问题',
  DAMAGE: '运输破损或缺少部件',
  SIZE: '尺寸或空间不适配',
  COLOR: '颜色或材质与预期不符',
  FUNCTION: '功能或结构异常',
  DIAGNOSIS: '自助诊断未解决',
  OTHER: '其他原因',
}
const query = reactive({
  afterSaleType: '',
  status: '',
  keyword: '',
  dateRange: [],
})
if ([1, 2].includes(Number(route.query.afterSaleType))) {
  query.afterSaleType = Number(route.query.afterSaleType)
}
if (statusOptions.some((item) => item.value === Number(route.query.status))) {
  query.status = Number(route.query.status)
}
const afterSales = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 10
const loading = ref(false)
const pageError = ref('')

function typeLabel(type) {
  return Number(type) === 1 ? '退货退款' : '免费维修'
}

function statusLabel(status) {
  return statusOptions.find((item) => item.value === Number(status))?.label || '状态未知'
}

function statusTone(status) {
  const value = Number(status)
  if (value === 5) return 'success'
  if ([4, 8].includes(value)) return 'progress'
  if (value === 9) return 'danger'
  if ([6, 10].includes(value)) return 'muted'
  return 'pending'
}

function reasonLabel(reasonCode) {
  return reasonOptions[reasonCode] || '其他原因'
}

function consumerName(row) {
  return row.nickname || row.username || `用户 ${row.userId || '-'}`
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

async function loadAfterSales() {
  loading.value = true
  pageError.value = ''
  try {
    const params = {
      pageNum: pageNum.value,
      pageSize,
    }
    if (query.afterSaleType) params.afterSaleType = query.afterSaleType
    if (query.status) params.status = query.status
    if (query.keyword) params.keyword = query.keyword
    if (query.dateRange?.length === 2) {
      params.startDate = query.dateRange[0]
      params.endDate = query.dateRange[1]
    }
    const result = await listAdminAfterSales(params)
    afterSales.value = result.content || []
    total.value = Number(result.totalSize || 0)
  } catch (error) {
    afterSales.value = []
    total.value = 0
    pageError.value = error?.message || '售后列表加载失败'
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  pageNum.value = 1
  loadAfterSales()
}

function resetFilter() {
  Object.assign(query, {
    afterSaleType: '',
    status: '',
    keyword: '',
    dateRange: [],
  })
  applyFilter()
}

function openDetail(afterSaleId) {
  router.push(`/admin/after-sales/${afterSaleId}`)
}

onMounted(loadAfterSales)
</script>

<style scoped>
.after-sale-query-grid {
  display: grid;
  grid-template-columns:
    minmax(154px, 0.65fr) minmax(154px, 0.65fr)
    minmax(280px, 1.35fr) minmax(270px, 1.1fr) auto;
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

.number-cell {
  display: block;
  overflow: hidden;
  color: #3f352c;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.consumer-cell,
.product-cell {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.consumer-cell strong,
.product-cell strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.consumer-cell small,
.product-cell small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-pill {
  display: inline-flex;
  min-width: 76px;
  min-height: 24px;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  border-radius: 5px;
  font-size: 11px;
  white-space: nowrap;
}

.status-pill.pending {
  color: #846100;
  background: #f4eedf;
}

.status-pill.progress {
  color: #7a563d;
  background: #f0ebe6;
}

.status-pill.success {
  color: #2e5040;
  background: #e8f0ec;
}

.status-pill.danger {
  color: #9c3936;
  background: #f8ece9;
}

.status-pill.muted {
  color: #5f544a;
  background: #f0edeb;
}

.amount-cell,
.nowrap,
.nowrap-action {
  white-space: nowrap;
}

.amount-cell {
  color: #5f4b3c;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1500px) {
  .after-sale-query-grid {
    grid-template-columns: repeat(3, minmax(190px, 1fr));
  }
}

@media (max-width: 760px) {
  .after-sale-query-grid {
    grid-template-columns: 1fr;
  }

  .query-actions {
    width: 100%;
  }
}
</style>
