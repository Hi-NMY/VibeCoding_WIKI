<template>
  <AdminShell
    title="订单详情"
    :description="`订单 ${order.orderNo || ''} · 商品、金额和地址为提交时快照。`"
    breadcrumb="订单管理"
  >
    <template #actions>
      <el-button @click="$router.push('/orders')">返回列表</el-button>
      <el-button v-if="order.status === 2" type="primary" :loading="loading" @click="openShip">
        订单发货
      </el-button>
      <el-button v-if="canAdvanceLogistics" type="primary" @click="advanceVisible = true">
        推进物流
      </el-button>
      <el-button v-if="canCorrectTracking" @click="openCorrectTracking"> 更正运单 </el-button>
    </template>

    <div v-if="loading" class="admin-card order-loading-card">
      <el-skeleton :rows="8" animated />
    </div>

    <div v-else-if="loadError" class="admin-card order-loading-card">
      <el-result icon="error" title="订单加载失败" :sub-title="loadError">
        <template #extra>
          <el-button @click="loadOrder">重试</el-button>
        </template>
      </el-result>
    </div>

    <div v-else class="admin-page">
      <section class="admin-card">
        <div class="admin-card-header">
          <div>
            <h2>订单状态</h2>
            <p>主订单状态、支付状态和物流状态相互独立。</p>
          </div>
          <div class="status-tags">
            <AdminStatusTag
              :status="statusLabel(order.status)"
              :label="statusLabel(order.status)"
            />
            <AdminStatusTag
              :status="paymentStatusLabel(order.paymentStatus)"
              :label="paymentStatusLabel(order.paymentStatus)"
            />
            <AdminStatusTag
              v-if="order.logistics"
              :status="logisticsStatusLabel(order.logistics.status)"
              :label="logisticsStatusLabel(order.logistics.status)"
            />
          </div>
        </div>
        <dl class="admin-descriptions order-descriptions">
          <div>
            <dt>订单号</dt>
            <dd>{{ order.orderNo }}</dd>
          </div>
          <div>
            <dt>顾客</dt>
            <dd>{{ order.customerName || '未设置昵称' }} · {{ order.customerPhone }}</dd>
          </div>
          <div>
            <dt>创建时间</dt>
            <dd>{{ order.createdAt }}</dd>
          </div>
          <div>
            <dt>支付时间</dt>
            <dd>{{ order.paidAt || '—' }}</dd>
          </div>
          <div>
            <dt>发货时间</dt>
            <dd>{{ order.shippedAt || '—' }}</dd>
          </div>
          <div>
            <dt>完成时间</dt>
            <dd>{{ order.completedAt || '—' }}</dd>
          </div>
          <div>
            <dt>收货人</dt>
            <dd>{{ order.receiverName }} · {{ order.receiverMobile }}</dd>
          </div>
          <div class="is-wide">
            <dt>收货地址</dt>
            <dd>{{ order.fullAddress }}</dd>
          </div>
        </dl>
      </section>

      <div class="admin-detail-grid">
        <div class="detail-main">
          <section class="admin-card">
            <div class="admin-card-header"><h2>商品快照</h2></div>
            <el-table :data="order.items" size="small">
              <el-table-column prop="productName" label="商品" min-width="210" />
              <el-table-column label="规格" width="130">
                <template #default="{ row }"> {{ row.colorName }} / {{ row.sizeName }} </template>
              </el-table-column>
              <el-table-column prop="quantity" label="数量" width="80" />
              <el-table-column prop="unitPrice" label="成交单价" width="120" />
              <el-table-column prop="paidAmount" label="实付金额" width="120" />
            </el-table>
          </section>

          <section class="admin-card">
            <div class="admin-card-header"><h2>支付流水</h2></div>
            <el-table :data="order.payments" size="small">
              <el-table-column
                prop="paymentNo"
                label="支付流水号"
                min-width="220"
                class-name="admin-code-column"
              />
              <el-table-column label="结果" width="110">
                <template #default="{ row }">
                  {{ paymentResultLabel(row.paymentResult) }}
                </template>
              </el-table-column>
              <el-table-column prop="amount" label="金额" width="120" />
              <el-table-column label="时间" min-width="180">
                <template #default="{ row }">
                  {{ row.paidAt || row.failReason || '—' }}
                </template>
              </el-table-column>
            </el-table>
          </section>

          <section class="admin-card">
            <div class="admin-card-header">
              <h2>物流记录</h2>
              <span v-if="order.logistics" class="admin-muted">
                {{ order.logistics.courierName }} · {{ order.logistics.trackingNo }}
              </span>
            </div>
            <el-empty
              v-if="!order.logisticsEvents.length"
              description="尚未发货"
              :image-size="60"
            />
            <el-timeline v-else>
              <el-timeline-item
                v-for="event in [...order.logisticsEvents].reverse()"
                :key="event.id"
                :timestamp="event.eventAt"
              >
                <strong>{{ logisticsStatusLabel(event.eventStatus) }}</strong>
                <p class="timeline-desc">{{ event.description }}</p>
              </el-timeline-item>
            </el-timeline>
          </section>
        </div>

        <aside class="admin-detail-aside">
          <section class="admin-card">
            <div class="admin-card-header"><h2>金额明细</h2></div>
            <dl class="amount-list">
              <div>
                <dt>商品金额</dt>
                <dd>¥{{ order.productAmount }}</dd>
              </div>
              <div>
                <dt>优惠抵扣</dt>
                <dd>-¥{{ order.discountAmount }}</dd>
              </div>
              <div>
                <dt>运费</dt>
                <dd>¥{{ order.shippingFee }}</dd>
              </div>
              <div class="total">
                <dt>应付金额</dt>
                <dd>¥{{ order.payableAmount }}</dd>
              </div>
            </dl>
          </section>

          <section v-if="order.giftEnabled" class="admin-card">
            <div class="admin-card-header"><h2>礼赠快照</h2></div>
            <dl class="amount-list">
              <div>
                <dt>包装</dt>
                <dd>{{ order.giftPackType || '—' }}</dd>
              </div>
              <div>
                <dt>祝福卡</dt>
                <dd>{{ order.giftMessage || '—' }}</dd>
              </div>
              <div>
                <dt>隐藏价格</dt>
                <dd>{{ order.hidePrice ? '是' : '否' }}</dd>
              </div>
            </dl>
          </section>

          <section class="admin-card">
            <div class="admin-card-header"><h2>售后记录</h2></div>
            <el-empty description="暂无售后记录" :image-size="50" />
          </section>
        </aside>
      </div>
    </div>

    <el-drawer v-model="shipVisible" title="订单发货" size="480px">
      <el-form label-position="top">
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
          <el-input v-model.trim="ship.trackingNo" maxlength="64" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmShip"> 确认发货 </el-button>
      </template>
    </el-drawer>

    <el-drawer v-model="advanceVisible" title="推进物流" size="460px">
      <el-alert
        title="物流只能按顺序向前推进，管理员最多推进到派送中。"
        type="info"
        :closable="false"
        show-icon
      />
      <el-form label-position="top" class="drawer-form">
        <el-form-item label="物流说明">
          <el-input
            v-model="advanceDesc"
            type="textarea"
            :rows="4"
            maxlength="255"
            placeholder="可选，不填写将使用系统默认节点说明"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="advanceVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmAdvance">
          确认推进
        </el-button>
      </template>
    </el-drawer>

    <el-drawer v-model="correctVisible" title="更正运单" size="460px">
      <el-form label-position="top">
        <el-form-item label="快递公司">
          <el-select v-model="correct.courierId" placeholder="请选择快递公司">
            <el-option
              v-for="courier in couriers"
              :key="courier.id"
              :label="courier.itemName"
              :value="courier.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="新运单号">
          <el-input v-model.trim="correct.trackingNo" maxlength="64" />
        </el-form-item>
        <el-form-item label="更正原因">
          <el-input v-model.trim="correct.reason" type="textarea" :rows="3" maxlength="255" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="correctVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmCorrection">
          确认更正
        </el-button>
      </template>
    </el-drawer>
  </AdminShell>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'

