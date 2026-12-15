<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  Box,
  ClipboardCheck,
  MapPin,
  PackageCheck,
  RefreshCw,
  Store,
} from '@lucide/vue'
import {
  getAdminOrder,
  preparePickup,
  regeneratePickupCode,
  shipOrder,
  updateOrderLogistics,
  verifyPickup,
} from '@/api/trade/orders'

const route = useRoute()
const detail = ref(null)
const loading = ref(false)
const submitting = ref(false)
const shipOpen = ref(false)
const logisticsOpen = ref(false)
const packingOpen = ref(false)
const verifyOpen = ref(false)
const regenerateOpen = ref(false)
const verifyCode = ref('')
const verifyError = ref('')

const shipForm = reactive({
  logisticsCompany: '',
  trackingNo: '',
  logisticsStatus: 1,
  description: '',
})
const logisticsForm = reactive({
  logisticsCompany: '',
  trackingNo: '',
  logisticsStatus: 2,
  description: '',
})

const order = computed(() => detail.value?.order || null)
const delivery = computed(() => detail.value?.delivery || null)
const logistics = computed(() => detail.value?.logistics || [])
const pickup = computed(() => detail.value?.pickup || null)
const statusRecords = computed(() => detail.value?.statusRecords || [])
const isExpress = computed(() => order.value?.fulfillmentType === 1)
const isPickup = computed(() => order.value?.fulfillmentType === 2)
const fulfillmentPaused = computed(
  () => order.value?.afterSaleStatus === 2 || order.value?.status === 8,
)

onMounted(loadOrder)
watch(() => route.params.orderId, loadOrder)

async function loadOrder() {
  loading.value = true
  try {
    detail.value = await getAdminOrder(route.params.orderId)
  } catch (error) {
    detail.value = null
    ElMessage.error(error?.message || '订单详情加载失败')
  } finally {
    loading.value = false
  }
}

function openShip() {
  Object.assign(shipForm, {
    logisticsCompany: '',
    trackingNo: '',
    logisticsStatus: 1,
    description: '',
  })
  shipOpen.value = true
}

async function submitShipment() {
  if (!shipForm.logisticsCompany.trim()) {
    ElMessage.warning('请填写物流公司')
    return
  }
  if (!shipForm.trackingNo.trim()) {
    ElMessage.warning('请填写运单号')
    return
  }
  submitting.value = true
  try {
    detail.value = await shipOrder(order.value.id, {
      logisticsCompany: shipForm.logisticsCompany.trim(),
      trackingNo: shipForm.trackingNo.trim(),
      logisticsStatus: shipForm.logisticsStatus,
      description: shipForm.description.trim(),
    })
    shipOpen.value = false
    ElMessage.success('订单已发货')
  } catch (error) {
    ElMessage.error(error?.message || '发货失败')
  } finally {
    submitting.value = false
  }
}

function openLogistics() {
  Object.assign(logisticsForm, {
    logisticsCompany: delivery.value?.logisticsCompany || '',
    trackingNo: delivery.value?.trackingNo || '',
    logisticsStatus: Math.min(3, Number(delivery.value?.currentStatus || 1) + 1),
    description: '',
  })
  logisticsOpen.value = true
}

async function submitLogistics() {
  submitting.value = true
  try {
    detail.value = await updateOrderLogistics(order.value.id, {
      logisticsCompany: logisticsForm.logisticsCompany.trim(),
      trackingNo: logisticsForm.trackingNo.trim(),
      logisticsStatus: logisticsForm.logisticsStatus,
      description: logisticsForm.description.trim(),
    })
    logisticsOpen.value = false
    ElMessage.success('物流状态已更新')
  } catch (error) {
    ElMessage.error(error?.message || '物流更新失败')
  } finally {
    submitting.value = false
  }
}

async function completePacking() {
  submitting.value = true
  try {
    detail.value = await preparePickup(order.value.id)
    packingOpen.value = false
    ElMessage.success('备货完成，自提码已生成')
  } catch (error) {
    ElMessage.error(error?.message || '备货完成操作失败')
  } finally {
    submitting.value = false
  }
}

