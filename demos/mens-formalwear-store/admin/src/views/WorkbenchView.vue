<template>
  <AdminShell
    title="工作台"
    description="汇总待处理业务、低库存商品和常用运营入口。"
    breadcrumb="概览"
  >
    <div class="admin-page">
      <div class="workbench-metrics">
        <AdminStatCard
          label="待发货订单"
          :value="metrics.pendingShipment"
          note="需在今日处理"
          tone="warning"
          :icon="Truck"
        />
        <AdminStatCard
          label="待处理售后"
          :value="metrics.pendingAfterSale"
          note="含待审核与待退款"
          tone="danger"
          :icon="RotateCcw"
        />
        <AdminStatCard
          label="低库存 SKU"
          :value="metrics.lowStock"
          note="低于各自阈值"
          tone="warning"
          :icon="PackageSearch"
        />
        <AdminStatCard
          label="有效公告"
          :value="metrics.activeAnnouncements"
          note="当前展示中"
          tone="success"
          :icon="Megaphone"
        />
      </div>

      <div class="workbench-main-grid">
        <section class="admin-card">
          <div class="admin-card-header">
            <div>
              <h2>近 7 日支付趋势</h2>
              <p>按支付成功时间统计，单位：元</p>
            </div>
            <el-button
              v-if="authStore.isPageAllowed('/dashboard')"
              type="primary"
              link
              @click="$router.push('/dashboard')"
              >查看数据监控</el-button
            >
          </div>
          <AdminChart
            type="line"
            :data="salesTrend"
          />
        </section>
        <section class="admin-card quick-actions">
          <div class="admin-card-header"><h2>常用操作</h2></div>
          <router-link
            v-for="action in quickActions"
            :key="action.route"
            :to="action.route"
          >
            <component :is="action.icon" :size="20" />
            <span>{{ action.label }}</span>
          </router-link>
        </section>
      </div>

      <div class="workbench-bottom-grid">
        <section v-if="authStore.isPageAllowed('/orders')" class="admin-card">
          <div class="admin-card-header">
            <h2>待发货订单</h2>
            <router-link to="/orders">全部订单</router-link>
          </div>
          <el-table :data="pendingOrders" size="small">
            <el-table-column
              prop="orderNo"
              label="订单号"
              min-width="220"
              class-name="admin-code-column"
            />
            <el-table-column prop="customer" label="顾客" width="100" />
            <el-table-column prop="amount" label="金额" width="110">
              <template #default="{ row }"
                ><span class="admin-money">¥{{ row.amount }}</span></template
              >
            </el-table-column>
            <el-table-column prop="createdAt" label="创建时间" min-width="170" />
            <el-table-column label="操作" width="90"
              ><template #default="{ row }"
                ><router-link :to="`/orders/${row.id}`">发货</router-link></template
              ></el-table-column
            >
          </el-table>
        </section>
        <section v-if="authStore.isPageAllowed('/inventory')" class="admin-card">
          <div class="admin-card-header">
            <h2>低库存提醒</h2>
            <router-link to="/inventory">库存管理</router-link>
          </div>
          <el-table :data="inventoryRows" size="small">
            <el-table-column prop="productName" label="商品" min-width="170" />
            <el-table-column prop="size" label="尺码" width="70" />
            <el-table-column prop="stock" label="库存" width="70" />
            <el-table-column label="状态" width="90"
              ><template #default="{ row }"
                ><AdminStatusTag :status="row.status" :label="row.status" /></template
            ></el-table-column>
          </el-table>
        </section>
      </div>
    </div>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { FileText, Megaphone, PackagePlus, PackageSearch, RotateCcw, Truck } from '@lucide/vue'

import AdminChart from '@/components/admin/AdminChart.vue'
import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getWorkbench } from '@/api/analytics/workbench'
import { useAdminAuthStore } from '@/store/modules/auth'

document.title = '工作台 · 正式男士正装运营管理'
const authStore = useAdminAuthStore()
const quickActions = computed(() =>
  [
    { route: '/products/new', label: '新增商品', icon: PackagePlus, page: '/products' },
    { route: '/orders', label: '订单发货', icon: Truck, page: '/orders' },
    {
      route: '/after-sales',
      label: '处理售后',
      icon: RotateCcw,
      page: '/after-sales',
    },
    { route: '/content/home', label: '发布内容', icon: FileText, page: '/content/home' },
  ].filter((action) => authStore.isPageAllowed(action.page)),
)
const metrics = ref({
  pendingShipment: 0,
  pendingAfterSale: 0,
  lowStock: 0,
  activeAnnouncements: 0,
})
const pendingOrders = ref([])
const inventoryRows = ref([])
const salesTrend = ref([])

onMounted(loadWorkbench)

async function loadWorkbench() {
  try {
    const data = await getWorkbench()
    metrics.value = {
      pendingShipment: data.pendingShipmentCount,
      pendingAfterSale: data.pendingAfterSaleCount,
      lowStock: data.lowStockCount,
      activeAnnouncements: data.activeAnnouncementCount,
    }
    pendingOrders.value = data.pendingOrders.map((item) => ({
      id: item.id,
      orderNo: item.orderNo,
      customer: item.customerName,
      amount: Number(item.payableAmount).toFixed(2),
      createdAt: item.createdAt,
      status: '待发货',
    }))
    inventoryRows.value = data.lowStockList.map((item) => {
      const [productName, color = '', size = ''] = String(item.label).split(' / ')
      return {
        productName,
        color,
        size,
        stock: item.count,
        status: '低库存',
      }
    })
    salesTrend.value = data.trend.map((item) => ({
      date: item.statDate,
      value: Number(item.paymentAmount || 0),
      secondaryValue: Number(item.refundAmount || 0),
    }))
  } catch (error) {
    ElMessage.error(error?.message || '工作台数据加载失败')
  }
}
</script>

<style scoped>
.workbench-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.workbench-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.quick-actions .admin-card-header {
  grid-column: 1 / -1;
}

.quick-actions a {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 82px;
  color: var(--admin-text-regular);
  background: #f8fafc;
  border: 1px solid var(--admin-border-base);
  border-radius: 6px;
  text-decoration: none;
}

.quick-actions a:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-7);
}

.workbench-bottom-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.admin-card-header a {
  color: var(--el-color-primary);
  font-size: 12px;
  text-decoration: none;
}

@media (max-width: 1200px) {
  .workbench-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .workbench-main-grid,
  .workbench-bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>
