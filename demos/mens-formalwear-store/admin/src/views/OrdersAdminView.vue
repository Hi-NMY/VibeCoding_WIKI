<template>
  <AdminShell
    title="订单管理"
    description="按订单号、顾客、收货人、运单号、状态和时间查询订单并执行发货。"
    breadcrumb="交易与售后"
  >
    <div class="admin-page">
      <section class="admin-card">
        <div class="admin-query-bar order-query-bar">
          <div class="admin-query-item is-wide">
            <span>订单号、顾客或收货人</span>
            <el-input
              v-model="query.keyword"
              placeholder="订单号、手机号、昵称或收货人"
              clearable
              @keyup.enter="search"
            />
          </div>
          <div class="admin-query-item">
            <span>订单状态</span>
            <el-select v-model="query.status" placeholder="全部" clearable>
              <el-option
                v-for="item in statusOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
          <div class="admin-query-item">
            <span>支付状态</span>
            <el-select v-model="query.paymentStatus" placeholder="全部" clearable>
              <el-option label="未支付" :value="1" />
              <el-option label="支付成功" :value="2" />
              <el-option label="支付失败" :value="3" />
            </el-select>
          </div>
          <div class="admin-query-item">
            <span>运单号</span>
            <el-input v-model="query.trackingNo" placeholder="请输入运单号" clearable />
          </div>
          <div class="admin-query-item is-date">
            <span>创建时间</span>
            <el-date-picker
              v-model="query.dateRange"
              type="datetimerange"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              value-format="YYYY-MM-DD HH:mm:ss"
              range-separator="至"
            />
          </div>
          <div class="admin-query-actions">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="resetQuery">重置</el-button>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-table-toolbar">
          <span class="admin-muted">共 {{ page.totalSize }} 笔订单</span>
          <el-button :loading="loading" @click="loadOrders">刷新</el-button>
        </div>
        <el-table v-loading="loading" :data="rows" stripe>
          <el-table-column
            prop="orderNo"
            label="订单号"
            min-width="230"
            class-name="admin-code-column"
          />
          <el-table-column label="顾客" min-width="150">
            <template #default="{ row }">
              <div>{{ row.customerName || '未设置昵称' }}</div>
              <small class="admin-cell-sub">{{ row.customerPhone }}</small>
            </template>
          </el-table-column>
          <el-table-column label="收货人" width="140">
            <template #default="{ row }">
              <div>{{ row.receiverName }}</div>
              <small class="admin-cell-sub">{{ row.receiverMobile }}</small>
            </template>
          </el-table-column>
          <el-table-column label="实付金额" width="120">
            <template #default="{ row }">
              <span class="admin-money">¥{{ row.payableAmount }}</span>
            </template>
          </el-table-column>
          <el-table-column label="支付状态" width="110">
            <template #default="{ row }">
              <AdminStatusTag
                :status="paymentStatusLabel(row.paymentStatus)"
                :label="paymentStatusLabel(row.paymentStatus)"
              />
            </template>
          </el-table-column>
          <el-table-column label="订单状态" width="110">
            <template #default="{ row }">
              <AdminStatusTag :status="statusLabel(row.status)" :label="statusLabel(row.status)" />
            </template>
          </el-table-column>
          <el-table-column
            prop="trackingNo"
            label="运单号"
            min-width="190"
            class-name="admin-code-column"
          >
            <template #default="{ row }">{{ row.trackingNo || '—' }}</template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" min-width="180" />
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="$router.push(`/orders/${row.id}`)">
                查看
              </el-button>
              <el-button v-if="row.status === 2" link type="primary" @click="openShip(row)">
                发货
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="order-pagination">
          <el-pagination
            v-model:current-page="page.pageNum"
            v-model:page-size="page.pageSize"
            background
            layout="total, sizes, prev, pager, next"
            :page-sizes="[10, 20, 50]"
            :total="page.totalSize"
            @current-change="loadOrders"
            @size-change="handlePageSizeChange"
          />
        </div>
      </section>
    </div>

    <el-drawer v-model="shipVisible" title="订单发货" size="480px">
      <el-form label-position="top">
        <el-form-item label="订单号">
          <el-input :model-value="shipTarget?.orderNo" disabled />
        </el-form-item>
        <el-form-item label="快递公司">
          <el-select v-model="ship.courierId" placeholder="请选择快递公司">
            <el-option
              v-for="courier in couriers"
              :key="courier.id"
              :label="courier.itemName"
              :value="courier.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="运单号">
          <el-input v-model.trim="ship.trackingNo" maxlength="64" placeholder="请输入运单号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipVisible = false">取消</el-button>
        <el-button type="primary" :loading="shipping" @click="confirmShip"> 确认发货 </el-button>
      </template>
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import { getAdminOrders, shipOrder } from '@/api/commerce/orders'

