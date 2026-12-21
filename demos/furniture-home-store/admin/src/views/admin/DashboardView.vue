<template>
  <div v-loading="loading" class="page-stack">
    <div class="page-toolbar">
      <p class="page-toolbar__meta">{{ todayLabel }}，以下指标来自当前业务数据。</p>
      <div class="page-toolbar__actions">
        <el-tooltip content="刷新工作台" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新工作台"
            :loading="loading"
            @click="loadDashboard"
          />
        </el-tooltip>
      </div>
    </div>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <section class="metric-grid" aria-label="今日经营指标">
      <article v-for="item in metrics" :key="item.label" class="metric-card">
        <div class="metric-card__top">
          <span class="metric-card__label">{{ item.label }}</span>
          <span class="metric-card__icon">
            <component :is="item.icon" :size="17" :stroke-width="1.8" />
          </span>
        </div>
        <p class="metric-card__value">{{ item.value }}</p>
        <p class="metric-card__foot" :class="item.toneClass">{{ item.detail }}</p>
      </article>
    </section>

    <section class="todo-strip" aria-label="经营待办">
      <button
        v-for="item in todos"
        :key="item.label"
        type="button"
        class="todo-item"
        @click="navigateTo(item.to)"
      >
        <span class="todo-icon">
          <component :is="item.icon" :size="17" :stroke-width="1.8" />
        </span>
        <span class="todo-copy">
          <strong>{{ item.count }}</strong>
          <small>{{ item.label }}</small>
        </span>
        <ArrowUpRight :size="14" class="todo-arrow" />
      </button>
    </section>

    <div class="dashboard-main-grid">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>近 7 天成交趋势</h2>
          <router-link class="admin-panel__link" to="/admin/analytics">
            查看数据监控
            <ArrowUpRight :size="13" />
          </router-link>
        </header>
        <div class="admin-panel__body chart-body">
          <VChart v-if="hasSalesData" class="sales-chart" :option="salesChartOption" autoresize />
          <p v-else class="chart-empty">近 7 天暂无成交数据</p>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>经营待办</h2>
          <span class="muted-text">建议优先处理</span>
        </header>
        <div class="admin-panel__body todo-list">
          <button
            v-for="item in priorityTasks"
            :key="item.label"
            type="button"
            class="priority-row"
            @click="navigateTo(item.to)"
          >
            <span class="priority-dot" :class="`is-${item.tone}`"></span>
            <span class="priority-copy">
              <strong>{{ item.label }}</strong>
              <small>{{ item.note }}</small>
            </span>
            <span class="priority-count">{{ item.count }}</span>
            <ChevronRight :size="14" class="priority-arrow" />
          </button>
        </div>
      </section>
    </div>

    <div class="dashboard-bottom-grid">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>最近订单</h2>
          <router-link class="admin-panel__link" to="/admin/orders">
            全部订单
            <ArrowUpRight :size="13" />
          </router-link>
        </header>
        <div class="table-wrap">
          <el-table
            :data="dashboard?.recentOrders || []"
            row-key="orderId"
            empty-text="暂无订单"
          >
            <el-table-column prop="orderNo" label="订单号" min-width="232">
              <template #default="{ row }">
                <span class="number-cell">{{ row.orderNo }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="consumer" label="消费者" min-width="128" />
            <el-table-column label="金额" width="128" align="right">
              <template #default="{ row }">{{ formatMoney(row.amount) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="118">
              <template #default="{ row }">
                <span class="status-label" :class="orderStatusTone(row.status)">
                  {{ orderStatusLabel(row.status) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="下单时间" width="178">
              <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="94" fixed="right" align="center">
              <template #default="{ row }">
                <el-button link type="primary" @click="openOrderDetail(row.orderId)">
                  查看
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>售后动态</h2>
          <router-link class="admin-panel__link" to="/admin/after-sales">
            售后服务
            <ArrowUpRight :size="13" />
          </router-link>
        </header>
        <div class="admin-panel__body">
          <ol v-if="dashboard?.recentActivities?.length" class="activity-list">
            <li
              v-for="item in dashboard.recentActivities"
              :key="`${item.afterSaleId}-${item.status}-${item.createdAt}`"
            >
              <button type="button" class="activity-button" @click="openAfterSale(item.afterSaleId)">
                <span class="activity-icon" :class="item.tone">
                  <RotateCcw :size="16" />
                </span>
                <span class="activity-copy">
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.productName }} · {{ item.quantity }} 件</small>
                </span>
                <time>{{ formatTime(item.createdAt) }}</time>
              </button>
            </li>
          </ol>
          <p v-else class="empty-dashboard">暂无售后动态</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowUpRight,
  Banknote,
  ChevronRight,
  ClipboardList,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  TriangleAlert,
} from '@lucide/vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { getAdminDashboard } from '@/api/operations/dashboard'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

