<script setup>
import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components'
import { getAdminAnalytics } from '@/api/analytics/business'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

const period = ref('7d')
const analytics = ref(null)
const loading = ref(false)

const periodSummary = computed(() => {
  const summary = analytics.value?.summary || {}
  return {
    revenue: formatMoney(summary.netAmount),
    paidOrders: Number(summary.paidOrders || 0).toLocaleString('zh-CN'),
    refundAmount: formatMoney(summary.refundAmount),
  }
})

const trendRows = computed(() => analytics.value?.trend || [])
const trendLabels = computed(() =>
  trendRows.value.map((item) => dayjs(item.date).format('MM-DD')),
)
const trendData = computed(() =>
  trendRows.value.map((item) => Number(item.netAmount || 0)),
)

const trendOption = computed(() => ({
  color: ['#FF7A59'],
  grid: { left: 16, right: 18, top: 22, bottom: 10, containLabel: true },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#263238',
    borderWidth: 0,
    textStyle: { color: '#ffffff' },
    valueFormatter: (value) => `¥${Number(value).toLocaleString('zh-CN')}`,
  },
  xAxis: {
    type: 'category',
    data: trendLabels.value,
    boundaryGap: false,
    axisLine: { lineStyle: { color: '#dfe6e4' } },
    axisTick: { show: false },
    axisLabel: { color: '#66777e', fontSize: 11 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: '#edf1ef' } },
    axisLabel: {
      color: '#66777e',
      fontSize: 11,
      formatter: (value) => `${value / 1000}k`,
    },
  },
  series: [
    {
      name: '成交额',
      type: 'line',
      smooth: 0.35,
      symbol: 'circle',
      symbolSize: 6,
      data: trendData.value,
      lineStyle: { width: 3 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(255,122,89,.26)' },
            { offset: 1, color: 'rgba(255,122,89,.02)' },
          ],
        },
      },
    },
  ],
}))

const orderStatusOption = computed(() => ({
  color: ['#FF7A59', '#FFC857', '#4ECDC4', '#72858D', '#D95545'],
  tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 单 · {d}%' },
  legend: {
    bottom: 0,
    left: 'center',
    textStyle: { color: '#66777e', fontSize: 11 },
  },
  series: [
    {
      type: 'pie',
      radius: ['47%', '70%'],
      center: ['50%', '43%'],
      label: { show: false },
      itemStyle: { borderColor: '#ffffff', borderWidth: 3 },
      data: (analytics.value?.orderStatusDistribution || [])
        .filter((item) => Number(item.total) > 0)
        .map((item) => ({ name: item.statusLabel, value: Number(item.total) })),
    },
  ],
}))

const productRanking = computed(() =>
  (analytics.value?.productRanking || []).map((item) => ({
    name: item.productName,
    value: Number(item.netSalesCount || 0),
  })),
)

const productRankingOption = computed(() => ({
  color: ['#4ECDC4'],
  grid: { left: 10, right: 26, top: 10, bottom: 10, containLabel: true },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: '#edf1ef' } },
    axisLabel: { color: '#66777e' },
  },
  yAxis: {
    type: 'category',
    inverse: true,
    data: productRanking.value.map((item) => item.name),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: '#43545d', fontSize: 12 },
  },
  series: [
    {
      type: 'bar',
      barWidth: 14,
      data: productRanking.value.map((item) => item.value),
      itemStyle: { borderRadius: [0, 7, 7, 0] },
      label: {
        show: true,
        position: 'right',
        color: '#43545d',
        fontSize: 11,
      },
    },
  ],
}))

const petSalesOption = computed(() => ({
  color: ['#FF7A59', '#FFC857', '#4ECDC4', '#8396A0', '#D7A7C7'],
  tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 件 · {d}%' },
  legend: {
    orient: 'vertical',
    right: 12,
    top: 'center',
    textStyle: { color: '#66777e', fontSize: 11 },
  },
  series: [
    {
      type: 'pie',
      radius: ['0%', '62%'],
      center: ['38%', '50%'],
      label: { show: false },
      itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
      data: (analytics.value?.petTypeSalesDistribution || [])
        .filter((item) => Number(item.salesCount) > 0)
        .map((item) => ({ name: item.petTypeLabel, value: Number(item.salesCount) })),
    },
  ],
}))