const loading = ref(false)
const shipping = ref(false)
const rows = ref([])
const couriers = ref([])
const shipVisible = ref(false)
const shipTarget = ref(null)
const query = reactive({
  keyword: '',
  status: '',
  paymentStatus: '',
  trackingNo: '',
  dateRange: [],
})
const page = reactive({
  pageNum: 1,
  pageSize: 10,
  totalSize: 0,
})
const ship = reactive({
  courierId: '',
  trackingNo: '',
})
const statusOptions = [
  { value: 1, label: '待支付' },
  { value: 2, label: '待发货' },
  { value: 3, label: '已发货' },
  { value: 4, label: '已完成' },
  { value: 5, label: '已取消' },
]

document.title = '订单管理 · 正式男士正装运营管理'

function statusLabel(status) {
  return statusOptions.find((item) => item.value === status)?.label ?? '未知状态'
}

function paymentStatusLabel(status) {
  return (
    {
      1: '未支付',
      2: '支付成功',
      3: '支付失败',
    }[status] ?? '未知状态'
  )
}

function errorMessage(error) {
  return (
    error?.response?.data?.message ??
    error?.data?.message ??
    error?.message ??
    '请求失败，请稍后重试'
  )
}

async function loadOrders() {
  try {
    loading.value = true
    const result = await getAdminOrders({
      keyword: query.keyword || undefined,
      status: query.status || undefined,
      paymentStatus: query.paymentStatus || undefined,
      trackingNo: query.trackingNo || undefined,
      startTime: query.dateRange?.[0] || undefined,
      endTime: query.dateRange?.[1] || undefined,
      pageNum: page.pageNum,
      pageSize: page.pageSize,
    })
    rows.value = result.content
    page.pageNum = result.pageNum
    page.pageSize = result.pageSize
    page.totalSize = result.totalSize
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    loading.value = false
  }
}

function search() {
  page.pageNum = 1
  loadOrders()
}

function resetQuery() {
  Object.assign(query, {
    keyword: '',
    status: '',
    paymentStatus: '',
    trackingNo: '',
    dateRange: [],
  })
  search()
}

function handlePageSizeChange() {
  page.pageNum = 1
  loadOrders()
}

async function loadCouriers() {
  if (couriers.value.length) {
    return
  }
  try {
    couriers.value = await getDictionaries('COURIER')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}

async function openShip(row) {
  shipTarget.value = row
  ship.courierId = ''
  ship.trackingNo = ''
  await loadCouriers()
  shipVisible.value = true
}

async function confirmShip() {
  if (!ship.courierId) {
    ElMessage.warning('请选择快递公司')
    return
  }
  if (!ship.trackingNo) {
    ElMessage.warning('请输入运单号')
    return
  }
  try {
    shipping.value = true
    await shipOrder({
      orderId: shipTarget.value.id,
      courierId: ship.courierId,
      trackingNo: ship.trackingNo,
    })
    shipVisible.value = false
    ElMessage.success('发货成功，已生成物流记录')
    await loadOrders()
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    shipping.value = false
  }
}

onMounted(loadOrders)
</script>

<style scoped>
.order-query-bar {
  grid-template-columns: minmax(260px, 1.4fr) repeat(3, minmax(140px, 0.7fr));
}

.order-query-bar .is-date {
  grid-column: span 2;
}

.admin-cell-sub {
  display: block;
  margin-top: 4px;
  color: var(--admin-text-secondary);
  font-size: 12px;
}

.order-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 18px;
}

@media (max-width: 1400px) {
  .order-query-bar {
    grid-template-columns: repeat(3, minmax(180px, 1fr));
  }
}
</style>