import AdminShell from '@/components/admin/AdminShell.vue'
import AdminStatusTag from '@/components/admin/AdminStatusTag.vue'
import { getDictionaries } from '@/api/catalog/dictionaries'
import {
  advanceOrderLogistics,
  correctOrderTracking,
  getAdminOrderDetail,
  shipOrder,
} from '@/api/commerce/orders'

const route = useRoute()
const order = ref(emptyOrder())
const loading = ref(true)
const submitting = ref(false)
const loadError = ref('')
const shipVisible = ref(false)
const advanceVisible = ref(false)
const correctVisible = ref(false)
const advanceDesc = ref('')
const couriers = ref([])
const ship = reactive({ courierId: '', trackingNo: '' })
const correct = reactive({ courierId: '', trackingNo: '', reason: '' })

const canAdvanceLogistics = computed(
  () => order.value.status === 3 && order.value.logistics && order.value.logistics.status < 3,
)
const canCorrectTracking = computed(
  () => order.value.status === 3 && order.value.logistics && order.value.logistics.status < 4,
)

document.title = '订单详情 · 正式男士正装运营管理'

function emptyOrder() {
  return {
    id: '',
    orderNo: '',
    customerName: '',
    customerPhone: '',
    status: 1,
    paymentStatus: 1,
    productAmount: 0,
    discountAmount: 0,
    shippingFee: 0,
    payableAmount: 0,
    receiverName: '',
    receiverMobile: '',
    fullAddress: '',
    giftEnabled: false,
    giftPackType: '',
    giftMessage: '',
    hidePrice: false,
    createdAt: '',
    paidAt: '',
    shippedAt: '',
    completedAt: '',
    items: [],
    payments: [],
    logistics: null,
    logisticsEvents: [],
  }
}

