<template>
  <div v-loading="loading" class="page-stack">
    <div class="page-toolbar">
      <p class="page-toolbar__meta">成交额按支付成功金额统计，退款不回溯修改历史成交。</p>
      <div class="page-toolbar__actions">
        <el-radio-group v-model="range" size="small">
          <el-radio-button value="7">近 7 天</el-radio-button>
          <el-radio-button value="30">近 30 天</el-radio-button>
        </el-radio-group>
        <el-tooltip content="刷新数据" placement="bottom">
          <el-button
            :icon="RefreshCw"
            circle
            aria-label="刷新数据"
            :loading="loading"
            @click="loadAnalytics"
          />
        </el-tooltip>
      </div>
    </div>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <section class="metric-grid" aria-label="数据指标">
      <article v-for="item in metrics" :key="item.label" class="metric-card">
        <div class="metric-card__top">
          <span class="metric-card__label">{{ item.label }}</span>
          <span class="metric-card__icon">
            <component :is="item.icon" :size="17" :stroke-width="1.8" />
          </span>
        </div>
        <p class="metric-card__value">{{ item.value }}</p>
        <p class="metric-card__foot">{{ item.detail }}</p>
      </article>
    </section>

    <div class="analytics-main-grid">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>销售趋势</h2>
          <span class="muted-text">{{ range === '7' ? '按日汇总' : '近 30 天按日汇总' }}</span>
        </header>
        <div class="admin-panel__body chart-panel-body">
          <VChart
            v-if="hasSalesData"
            :option="salesOption"
            class="analytics-chart"
            autoresize
          />
          <p v-else class="chart-empty">所选范围内暂无成交数据</p>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>订单状态分布</h2>
          <span class="muted-text">按范围内支付订单</span>
        </header>
        <div class="admin-panel__body chart-panel-body">
          <VChart
            v-if="orderStatusData.length"
            :option="orderStatusOption"
            class="analytics-chart"
            autoresize
          />
          <p v-else class="chart-empty">所选范围内暂无支付订单</p>
        </div>
      </section>
    </div>

    <div class="analytics-bottom-grid">
      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>商品销量排行</h2>
          <span class="muted-text">已支付数量扣除已完成退货</span>
        </header>
        <div class="table-wrap">
          <el-table
            :data="analytics?.productSalesRanking || []"
            row-key="productId"
            empty-text="所选范围内暂无有效销量"
          >
            <el-table-column prop="rank" label="排名" width="70" align="center" />
            <el-table-column prop="productName" label="商品" min-width="230">
              <template #default="{ row }">
                <span class="product-name">{{ row.productName }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="categoryName" label="分类" min-width="126" />
            <el-table-column prop="salesQuantity" label="销量" width="90" align="right" />
            <el-table-column label="成交额" width="142" align="right">
              <template #default="{ row }">{{ formatMoney(row.salesAmount) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </section>

      <section class="admin-panel">
        <header class="admin-panel__header">
          <h2>售后结构</h2>
          <span class="muted-text">按申请类型与结果</span>
        </header>
        <div class="admin-panel__body after-sale-summary">
          <div v-for="item in afterSaleRows" :key="item.afterSaleType" class="after-sale-row">
            <span class="after-sale-heading">
              <span class="after-sale-dot" :class="item.tone"></span>
              <span>{{ item.label }}</span>
            </span>
            <span class="after-sale-count">{{ item.totalCount }} 单</span>
            <span class="after-sale-bar">
              <span :style="{ width: `${item.percent}%` }" :class="item.tone"></span>
            </span>
            <span class="after-sale-rate">{{ item.percent }}%</span>
          </div>
          <div class="after-sale-result">
            <div>
              <span>维修完成占比</span>
              <strong>{{ formatRate(analytics?.repairCompletionRate) }}</strong>
            </div>
            <div>
              <span>退货退款完成占比</span>
              <strong>{{ formatRate(analytics?.returnCompletionRate) }}</strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  Banknote,
  BarChart3,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from '@lucide/vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { getAdminAnalytics } from '@/api/operations/analytics'

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

const range = ref('7')
const analytics = ref(null)
const loading = ref(false)
const pageError = ref('')

const metrics = computed(() => [
  {
    label: '成交额',
    value: formatMoney(analytics.value?.totalRevenue),
    detail: `近 ${analytics.value?.rangeDays || range.value} 天支付成功金额`,
    icon: Banknote,
  },
  {
    label: '支付订单',
    value: String(analytics.value?.paidOrderCount || 0),
    detail: '所选范围内支付成功订单数',
    icon: ShoppingBag,
  },
  {
    label: '客单价',
    value: formatMoney(analytics.value?.averageOrderValue),
    detail: '成交额除以支付订单数',
    icon: BarChart3,
  },
  {
    label: '售后申请',
    value: String(analytics.value?.afterSaleCount || 0),
    detail: '所选范围内新建售后申请',
    icon: RotateCcw,
  },
])

const orderStatusData = computed(() =>
  (analytics.value?.orderStatusDistribution || [])
    .filter((item) => Number(item.orderCount) > 0)
    .map((item) => ({
      value: Number(item.orderCount),
      name: item.label,
    })),
)

const afterSaleRows = computed(() =>
  (analytics.value?.afterSaleTypeStats || []).map((item) => ({
    ...item,
    percent: Number(item.percent || 0),
    tone: Number(item.afterSaleType) === 1 ? 'return' : 'repair',
  })),
)

const salesOption = computed(() => {
  const points = analytics.value?.salesTrend || []
  return {
    animationDuration: 450,
    grid: { top: 22, right: 18, bottom: 32, left: 72 },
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
      axisLabel: {
        color: '#8b7f74',
        fontSize: 11,
        interval: range.value === '30' ? 2 : 0,
      },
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
        smooth: 0.35,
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

const hasSalesData = computed(() => Number(analytics.value?.totalRevenue || 0) > 0)

const orderStatusOption = computed(() => ({
  animationDuration: 450,
  color: ['#7a563d', '#846100', '#3f6a55', '#9c3936', '#5f544a', '#b48a67', '#6e7c67', '#2d2318'],
  tooltip: {
    trigger: 'item',
    backgroundColor: '#2d2318',
    borderWidth: 0,
    textStyle: { color: '#fbf8f4', fontSize: 12 },
  },
  legend: {
    bottom: 2,
    left: 'center',
    itemWidth: 8,
    itemHeight: 8,
    textStyle: { color: '#756a60', fontSize: 11 },
  },
  series: [
    {
      type: 'pie',
      radius: ['48%', '70%'],
      center: ['50%', '42%'],
      itemStyle: { borderColor: '#fbf8f4', borderWidth: 3 },
      label: { show: false },
      data: orderStatusData.value,
    },
  ],
}))

function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatRate(value) {
  return `${Number(value || 0).toFixed(1)}%`
}

async function loadAnalytics() {
  loading.value = true
  pageError.value = ''
  try {
    analytics.value = await getAdminAnalytics(Number(range.value))
  } catch (error) {
    analytics.value = null
    pageError.value = error?.message || '数据监控加载失败'
  } finally {
    loading.value = false
  }
}

watch(range, loadAnalytics, { immediate: true })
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

.metric-card__foot {
  color: #776a5f;
}

.analytics-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(340px, 0.85fr);
  gap: 16px;
}

.chart-panel-body {
  height: 342px;
  padding-bottom: 10px;
}

.analytics-chart {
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

.analytics-bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(360px, 0.8fr);
  gap: 16px;
}

.table-wrap {
  padding: 0 10px 10px;
  overflow-x: auto;
}

.product-name {
  display: block;
  overflow: hidden;
  color: #2d2318;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.after-sale-summary {
  display: grid;
  gap: 20px;
}

.after-sale-row {
  display: grid;
  grid-template-columns: 112px 56px minmax(100px, 1fr) 46px;
  align-items: center;
  gap: 10px;
}

.after-sale-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #51463c;
  font-size: 12px;
}

.after-sale-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #7a563d;
}

.after-sale-dot.repair {
  background: #3f6a55;
}

.after-sale-count,
.after-sale-rate {
  color: #6b5e53;
  font-size: 12px;
}

.after-sale-rate {
  text-align: right;
}

.after-sale-bar {
  height: 7px;
  overflow: hidden;
  border-radius: 4px;
  background: #efe8e0;
}

.after-sale-bar > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #7a563d;
}

.after-sale-bar > span.repair {
  background: #3f6a55;
}

.after-sale-result {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 4px;
  padding-top: 18px;
  border-top: 1px solid #ece5de;
}

.after-sale-result > div {
  padding: 14px;
  border-radius: 7px;
  background: #f4f0ec;
}

.after-sale-result span {
  display: block;
  color: #675b50;
  font-size: 11px;
}

.after-sale-result strong {
  display: block;
  margin-top: 5px;
  color: #2d2318;
  font-size: 22px;
  font-weight: 590;
}

@media (max-width: 1180px) {
  .analytics-main-grid,
  .analytics-bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .chart-panel-body {
    height: 270px;
    padding-inline: 8px;
  }

  .after-sale-row {
    grid-template-columns: 100px 50px minmax(70px, 1fr) 40px;
    gap: 6px;
  }

  .after-sale-result {
    grid-template-columns: 1fr;
  }
}
</style>
