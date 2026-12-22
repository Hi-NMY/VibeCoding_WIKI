<template>
  <AdminShell
    title="数据监控"
    description="按时间范围查看支付、退款、订单、商品访问、售后和低库存数据。"
    breadcrumb="数据监控"
  >
    <div class="admin-page">
      <section class="admin-card dashboard-filter">
        <div class="admin-query-bar">
          <div class="admin-query-item">
            <span>开始日期</span
            ><el-date-picker v-model="range[0]" type="date" placeholder="开始日期" />
          </div>
          <div class="admin-query-item">
            <span>结束日期</span
            ><el-date-picker v-model="range[1]" type="date" placeholder="结束日期" />
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" :loading="loading" @click="loadDashboard">查询</el-button
            ><el-button @click="resetRange">重置</el-button>
          </div>
        </div>
      </section>

      <div class="dashboard-metrics">
        <AdminStatCard
          label="支付订单"
          :value="dashboardMetrics.paidOrders"
          note="支付成功时间归属"
          :icon="ShoppingBag"
        />
        <AdminStatCard
          label="支付金额"
          :value="`¥${dashboardMetrics.paidAmount.toLocaleString()}`"
          note="仅统计支付成功"
          tone="success"
          :icon="CircleDollarSign"
        />
        <AdminStatCard
          label="退款金额"
          :value="`¥${dashboardMetrics.refundAmount.toLocaleString()}`"
          note="退款成功时间归属"
          tone="danger"
          :icon="RotateCcw"
        />
        <AdminStatCard
          label="商品访问"
          :value="dashboardMetrics.productVisits.toLocaleString()"
          note="自然日累计"
          tone="warning"
          :icon="Eye"
        />
      </div>

      <div class="dashboard-metrics secondary">
        <AdminStatCard
          label="支付销量"
          :value="dashboardMetrics.paymentQuantity"
          note="件数"
          :icon="PackageSearch"
        />
        <AdminStatCard
          label="净收款"
          :value="`¥${dashboardMetrics.netReceipt.toLocaleString()}`"
          note="支付金额减退款"
          tone="success"
          :icon="WalletCards"
        />
        <AdminStatCard
          label="低库存"
          :value="dashboardMetrics.lowStock"
          note="按 SKU 自身阈值"
          tone="warning"
          :icon="PackageSearch"
        />
        <AdminStatCard
          label="待处理售后"
          :value="dashboardMetrics.pendingAfterSale"
          note="当前未结束状态"
          tone="danger"
          :icon="RotateCcw"
        />
      </div>

      <div class="dashboard-chart-grid">
        <section class="admin-card chart-wide">
          <div class="admin-card-header">
            <div>
              <h2>支付与退款趋势</h2>
              <p>按 Asia/Shanghai 自然日统计</p>
            </div>
          </div>
          <AdminChart
            type="line"
            :data="salesTrend"
          />
        </section>
        <section class="admin-card">
          <div class="admin-card-header"><h2>订单状态分布</h2></div>
          <AdminChart type="pie" :data="orderStatusDistribution" compact />
        </section>
      </div>

      <div class="dashboard-bottom-grid">
        <section class="admin-card">
          <div class="admin-card-header">
            <h2>售后状态分布</h2>
            <span>当前业务状态</span>
          </div>
          <AdminChart type="pie" :data="afterSaleStatusDistribution" compact />
        </section>
        <section class="admin-card">
          <div class="admin-card-header">
            <h2>商品销量排行</h2>
            <span>支付成功订单口径</span>
          </div>
          <el-table :data="salesRanking" size="small">
            <el-table-column type="index" label="排名" width="64" />
            <el-table-column prop="name" label="商品" min-width="210" />
            <el-table-column prop="quantity" label="支付销量" width="110" />
            <el-table-column prop="amount" label="支付金额" width="130" />
          </el-table>
        </section>
        <section class="admin-card">
          <div class="admin-card-header">
            <h2>低库存 SKU</h2>
            <router-link to="/inventory">查看库存</router-link>
          </div>
          <el-table :data="inventoryRows" size="small">
            <el-table-column prop="name" label="SKU" min-width="240" />
            <el-table-column prop="stock" label="库存" width="80" />
            <el-table-column label="状态" width="90"
              ><template #default="{ row }"
                ><AdminStatusTag status="低库存" label="低库存" /></template
            ></el-table-column>
          </el-table>
        </section>
      </div>
    </div>
  </AdminShell>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import {
  CircleDollarSign,
  Eye,
  PackageSearch,
  RotateCcw,
  ShoppingBag,
  WalletCards,
} from '@lucide/vue'