function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

async function loadAnalytics() {
  loading.value = true
  try {
    analytics.value = await getAdminAnalytics(period.value === '7d' ? 7 : 30)
  } catch (error) {
    ElMessage.error(error?.message || '经营数据加载失败')
  } finally {
    loading.value = false
  }
}

watch(period, loadAnalytics, { immediate: true })
</script>

<template>
  <div v-loading="loading" class="analytics-page">
    <section class="summary-grid">
      <article>
        <span>成交额</span>
        <strong>{{ periodSummary.revenue }}</strong>
      </article>
      <article>
        <span>已支付订单</span>
        <strong>{{ periodSummary.paidOrders }}</strong>
      </article>
      <article>
        <span>退款金额</span>
        <strong>{{ periodSummary.refundAmount }}</strong>
      </article>
    </section>

    <section class="chart-panel trend-panel">
      <header>
        <div>
          <h2>成交趋势</h2>
          <span>{{ period === '7d' ? '近 7 天' : '近 30 天' }}实际支付金额</span>
        </div>
        <div class="trend-head-actions">
          <strong>{{ periodSummary.revenue }}</strong>
          <el-radio-group v-model="period" size="small">
            <el-radio-button value="7d">近 7 天</el-radio-button>
            <el-radio-button value="30d">近 30 天</el-radio-button>
          </el-radio-group>
        </div>
      </header>
      <VChart class="chart chart-trend" :option="trendOption" autoresize />
    </section>

    <div class="chart-grid">
      <section class="chart-panel">
        <header>
          <div>
            <h2>订单状态分布</h2>
            <span>当前订单状态占比</span>
          </div>
        </header>
        <VChart class="chart chart-donut" :option="orderStatusOption" autoresize />
      </section>

      <section class="chart-panel">
        <header>
          <div>
            <h2>商品净销量排行</h2>
            <span>扣除成功退款后的销售量</span>
          </div>
        </header>
        <VChart
          v-if="productRanking.length"
          class="chart chart-donut"
          :option="productRankingOption"
          autoresize
        />
        <el-empty v-else class="chart chart-donut" description="暂无净销量数据" />
      </section>

      <section class="chart-panel">
        <header>
          <div>
            <h2>宠物类型销量分布</h2>
            <span>商品销量按宠物类型统计</span>
          </div>
        </header>
        <VChart class="chart chart-donut" :option="petSalesOption" autoresize />
      </section>
    </div>
  </div>
</template>

<style scoped>
.analytics-page {
  display: grid;
  gap: 18px;
}

.summary-grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.summary-grid article {
  background: #ffffff;
  border-radius: 10px;
  padding: 18px 20px;
}

.summary-grid span {
  color: var(--admin-text-secondary);
  display: block;
  font-size: 12px;
}

.summary-grid strong {
  display: block;
  font-size: 26px;
  margin-top: 7px;
}

.chart-panel {
  background: #ffffff;
  border-radius: 10px;
  min-width: 0;
  padding: 20px;
}

.chart-panel header {
  align-items: flex-start;
  display: flex;
  justify-content: space-between;
}

.chart-panel h2 {
  font-size: 16px;
  margin: 0;
}

.chart-panel header span {
  color: var(--admin-text-secondary);
  display: block;
  font-size: 11px;
  margin-top: 4px;
}

.trend-head-actions {
  align-items: center;
  display: flex;
  gap: 14px;
}

.trend-head-actions strong {
  color: var(--el-color-primary-dark-2);
  font-size: 18px;
}

.chart {
  height: 300px;
  width: 100%;
}

.chart-trend {
  height: 330px;
  margin-top: 10px;
}

.chart-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.chart-donut {
  height: 270px;
  margin-top: 10px;
}

@media (max-width: 1280px) {
  .chart-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