async function submitPickupVerify() {
  verifyError.value = ''
  if (!/^\d{6}$/.test(verifyCode.value.trim())) {
    verifyError.value = '请输入 6 位自提码'
    return
  }
  submitting.value = true
  try {
    detail.value = await verifyPickup(verifyCode.value.trim())
    verifyOpen.value = false
    verifyCode.value = ''
    ElMessage.success('自提码核验成功，订单已完成')
  } catch (error) {
    verifyError.value = error?.message || '自提码校验失败'
  } finally {
    submitting.value = false
  }
}

async function submitRegenerate() {
  submitting.value = true
  try {
    detail.value = await regeneratePickupCode(order.value.id)
    regenerateOpen.value = false
    ElMessage.success('自提码已重新生成，旧码已失效')
  } catch (error) {
    ElMessage.error(error?.message || '自提码重新生成失败')
  } finally {
    submitting.value = false
  }
}

function statusLabel(status) {
  return {
    1: '待支付',
    2: '待发货',
    3: '待收货',
    4: '备货中',
    5: '待自提',
    6: '已完成',
    7: '已取消',
    8: '售后暂停',
  }[status] || '状态未知'
}

function logisticsStatusLabel(status) {
  return { 1: '待揽收', 2: '运输中', 3: '派送中', 4: '已签收' }[status] || '物流更新'
}

function paymentLabel(status) {
  return { 1: '未支付', 2: '已支付', 3: '已退款' }[status] || '-'
}

function formatMoney(value) {
  return `¥${Number(value || 0).toFixed(2)}`
}
</script>