const router = useRouter()
const dashboard = ref(null)
const loading = ref(false)
const pageError = ref('')
const todayLabel = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long',
}).format(new Date())

const metrics = computed(() => [
  {
    label: '今日订单',
    value: String(dashboard.value?.todayOrderCount || 0),
    detail: '今日新建订单数',
    icon: ShoppingBag,
    toneClass: 'metric-card__positive',
  },
  {
    label: '今日成交额',
    value: formatMoney(dashboard.value?.todayRevenue),
    detail: '按支付成功金额统计',
    icon: Banknote,
    toneClass: 'metric-card__positive',
  },
  {
    label: '待安排履约',
    value: String(dashboard.value?.pendingFulfillmentCount || 0),
    detail: '等待预约的已支付订单',
    icon: PackageCheck,
    toneClass: 'metric-card__warning',
  },
  {
    label: '低库存 SKU',
    value: String(dashboard.value?.lowStockCount || 0),
    detail: '可用库存低于预警阈值',
    icon: TriangleAlert,
    toneClass: 'metric-card__warning',
  },
])

const todos = computed(() => [
  {
    label: '待安排履约',
    count: dashboard.value?.pendingFulfillmentCount || 0,
    icon: PackageCheck,
    to: '/admin/orders?status=2',
  },
  {
    label: '取消待审核',
    count: dashboard.value?.cancelReviewCount || 0,
    icon: ClipboardList,
    to: '/admin/orders?cancelStatus=REVIEWING',
  },
  {
    label: '售后待审核',
    count: dashboard.value?.afterSaleReviewCount || 0,
    icon: RotateCcw,
    to: '/admin/after-sales?status=1',
  },
  {
    label: '待退款',
    count: dashboard.value?.pendingRefundCount || 0,
    icon: Banknote,
    to: '/admin/after-sales?status=4',
  },
  {
    label: '低库存',
    count: dashboard.value?.lowStockCount || 0,
    icon: TriangleAlert,
    to: '/admin/inventory?lowStockOnly=1',
  },
])

const priorityTasks = computed(() => [
  {
    label: '履约安排',
    note: '已支付订单等待预约',
    count: `${dashboard.value?.pendingFulfillmentCount || 0} 单`,
    tone: 'pending',
    to: '/admin/orders?status=2',
  },
  {
    label: '取消审核',
    note: '消费者提交取消申请',
    count: `${dashboard.value?.cancelReviewCount || 0} 单`,
    tone: 'warning',
    to: '/admin/orders?cancelStatus=REVIEWING',
  },
  {
    label: '售后审核',
    note: '退货退款与维修申请',
    count: `${dashboard.value?.afterSaleReviewCount || 0} 单`,
    tone: 'warning',
    to: '/admin/after-sales?status=1',
  },
  {
    label: '退款处理',
    note: '已确认收货等待退款',
    count: `${dashboard.value?.pendingRefundCount || 0} 单`,
    tone: 'danger',
    to: '/admin/after-sales?status=4',
  },
  {
    label: '库存补充',
    note: '可用库存低于阈值',
    count: `${dashboard.value?.lowStockCount || 0} SKU`,
    tone: 'pending',
    to: '/admin/inventory?lowStockOnly=1',
  },
])

