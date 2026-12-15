<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Banknote,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Store,
  TriangleAlert,
  Users,
} from '@lucide/vue'
import { getAdminWorkbench } from '@/api/analytics/business'

const workbench = ref(null)
const loading = ref(false)

const metrics = computed(() => {
  const data = workbench.value || {}
  return [
    {
      label: '今日成交额',
      value: formatMoney(data.todayRevenue),
      hint: '实际支付扣除退款',
      icon: Banknote,
      tone: 'coral',
    },
    {
      label: '已支付订单',
      value: data.todayPaidOrders ?? '—',
      hint: '今日累计',
      icon: ClipboardCheck,
      tone: 'mint',
    },
    {
      label: '待发货',
      value: data.pendingShipmentOrders ?? '—',
      hint: '需要完成快递发货',
      icon: PackageCheck,
      tone: 'yellow',
    },
    {
      label: '备货中自提',
      value: data.pickupPreparingOrders ?? '—',
      hint: '待完成备货',
      icon: Store,
      tone: 'blue',
    },
    {
      label: '待审核售后',
      value: data.pendingAfterSales ?? '—',
      hint: '含取消与退货退款',
      icon: RotateCcw,
      tone: 'coral',
    },
    {
      label: '低库存 SKU',
      value: data.lowStockSkus ?? '—',
      hint: '库存大于 0 且不超过阈值',
      icon: TriangleAlert,
      tone: 'yellow',
    },
  ]
})

const pendingTasks = computed(() => {
  const data = workbench.value || {}
  return [
    {
      label: '待发货订单',
      count: data.pendingShipmentOrders ?? '—',
      to: '/admin/orders',
      tone: 'warning',
    },
    {
      label: '备货中自提订单',
      count: data.pickupPreparingOrders ?? '—',
      to: '/admin/orders',
      tone: 'info',
    },
    {
      label: '待审核售后',
      count: data.pendingAfterSales ?? '—',
      to: '/admin/aftersales',
      tone: 'danger',
    },
    {
      label: '低库存 SKU',
      count: data.lowStockSkus ?? '—',
      to: '/admin/inventory-records',
      tone: 'warning',
    },
  ]
})

const quickLinks = [
  { label: '商品管理', description: '维护商品与库存', to: '/admin/products', icon: Boxes },
  { label: '订单管理', description: '处理发货和自提', to: '/admin/orders', icon: ClipboardList },
  { label: '售后管理', description: '审核并处理退款', to: '/admin/aftersales', icon: RotateCcw },
  { label: '数据监控', description: '查看经营变化', to: '/admin/analytics', icon: BarChart3 },
  { label: '用户管理', description: '查看用户状态', to: '/admin/users', icon: Users },
  { label: '库存流水', description: '核对库存变化', to: '/admin/inventory-records', icon: ShoppingBag },
]

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 11) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

async function loadWorkbench() {
  loading.value = true
  try {
    workbench.value = await getAdminWorkbench()
  } catch (error) {
    ElMessage.error(error?.message || '工作台数据加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadWorkbench)
</script>

<template>
  <div class="workbench-page">
    <header class="welcome-band">
      <div>
        <p>欢迎回来，管理员</p>
        <h1>{{ greeting }}，今天还有新的订单要处理。</h1>
      </div>
      <RouterLink class="primary-link" to="/admin/orders">
        查看订单
        <ArrowUpRight :size="16" aria-hidden="true" />
      </RouterLink>
    </header>

    <section v-loading="loading" class="metric-grid" aria-label="今日经营指标">
      <article v-for="metric in metrics" :key="metric.label" class="metric-card">
        <span class="metric-icon" :class="metric.tone">
          <component :is="metric.icon" :size="20" aria-hidden="true" />
        </span>
        <div>
          <p>{{ metric.label }}</p>
          <strong>{{ metric.value }}</strong>
          <small>{{ metric.hint }}</small>
        </div>
      </article>
    </section>

    <div class="workbench-grid">
      <section class="task-panel">
        <header class="section-heading">
          <div>
            <p>TO-DO</p>
            <h2>待处理事项</h2>
          </div>
          <span>按优先级处理</span>
        </header>
        <div class="task-list">
          <RouterLink v-for="task in pendingTasks" :key="task.label" :to="task.to">
            <span class="task-dot" :class="task.tone"></span>
            <span>{{ task.label }}</span>
            <strong>{{ task.count }}</strong>
            <ArrowRight :size="16" aria-hidden="true" />
          </RouterLink>
        </div>
      </section>

      <section class="quick-panel">
        <header class="section-heading">
          <div>
            <p>QUICK ACCESS</p>
            <h2>常用业务入口</h2>
          </div>
        </header>
        <div class="quick-grid">
          <RouterLink v-for="entry in quickLinks" :key="entry.label" :to="entry.to">
            <span class="quick-icon">
              <component :is="entry.icon" :size="19" aria-hidden="true" />
            </span>
            <span>
              <strong>{{ entry.label }}</strong>
              <small>{{ entry.description }}</small>
            </span>
            <ArrowUpRight :size="14" aria-hidden="true" />
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.workbench-page {
  display: grid;
  gap: 20px;
}

.welcome-band {
  align-items: center;
  background: #263238;
  border-radius: 12px;
  color: #ffffff;
  display: flex;
  justify-content: space-between;
  min-height: 126px;
  overflow: hidden;
  padding: 24px 28px;
  position: relative;
}

.welcome-band p {
  color: #b9c6cb;
  font-size: 12px;
  margin: 0 0 8px;
}

.welcome-band h1 {
  font-size: 24px;
  line-height: 1.35;
  margin: 0;
  max-width: 720px;
}

.primary-link {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 8px;
  color: #263238;
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
  gap: 6px;
  padding: 10px 14px;
  position: relative;
  text-decoration: none;
  z-index: 1;
}

.metric-grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.metric-card {
  align-items: flex-start;
  background: #ffffff;
  border-radius: 10px;
  display: flex;
  gap: 14px;
  min-width: 0;
  padding: 18px;
}

.metric-card > div {
  min-width: 0;
}

.metric-icon {
  align-items: center;
  border-radius: 10px;
  display: flex;
  flex: 0 0 42px;
  height: 42px;
  justify-content: center;
}

.metric-icon.coral {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary-dark-2);
}

.metric-icon.mint {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success-dark-2);
}

.metric-icon.yellow {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning-dark-2);
}