<template>
  <div v-if="order" v-loading="loading" class="admin-page order-detail">
    <header class="detail-actions">
      <RouterLink class="back-link" to="/admin/orders">
        <ArrowLeft :size="16" />
        返回订单列表
      </RouterLink>
      <div>
        <el-button
          v-if="isExpress && order.status === 2"
          type="primary"
          :disabled="fulfillmentPaused"
          @click="openShip"
        >
          <PackageCheck :size="15" />
          发货
        </el-button>
        <el-button
          v-if="isExpress && order.status === 3"
          type="primary"
          :disabled="fulfillmentPaused"
          @click="openLogistics"
        >
          <RefreshCw :size="15" />
          更新物流
        </el-button>
        <el-button
          v-if="isPickup && order.status === 4"
          type="primary"
          :disabled="fulfillmentPaused"
          @click="packingOpen = true"
        >
          <ClipboardCheck :size="15" />
          完成备货
        </el-button>
        <template v-if="isPickup && order.status === 5">
          <el-button :disabled="fulfillmentPaused" @click="regenerateOpen = true">
            重新生成自提码
          </el-button>
          <el-button
            type="primary"
            :disabled="fulfillmentPaused"
            @click="verifyError = ''; verifyOpen = true"
          >
            核验自提码
          </el-button>
        </template>
      </div>
    </header>

    <el-alert
      v-if="fulfillmentPaused"
      title="订单售后处理中，发货、备货和自提码操作已暂停"
      type="warning"
      :closable="false"
      show-icon
    />

    <section class="status-band">
      <span class="status-icon"><Box :size="24" /></span>
      <div>
        <p>{{ isPickup ? '门店自提' : '快递配送' }}</p>
        <h1>{{ statusLabel(order.status) }}</h1>
        <span>{{ order.orderNo }} · 创建于 {{ order.createdAt }}</span>
      </div>
      <strong>{{ formatMoney(order.cashPayableAmount) }}</strong>
    </section>

    <div class="detail-grid">
      <section class="admin-panel items-panel">
        <header class="admin-panel-head">
          <div>
            <h2>商品明细</h2>
            <span>共 {{ order.items.length }} 种商品</span>
          </div>
        </header>
        <el-table :data="order.items">
          <el-table-column prop="productName" label="商品" min-width="160" />
          <el-table-column prop="skuNo" label="SKU" width="120" />
          <el-table-column prop="specText" label="规格" min-width="150" />
          <el-table-column prop="quantity" label="数量" width="80" align="center" />
          <el-table-column label="商品行金额" width="120" align="right">
            <template #default="{ row }">{{ formatMoney(row.lineAmount) }}</template>
          </el-table-column>
        </el-table>
        <div class="amount-summary">
          <span>商品金额 <strong>{{ formatMoney(order.itemAmount) }}</strong></span>
          <span>积分抵扣 <strong>-{{ formatMoney(order.pointsDiscountAmount) }}</strong></span>
          <span>实付金额 <strong class="pay-amount">{{ formatMoney(order.cashPayableAmount) }}</strong></span>
        </div>
      </section>

      <aside class="side-stack">
        <section class="admin-panel info-panel">
          <h2>用户与支付</h2>
          <dl>
            <dt>用户</dt><dd>用户 {{ order.userId }}</dd>
            <dt>支付状态</dt><dd>{{ paymentLabel(order.paymentStatus) }}</dd>
            <dt>支付时间</dt><dd>{{ order.paidAt || '未支付' }}</dd>
            <dt>使用积分</dt><dd>{{ order.pointsUsed }}</dd>
            <dt>发放积分</dt><dd>{{ order.pointsAwarded }}</dd>
          </dl>
        </section>
        <section class="admin-panel info-panel">
          <h2>{{ isPickup ? '自提信息' : '收货信息' }}</h2>
          <dl v-if="isExpress">
            <dt><MapPin :size="14" />收货人</dt>
            <dd>{{ order.recipientName }} · {{ order.recipientPhone }}</dd>
            <dt>地址</dt><dd>{{ order.addressSnapshot }}</dd>
          </dl>
          <dl v-else>
            <dt><Store :size="14" />门店</dt><dd>{{ order.storeNameSnapshot }}</dd>
            <dt>地址</dt><dd>{{ order.storeAddressSnapshot }}</dd>
            <dt>联系人</dt>
            <dd>{{ order.pickupContactName }} · {{ order.pickupContactPhone }}</dd>
            <dt>自提码</dt>
            <dd class="pickup-code">{{ pickup?.pickupCode || '待生成' }}</dd>
          </dl>
        </section>
      </aside>
    </div>

    <div class="detail-grid bottom">
      <section class="admin-panel">
        <header class="admin-panel-head">
          <div>
            <h2>{{ isPickup ? '自提进度' : '物流时间线' }}</h2>
            <span>{{ delivery?.logisticsCompany || order.storeNameSnapshot }}</span>
          </div>
        </header>
        <el-timeline v-if="logistics.length">
          <el-timeline-item
            v-for="item in logistics"
            :key="item.id"
            :timestamp="item.recordTime"
          >
            <strong>{{ logisticsStatusLabel(item.logisticsStatus) }}</strong>
            <p>{{ item.description || '物流状态已更新' }}</p>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无履约时间线" :image-size="72" />
      </section>

      <section class="admin-panel">
        <header class="admin-panel-head">
          <div>
            <h2>订单记录</h2>
            <span>状态变化与操作记录</span>
          </div>
        </header>
        <div class="record-list">
          <div v-for="record in statusRecords" :key="record.id">
            <span>{{ record.createdAt }}</span>
            <p>{{ record.reasonText || `${record.fromStatus || '-'} → ${record.toStatus}` }}</p>
          </div>
        </div>
      </section>
    </div>

    <el-dialog v-model="shipOpen" title="订单发货" width="500px">
      <el-form label-position="top">
        <el-form-item label="物流公司">
          <el-input v-model="shipForm.logisticsCompany" />
        </el-form-item>
        <el-form-item label="运单号">
          <el-input v-model="shipForm.trackingNo" />
        </el-form-item>
        <el-form-item label="物流状态">
          <el-select v-model="shipForm.logisticsStatus">
            <el-option label="待揽收" :value="1" />
            <el-option label="运输中" :value="2" />
            <el-option label="派送中" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态说明">
          <el-input v-model="shipForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitShipment">
          确认发货
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="logisticsOpen" title="更新物流" width="500px">
      <el-form label-position="top">
        <el-form-item label="物流公司">
          <el-input v-model="logisticsForm.logisticsCompany" />
        </el-form-item>
        <el-form-item label="运单号">
          <el-input v-model="logisticsForm.trackingNo" />
        </el-form-item>
        <el-form-item label="物流状态">
          <el-select v-model="logisticsForm.logisticsStatus">
            <el-option label="待揽收" :value="1" />
            <el-option label="运输中" :value="2" />
            <el-option label="派送中" :value="3" />
            <el-option label="已签收" :value="4" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态说明">
          <el-input v-model="logisticsForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="logisticsOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitLogistics">
          保存更新
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="packingOpen" title="完成备货" width="420px">
      <p>确认商品已完成备货？保存后将生成新的 6 位自提码。</p>
      <template #footer>
        <el-button @click="packingOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="completePacking">
          完成备货
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="verifyOpen" title="核验自提码" width="420px">
      <el-form label-position="top">
        <el-form-item label="自提码" :error="verifyError">
          <el-input
            v-model="verifyCode"
            maxlength="6"
            placeholder="请输入 6 位自提码"
            @keyup.enter="submitPickupVerify"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="verifyOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitPickupVerify">
          确认核验
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="regenerateOpen" title="重新生成自提码" width="420px">
      <p>重新生成后旧自提码会立即失效，确认继续吗？</p>
      <template #footer>
        <el-button @click="regenerateOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitRegenerate">
          确认重新生成
        </el-button>
      </template>
    </el-dialog>
  </div>
  <el-empty v-else v-loading="loading" description="没有找到这笔订单" />
