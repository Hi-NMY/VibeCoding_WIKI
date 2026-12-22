<template>
  <AdminShell
    title="售后管理"
    description="按售后编号、订单号、顾客、类型、状态和时间查询售后申请和退款状态。"
    breadcrumb="交易与售后"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar">
          <div class="admin-query-item is-wide">
            <span>售后单号、订单号或顾客</span>
            <el-input v-model="query.keyword" clearable @keyup.enter="search" />
          </div>
          <div class="admin-query-item">
            <span>售后类型</span>
            <el-select v-model="query.afterSaleType" clearable placeholder="全部">
              <el-option label="仅退款" :value="1" />
              <el-option label="退货退款" :value="2" />
              <el-option label="换货" :value="3" />
            </el-select>
          </div>
          <div class="admin-query-item">
            <span>售后状态</span>
            <el-select v-model="query.status" clearable placeholder="全部">
              <el-option
                v-for="item in statuses"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </div>
        </div>
      </section>
      <section class="admin-card">
        <div class="admin-table-toolbar">
          <span class="admin-muted">共 {{ total }} 条售后记录</span>
          <el-button :loading="loading" @click="load">刷新</el-button>
        </div>
        <el-table v-loading="loading" :data="rows" stripe>
          <el-table-column
            prop="afterSaleNo"
            label="售后编号"
            min-width="220"
            class-name="admin-code-column"
          />
          <el-table-column
            prop="orderNo"
            label="订单号"
            min-width="240"
            class-name="admin-code-column"
          />
          <el-table-column label="顾客" min-width="150">
            <template #default="{ row }">
              {{ row.customerName || '未设置昵称' }}
              <small class="sub-cell">{{ row.customerPhone }}</small>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="110">
            <template #default="{ row }">{{ typeLabel(row.afterSaleType) }}</template>
          </el-table-column>
          <el-table-column prop="reasonName" label="原因" min-width="150" />
          <el-table-column label="退款金额" width="120">
            <template #default="{ row }">¥{{ row.totalRefundAmount }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <AdminStatusTag :status="statusLabel(row.status)" :label="statusLabel(row.status)" />
            </template>
          </el-table-column>
          <el-table-column prop="appliedAt" label="申请时间" min-width="180" />
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-button link type="primary" @click="$router.push(`/after-sales/${row.id}`)">
                查看
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="pagination-row">
          <el-pagination
            v-model:current-page="pageNum"
            v-model:page-size="pageSize"
            background
            layout="total, sizes, prev, pager, next"
            :page-sizes="[10, 20, 50]"
            :total="total"
            @current-change="load"
            @size-change="handleSizeChange"
          />
        </div>
      </section>
    </div>
  </AdminShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getAdminAfterSales } from '@/api/aftersales/afterSales'

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const query = reactive({ keyword: '', afterSaleType: '', status: '' })
const statuses = [
  { value: 1, label: '待审核' },
  { value: 2, label: '已拒绝' },
  { value: 3, label: '待寄回' },
  { value: 4, label: '待收货' },
  { value: 5, label: '待退款' },
  { value: 6, label: '待补发' },
  { value: 7, label: '已补发' },
  { value: 8, label: '已完成' },
  { value: 9, label: '已取消' },
  { value: 10, label: '已关闭' },
]

document.title = '售后管理 · 正式男士正装运营管理'

function typeLabel(type) {
  return { 1: '仅退款', 2: '退货退款', 3: '换货' }[type] || '未知'
}
function statusLabel(status) {
  return statuses.find((item) => item.value === status)?.label || '未知'
}
function errorMessage(error) {
  return error?.response?.data?.message ?? error?.data?.message ?? '请求失败'
}
async function load() {
  try {
    loading.value = true
    const result = await getAdminAfterSales({
      keyword: query.keyword || undefined,
      afterSaleType: query.afterSaleType || undefined,
      status: query.status || undefined,
      pageNum: pageNum.value,
      pageSize: pageSize.value,
    })
    rows.value = result.content
    total.value = Number(result.totalSize)
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    loading.value = false
  }
}
function search() {
  pageNum.value = 1
  load()
}
function reset() {
  Object.assign(query, { keyword: '', afterSaleType: '', status: '' })
  search()
}
function handleSizeChange() {
  pageNum.value = 1
  load()
}
onMounted(load)
</script>

<style scoped>
.sub-cell {
  display: block;
  margin-top: 4px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}
.pagination-row {
  display: flex;
  justify-content: flex-end;
  padding-top: 18px;
}
</style>