.metric-icon.blue {
  background: #e8eef1;
  color: #455b65;
}

.metric-card p {
  color: var(--admin-text-secondary);
  font-size: 12px;
  margin: 0;
}

.metric-card strong {
  color: var(--admin-text-primary);
  display: block;
  font-size: 25px;
  line-height: 1.2;
  margin-top: 6px;
}

.metric-card small {
  color: var(--admin-text-secondary);
  display: block;
  font-size: 11px;
  margin-top: 6px;
}

.workbench-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.4fr);
}

.task-panel,
.quick-panel {
  background: #ffffff;
  border: 1px solid var(--admin-border-base);
  border-radius: 10px;
  padding: 20px;
}

.section-heading {
  align-items: flex-end;
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-heading p {
  color: #a84330;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.4px;
  margin: 0 0 4px;
}

.section-heading h2 {
  font-size: 17px;
  margin: 0;
}

.section-heading > span {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.task-list {
  display: grid;
}

.task-list a {
  align-items: center;
  border-top: 1px solid var(--admin-border-lighter);
  color: var(--admin-text-regular);
  display: grid;
  gap: 10px;
  grid-template-columns: auto 1fr auto auto;
  padding: 15px 0;
  text-decoration: none;
}

.task-list a:hover {
  color: var(--el-color-primary-dark-2);
}

.task-list a:first-child {
  border-top: 0;
}

.task-dot {
  border-radius: 50%;
  height: 8px;
  width: 8px;
}

.task-dot.warning {
  background: var(--el-color-warning);
}

.task-dot.info {
  background: #738993;
}

.task-dot.danger {
  background: var(--el-color-danger);
}

.task-list strong {
  font-size: 18px;
}

.quick-grid {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.quick-grid a {
  align-items: center;
  border: 1px solid var(--admin-border-lighter);
  border-radius: 9px;
  color: var(--admin-text-primary);
  display: grid;
  gap: 11px;
  grid-template-columns: auto 1fr auto;
  min-width: 0;
  padding: 13px;
  text-decoration: none;
  transition:
    border-color 150ms ease,
    background 150ms ease,
    transform 150ms ease;
}

.quick-grid a:hover {
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-7);
  transform: translateY(-1px);
}

.quick-icon {
  align-items: center;
  background: var(--admin-page-bg);
  border-radius: 8px;
  color: var(--el-color-primary-dark-2);
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.quick-grid strong,
.quick-grid small {
  display: block;
}

.quick-grid strong {
  font-size: 13px;
}

.quick-grid small {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin-top: 3px;
}

@media (max-width: 1180px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .workbench-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .welcome-band {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
    padding: 20px;
  }

  .welcome-band h1 {
    font-size: 21px;
  }

  .metric-grid {
    grid-template-columns: 1fr;
  }

  .quick-grid {
    grid-template-columns: 1fr;
  }
}
</style>