</template>

<style scoped>
.detail-actions {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.detail-actions > div {
  display: flex;
  gap: 8px;
}

.back-link {
  align-items: center;
  color: var(--admin-text-regular);
  display: inline-flex;
  font-size: 12px;
  gap: 6px;
  text-decoration: none;
}

.status-band {
  align-items: center;
  background: #263238;
  border-radius: 12px;
  color: #fff;
  display: flex;
  gap: 16px;
  padding: 22px 24px;
}

.status-icon {
  align-items: center;
  background: var(--el-color-primary);
  border-radius: 10px;
  color: #263238;
  display: flex;
  flex: 0 0 48px;
  height: 48px;
  justify-content: center;
}

.status-band p {
  color: #b9c6cb;
  font-size: 11px;
  margin: 0 0 4px;
}

.status-band h1 {
  font-size: 22px;
  margin: 0;
}

.status-band div > span {
  color: #b9c6cb;
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.status-band > strong {
  color: var(--el-color-primary-light-3);
  font-size: 26px;
  margin-left: auto;
}

.detail-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1.8fr) minmax(320px, 1fr);
}

.side-stack {
  display: grid;
  gap: 16px;
}

.amount-summary {
  border-top: 1px solid var(--admin-border-lighter);
  display: grid;
  gap: 8px;
  justify-content: end;
  margin-top: 14px;
  padding-top: 14px;
}

.amount-summary span {
  color: var(--admin-text-secondary);
  display: flex;
  font-size: 12px;
  gap: 22px;
  justify-content: space-between;
}

.amount-summary strong {
  color: var(--admin-text-primary);
  min-width: 90px;
  text-align: right;
}

.amount-summary .pay-amount {
  color: var(--el-color-primary-dark-2);
  font-size: 18px;
}

.info-panel h2 {
  font-size: 16px;
  margin: 0 0 14px;
}

.info-panel dl {
  display: grid;
  gap: 10px 16px;
  grid-template-columns: 76px 1fr;
  margin: 0;
}

.info-panel dt {
  align-items: center;
  color: var(--admin-text-secondary);
  display: flex;
  font-size: 11px;
  gap: 4px;
}

.info-panel dd {
  color: var(--admin-text-primary);
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}

.pickup-code {
  color: var(--el-color-primary-dark-2) !important;
  font-size: 20px !important;
  font-weight: 700;
  letter-spacing: 3px;
}

.bottom {
  grid-template-columns: 1fr 1fr;
}

.detail-grid :deep(.el-timeline-item__timestamp) {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.detail-grid :deep(.el-timeline-item p) {
  color: var(--admin-text-secondary);
  font-size: 11px;
  margin: 4px 0 0;
}

.record-list {
  display: grid;
}

.record-list > div {
  border-top: 1px solid var(--admin-border-lighter);
  padding: 12px 0;
}

.record-list > div:first-child {
  border-top: 0;
  padding-top: 0;
}

.record-list span {
  color: var(--admin-text-secondary);
  font-size: 11px;
}

.record-list p {
  font-size: 12px;
  margin: 4px 0 0;
}

@media (max-width: 1250px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