import AdminChart from '@/components/admin/AdminChart.vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDashboard } from '@/api/analytics/dashboard'

const today = new Date()
const weekAgo = new Date()
weekAgo.setDate(today.getDate() - 6)
const range = ref([weekAgo, today])
const loading = ref(false)
const dashboardMetrics = ref({
  paidOrders: 0,
  paidAmount: 0,
  refundAmount: 0,
  productVisits: 0,
  paymentQuantity: 0,
  netReceipt: 0,
  lowStock: 0,
  pendingAfterSale: 0,
})
const salesTrend = ref([])
const orderStatusDistribution = ref([])
const afterSaleStatusDistribution = ref([])
const salesRanking = ref([])
const inventoryRows = ref([])

document.title = '数据监控 · 正式男士正装运营管理'
onMounted(loadDashboard)

function resetRange() {
  range.value = [weekAgo, today]
  loadDashboard()
}

async function loadDashboard() {
  if (!range.value?.[0] || !range.value?.[1]) {
    ElMessage.warning('请选择完整时间范围')
    return
  }
  loading.value = true
  try {
    const data = await getDashboard({
      startTime: `${formatDate(range.value[0])} 00:00:00`,
      endTime: `${formatDate(range.value[1])} 23:59:59`,
    })
    dashboardMetrics.value = {
      paidOrders: Number(data.paymentOrderCount || 0),
      paidAmount: Number(data.paymentAmount || 0),
      refundAmount: Number(data.refundAmount || 0),
      productVisits: Number(data.productVisitCount || 0),
      paymentQuantity: Number(data.paymentQuantity || 0),
      netReceipt: Number(data.netReceiptAmount || 0),
      lowStock: Number(data.lowStockCount || 0),
      pendingAfterSale: Number(data.pendingAfterSaleCount || 0),
    }
    salesTrend.value = (data.trend || []).map((item) => ({
      date: item.statDate,
      value: Number(item.paymentAmount || 0),
      secondaryValue: Number(item.refundAmount || 0),
    }))
    orderStatusDistribution.value = (data.orderStatuses || []).map((item) => ({
      name: orderStatusLabel(item.label),
      value: item.count,
    }))
    afterSaleStatusDistribution.value = (data.afterSaleStatuses || []).map((item) => ({
      name: afterSaleStatusLabel(item.label),
      value: item.count,
    }))
    salesRanking.value = (data.productRanking || []).map((item) => ({
      name: item.label,
      quantity: item.count,
      amount: `¥${Number(item.amount || 0).toFixed(2)}`,
    }))
    inventoryRows.value = (data.lowStockList || []).map((item) => ({
      name: item.label,
      stock: item.count,
    }))
  } catch (error) {
    ElMessage.error(error?.message || '经营数据加载失败')
  } finally {
    loading.value = false
  }
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function orderStatusLabel(value) {
  return (
    {
      1: '待支付',
      2: '待发货',
      3: '已发货',
      4: '已完成',
      5: '已取消',
    }[value] || value
  )
}

function afterSaleStatusLabel(value) {
  return (
    {
      1: '待审核',
      2: '已拒绝',
      3: '待寄回',
      4: '待收货',
      5: '待退款',
      6: '待补发',
      7: '已补发',
      8: '已完成',
      9: '已取消',
      10: '已关闭',
    }[value] || value
  )
}
</script>

<style scoped>
.dashboard-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.dashboard-metrics.secondary {
  margin-top: 16px;
}

.dashboard-chart-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 16px;
}

.dashboard-bottom-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.admin-card-header a {
  color: var(--el-color-primary);
  font-size: 12px;
  text-decoration: none;
}

@media (max-width: 1200px) {
  .dashboard-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dashboard-chart-grid,
  .dashboard-bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>
