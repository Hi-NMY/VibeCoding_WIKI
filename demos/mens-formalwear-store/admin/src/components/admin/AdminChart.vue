<template>
  <VChart class="admin-chart" :class="{ 'is-compact': compact }" :option="option" autoresize />
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'

use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
])

const props = defineProps({
  type: { type: String, default: 'line' },
  data: { type: Array, required: true },
  compact: { type: Boolean, default: false },
})

const option = computed(() => {
  if (props.type === 'pie') {
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { color: '#6b7280', fontSize: 12 } },
      color: ['#2563eb', '#5b8def', '#16a34a', '#d97706', '#dc2626'],
      series: [
        {
          type: 'pie',
          radius: ['45%', '68%'],
          center: ['50%', '45%'],
          data: props.data,
          label: { color: '#4b5563', fontSize: 12 },
        },
      ],
    }
  }

  const isBar = props.type === 'bar'
  const hasSecondary = props.data.some(
    (item) => item.secondaryValue !== undefined,
  )
  const series = [
    {
      name: hasSecondary ? '支付金额' : '数值',
      type: isBar ? 'bar' : 'line',
      smooth: !isBar,
      symbol: 'none',
      data: props.data.map((item) => item.value ?? item.paid),
      itemStyle: { color: '#2563eb' },
      areaStyle:
        isBar || hasSecondary ? undefined : { color: 'rgba(37, 99, 235, 0.08)' },
    },
  ]
  if (hasSecondary) {
    series.push({
      name: '退款金额',
      type: 'line',
      smooth: true,
      symbol: 'none',
      data: props.data.map((item) => item.secondaryValue || 0),
      itemStyle: { color: '#dc2626' },
    })
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: hasSecondary
      ? { top: 0, right: 16, textStyle: { color: '#5b6470', fontSize: 12 } }
      : undefined,
    grid: { top: 24, right: 20, bottom: 36, left: 52 },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.date ?? item.name),
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisLabel: { color: '#5b6470', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0f2f5' } },
      axisLabel: { color: '#5b6470', fontSize: 12 },
    },
    series,
  }
})
</script>