const salesChartOption = computed(() => {
  const points = dashboard.value?.salesTrend || []
  return {
    animationDuration: 500,
    grid: { top: 16, right: 14, bottom: 28, left: 70 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#2d2318',
      borderWidth: 0,
      textStyle: { color: '#fbf8f4', fontSize: 12 },
      valueFormatter: (value) => formatMoney(value),
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map((item) => item.label),
      axisLine: { lineStyle: { color: '#ddd3c9' } },
      axisTick: { show: false },
      axisLabel: { color: '#8b7f74', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#eee7df' } },
      axisLabel: {
        color: '#8b7f74',
        fontSize: 11,
        formatter: (value) => (Number(value) >= 10000 ? `¥${value / 10000}万` : `¥${value}`),
      },
    },
    series: [
      {
        name: '成交额',
        type: 'line',
        smooth: 0.36,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        data: points.map((item) => Number(item.amount || 0)),
        lineStyle: { width: 2, color: '#7a563d' },
        itemStyle: { color: '#7a563d' },
        areaStyle: { color: 'rgba(122, 86, 61, 0.08)' },
      },
    ],
  }
})

const hasSalesData = computed(() =>
  (dashboard.value?.salesTrend || []).some((point) => Number(point.amount || 0) > 0),
)

const orderStatusLabels = {
  1: '待支付',
  2: '待履约',
  3: '取消审核中',
  4: '已取消',
  5: '履约中',
  6: '待确认收货',
  7: '待安装验收',
  8: '已完成',
}

function orderStatusLabel(status) {
  return orderStatusLabels[Number(status)] || '状态未知'
}

function orderStatusTone(status) {
  const value = Number(status)
  if (value === 8) return 'is-success'
  if ([2, 5, 6, 7].includes(value)) return 'is-pending'
  return 'is-muted'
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

function formatTime(value) {
  const text = formatDateTime(value)
  return text === '-' ? text : text.slice(11, 16)
}

async function loadDashboard() {
  loading.value = true
  pageError.value = ''
  try {
    dashboard.value = await getAdminDashboard()
  } catch (error) {
    dashboard.value = null
    pageError.value = error?.message || '工作台数据加载失败'
  } finally {
    loading.value = false
  }
}

function navigateTo(path) {
  router.push(path)
}

function openOrderDetail(orderId) {
  router.push(`/admin/orders/${orderId}`)
}

function openAfterSale(afterSaleId) {
  router.push(`/admin/after-sales/${afterSaleId}`)
}

onMounted(loadDashboard)
</script>

<style scoped>
.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.todo-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  border: 0;
  border-radius: 0;
  background: #fbf8f4;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 70px;
  padding: 14px 18px;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.todo-item + .todo-item {
  border-left: 1px solid #ece5de;
}

.todo-item:hover {
  background: #f7f2ed;
}

.todo-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  color: #7a563d;
}

.todo-copy {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 7px;
}

.todo-copy strong {
  color: #2d2318;
  font-size: 20px;
  font-weight: 680;
}

.todo-copy small {
  overflow: hidden;
  color: #675b50;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-arrow,
.priority-arrow {
  flex: 0 0 auto;
  margin-left: auto;
  color: #9a8c7f;
}

.dashboard-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.75fr) minmax(320px, 0.8fr);
  gap: 16px;
}

.chart-body {
  height: 292px;
  padding-bottom: 10px;
}

.sales-chart {
  width: 100%;
  height: 100%;
}

.chart-empty {
  display: grid;
  height: 100%;
  margin: 0;
  place-items: center;
  color: #8b7f74;
  font-size: 12px;
}

.todo-list {
  display: grid;
  gap: 2px;
  padding-block: 8px;
}

.priority-row {
  display: flex;
  min-height: 50px;
  align-items: center;
  gap: 11px;
  padding: 8px 10px;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
}

.priority-row:hover {
  background: #f7f2ed;
}

.priority-dot {
  flex: 0 0 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #7a563d;
}

.priority-dot.is-warning {
  background: #846100;
}

.priority-dot.is-danger {
  background: #9c3936;
}

.priority-copy {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.priority-copy strong {
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
}

.priority-copy small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.priority-count {
  margin-left: auto;
  color: #5c4f44;
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}

.dashboard-bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(340px, 0.85fr);
  gap: 16px;
}

.table-wrap {
  padding: 0 10px 10px;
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

.status-label {
  display: inline-flex;
  min-height: 23px;
  align-items: center;
  padding: 0 8px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.status-label.is-pending {
  color: #846100;
  background: #f4eedf;
}

.status-label.is-success {
  color: #2e5040;
  background: #e8f0ec;
}

.status-label.is-muted {
  color: #5f544a;
  background: #f0edeb;
}

.activity-list {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.activity-list li + li {
  border-top: 1px solid #f0e9e2;
}

.activity-button {
  display: flex;
  width: 100%;
  min-height: 50px;
  align-items: center;
  gap: 10px;
  padding: 8px 4px;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.activity-button:hover {
  background: #faf6f2;
}

.activity-icon {
  display: inline-grid;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 7px;
}

.activity-icon.pending {
  color: #846100;
  background: #f4eedf;
}

.activity-icon.warning {
  color: #846100;
  background: #f4eedf;
}

.activity-icon.success {
  color: #2e5040;
  background: #e8f0ec;
}

.activity-icon.danger {
  color: #9c3936;
  background: #f5e8e7;
}

.activity-copy {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.activity-copy strong {
  color: #2d2318;
  font-size: 12px;
  font-weight: 600;
}

.activity-copy small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-button time {
  margin-left: auto;
  color: #6f6257;
  font-size: 11px;
  white-space: nowrap;
}

.empty-dashboard {
  margin: 0;
  padding: 26px 0;
  color: #776a5f;
  font-size: 12px;
  text-align: center;
}

@media (max-width: 1320px) {
  .todo-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .todo-item:nth-child(4) {
    border-top: 1px solid #ece5de;
    border-left: 0;
  }

  .todo-item:nth-child(5) {
    border-top: 1px solid #ece5de;
  }
}

@media (max-width: 1180px) {
  .dashboard-main-grid,
  .dashboard-bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .todo-strip {
    grid-template-columns: 1fr;
  }

  .todo-item + .todo-item {
    border-top: 1px solid #ece5de;
    border-left: 0;
  }

  .chart-body {
    height: 250px;
    padding-inline: 8px;
  }
}
</style>