function statusLabel(status) {
  return (
    {
      1: '待支付',
      2: '待发货',
      3: '已发货',
      4: '已完成',
      5: '已取消',
    }[status] ?? '未知状态'
  )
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

function paymentResultLabel(result) {
  return (
    {
      1: '支付中',
      2: '支付成功',
      3: '支付失败',
    }[result] ?? '未知结果'
  )
}

function logisticsStatusLabel(status) {
  return (
    {
      1: '已发货',
      2: '运输中',
      3: '派送中',
      4: '已签收',
      5: '运单更正',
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

async function loadOrder() {
  try {
    loading.value = true
    loadError.value = ''
    order.value = await getAdminOrderDetail(route.params.orderId)
    document.title = `${order.value.orderNo} · 订单详情 · 正式男士正装运营管理`
  } catch (error) {
    loadError.value = errorMessage(error)
  } finally {
    loading.value = false
  }
}

async function loadCouriers() {
  if (couriers.value.length) {
    return
  }
  couriers.value = await getDictionaries('COURIER')
}

async function openShip() {
  try {
    await loadCouriers()
    ship.courierId = ''
    ship.trackingNo = ''
    shipVisible.value = true
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}

async function confirmShip() {
  if (!ship.courierId || !ship.trackingNo) {
    ElMessage.warning('请选择快递公司并填写运单号')
    return
  }
  try {
    submitting.value = true
    order.value = await shipOrder({
      orderId: order.value.id,
      courierId: ship.courierId,
      trackingNo: ship.trackingNo,
    })
    shipVisible.value = false
    ElMessage.success('发货成功')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    submitting.value = false
  }
}

async function confirmAdvance() {
  try {
    submitting.value = true
    order.value = await advanceOrderLogistics({
      orderId: order.value.id,
      eventDesc: advanceDesc.value || null,
    })
    advanceVisible.value = false
    advanceDesc.value = ''
    ElMessage.success('物流状态已推进')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    submitting.value = false
  }
}

async function openCorrectTracking() {
  try {
    await loadCouriers()
    correct.courierId = order.value.logistics.courierId
    correct.trackingNo = order.value.logistics.trackingNo
    correct.reason = ''
    correctVisible.value = true
  } catch (error) {
    ElMessage.error(errorMessage(error))
  }
}

async function confirmCorrection() {
  if (!correct.courierId || !correct.trackingNo || !correct.reason) {
    ElMessage.warning('请完整填写更正信息')
    return
  }
  try {
    submitting.value = true
    order.value = await correctOrderTracking({
      orderId: order.value.id,
      courierId: correct.courierId,
      trackingNo: correct.trackingNo,
      reason: correct.reason,
    })
    correctVisible.value = false
    ElMessage.success('运单信息已更正')
  } catch (error) {
    ElMessage.error(errorMessage(error))
  } finally {
    submitting.value = false
  }
}

onMounted(loadOrder)
</script>

<style scoped>
.order-loading-card {
  min-height: 360px;
  padding: 24px;
}

.detail-main {
  display: grid;
  gap: 16px;
}

.status-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.order-descriptions {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.order-descriptions .is-wide {
  grid-column: span 2;
}

.timeline-desc {
  margin: 5px 0 0;
  color: var(--admin-text-secondary);
}

.amount-list {
  margin: 0;
}

.amount-list > div {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 10px 0;
  border-top: 1px solid var(--admin-border-base);
  font-size: 13px;
}

.amount-list dt {
  color: var(--admin-text-secondary);
}

.amount-list dd {
  margin: 0;
  text-align: right;
}

.amount-list .total {
  color: var(--admin-text-primary);
  font-size: 16px;
  font-weight: 600;
}

.drawer-form {
  margin-top: 20px;
}

@media (max-width: 1400px) {
  .order-descriptions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
