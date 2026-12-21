<template>
  <div v-loading="loading" class="page-stack after-sale-detail">
    <div v-if="afterSale" class="page-toolbar">
      <div class="detail-meta-line">
        <span class="detail-number">{{ afterSale.businessNo }}</span>
        <el-tag :type="afterSale.afterSaleType === 1 ? 'warning' : 'info'" effect="plain">
          {{ typeLabel(afterSale.afterSaleType) }}
        </el-tag>
        <el-tag :type="statusTagType(afterSale.status)" effect="plain">
          {{ statusLabel(afterSale.status) }}
        </el-tag>
      </div>
      <div class="page-toolbar__actions">
        <el-button :icon="ArrowLeft" @click="router.push('/admin/after-sales')">
          返回售后列表
        </el-button>
        <el-button :icon="RefreshCw" :loading="loading" @click="loadDetail">刷新</el-button>
        <el-button
          v-if="canReview"
          type="primary"
          :icon="ClipboardCheck"
          @click="openReview"
        >
          审核申请
        </el-button>
        <el-button
          v-if="canReceive"
          type="primary"
          :icon="PackageCheck"
          @click="openReceive"
        >
          确认退回商品
        </el-button>
        <el-button
          v-if="canRefund"
          type="primary"
          :icon="CircleDollarSign"
          @click="openRefund"
        >
          模拟退款
        </el-button>
        <el-button
          v-if="canStartRepair"
          type="primary"
          :icon="Wrench"
          :loading="startingRepair"
          @click="confirmStartRepair"
        >
          开始维修
        </el-button>
        <el-button
          v-if="canFinishRepair"
          type="primary"
          :icon="ClipboardCheck"
          @click="openRepair"
        >
          提交维修结果
        </el-button>
      </div>
    </div>

    <p v-if="pageError" class="page-error" role="alert">{{ pageError }}</p>

    <template v-if="afterSale">
      <div class="detail-layout">
        <main class="detail-main">
          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>申请内容</h2>
              <span class="muted-text">申请人：{{ consumerName }}</span>
            </header>
            <div class="admin-panel__body">
              <div class="request-product">
                <span class="request-image">
                  <img
                    v-if="productImage"
                    v-image-state
                    :src="productImage"
                    :alt="afterSale.productName"
                    loading="lazy"
                  />
                  <Armchair v-else :size="27" />
                </span>
                <div class="request-product__copy">
                  <strong>{{ afterSale.productName }}</strong>
                  <small>SKU {{ afterSale.skuCode || '-' }} · 申请 {{ afterSale.quantity }} 件</small>
                </div>
                <span v-if="afterSale.afterSaleType === 1" class="refund-amount">
                  {{ formatMoney(afterSale.refundAmount) }}
                </span>
                <span v-else class="repair-badge">免费维修</span>
              </div>

              <dl class="request-info">
                <div>
                  <dt>售后原因</dt>
                  <dd>{{ reasonLabel(afterSale.reasonCode) }}</dd>
                </div>
                <div>
                  <dt>申请时间</dt>
                  <dd>{{ formatDateTime(afterSale.createdAt) }}</dd>
                </div>
                <div>
                  <dt>订单号</dt>
                  <dd class="number-value">{{ afterSale.orderNo }}</dd>
                </div>
                <div>
                  <dt>消费者账号</dt>
                  <dd>{{ afterSale.username || '-' }}</dd>
                </div>
                <div class="wide">
                  <dt>问题描述</dt>
                  <dd class="long-copy">{{ afterSale.issueDesc || '未填写问题描述' }}</dd>
                </div>
              </dl>

              <div class="evidence-section">
                <div class="section-caption">
                  <strong>凭证图片</strong>
                  <span>{{ afterSale.imageUrls?.length || 0 }} 张</span>
                </div>
                <div v-if="evidenceImages.length" class="evidence-grid">
                  <el-image
                    v-for="(imageUrl, index) in evidenceImages"
                    :key="`${imageUrl}-${index}`"
                    :src="imageUrl"
                    :preview-src-list="evidenceImages"
                    :initial-index="index"
                    fit="cover"
                    lazy
                    preview-teleported
                    class="evidence-image"
                  >
                    <template #placeholder>
                      <span class="image-feedback">加载中</span>
                    </template>
                    <template #error>
                      <span class="image-feedback">图片不可用</span>
                    </template>
                  </el-image>
                </div>
                <p v-else class="empty-inline">消费者未上传凭证图片</p>
              </div>
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>处理进度</h2>
              <span class="muted-text">每次状态变化均保留记录</span>
            </header>
            <div class="admin-panel__body">
              <ol v-if="timeline.length" class="timeline">
                <li v-for="log in timeline" :key="log.logId">
                  <span class="dot" :class="statusTone(log.toStatus)"></span>
                  <div class="timeline-copy">
                    <strong>{{ statusLabel(log.toStatus) }}</strong>
                    <p>{{ log.changeReason || '状态已更新' }}</p>
                    <small>{{ operatorLabel(log.operatorType) }} · {{ formatDateTime(log.createdAt) }}</small>
                  </div>
                </li>
              </ol>
              <p v-else class="empty-inline">暂无处理记录</p>
            </div>
          </section>
        </main>

        <aside class="detail-side">
          <section class="admin-panel">
            <header class="admin-panel__header">
              <h2>订单快照</h2>
              <el-button
                link
                type="primary"
                :icon="ArrowRight"
                @click="openOrderDetail"
              >
                订单详情
              </el-button>
            </header>
            <div class="admin-panel__body snapshot-list">
              <p><span>订单号</span><strong class="number-value">{{ afterSale.orderNo }}</strong></p>
              <p><span>消费者</span><strong>{{ consumerName }}</strong></p>
              <template v-if="order">
                <p><span>实付金额</span><strong>{{ formatMoney(order.paidAmount) }}</strong></p>
                <p><span>履约方式</span><strong>{{ deliveryLabel(order.deliveryMode) }}</strong></p>
                <p><span>确认收货</span><strong>{{ formatDateTime(order.confirmedAt) }}</strong></p>
                <p><span>收货人</span><strong>{{ order.receiverName || '-' }}</strong></p>
                <p class="wide"><span>收货地址</span><strong>{{ fullAddress }}</strong></p>
              </template>
              <p v-else-if="orderError" class="snapshot-error">{{ orderError }}</p>
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header"><h2>退款信息</h2></header>
            <div class="admin-panel__body snapshot-list">
              <p>
                <span>{{ afterSale.afterSaleType === 1 ? '本次商品退款' : '维修费用' }}</span>
                <strong>
                  {{ afterSale.afterSaleType === 1 ? formatMoney(afterSale.refundAmount) : '¥0.00' }}
                </strong>
              </p>
              <p>
                <span>已发生退款</span>
                <strong>{{ formatMoney(refundedAmount) }}</strong>
              </p>
              <p>
                <span>送装服务费</span>
                <strong>{{ serviceFeeRefundText }}</strong>
              </p>
              <p v-if="latestRefund" class="wide refund-note">
                <span>最近退款</span>
                <strong>{{ latestRefund.sourceBusinessNo }} · {{ formatDateTime(latestRefund.completedAt) }}</strong>
              </p>
            </div>
          </section>

          <section class="admin-panel">
            <header class="admin-panel__header"><h2>当前处理</h2></header>
            <div class="admin-panel__body next-step">
              <strong>{{ actionHint.title }}</strong>
              <p>{{ actionHint.description }}</p>
              <small>{{ actionHint.note }}</small>
            </div>
          </section>
        </aside>
      </div>
    </template>

    <el-empty v-else-if="!loading" description="售后记录不存在或已被移除" />

    <el-drawer
      v-model="reviewDialog.visible"
      title="审核售后申请"
      size="480px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="审核结果">
          <el-radio-group v-model="reviewDialog.approved">
            <el-radio :value="true">通过申请</el-radio>
            <el-radio :value="false">拒绝申请</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          :label="reviewDialog.approved ? '处理说明（选填）' : '拒绝原因（必填）'"
        >
          <el-input
            v-model.trim="reviewDialog.reason"
            type="textarea"
            :rows="4"
            maxlength="255"
            show-word-limit
            :placeholder="reviewDialog.approved ? '可补充审核说明' : '请说明拒绝原因'"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewDialog.visible = false">取消</el-button>
        <el-button
          :type="reviewDialog.approved ? 'primary' : 'danger'"
          :loading="reviewDialog.submitting"
          @click="submitReview"
        >
          确认{{ reviewDialog.approved ? '通过' : '拒绝' }}
        </el-button>
      </template>
    </el-drawer>

    <el-dialog
      v-model="receiveDialog.visible"
      title="确认退回商品"
      width="480px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="退回商品是否可再次销售">
          <el-radio-group v-model="receiveDialog.resellable">
            <el-radio :value="true">可再次销售</el-radio>
            <el-radio :value="false">不可再次销售</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-alert
          type="warning"
          :closable="false"
          show-icon
          title="选择可再次销售时，系统只回补一次对应 SKU 库存。"
        />
      </el-form>
      <template #footer>
        <el-button @click="receiveDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="receiveDialog.submitting" @click="submitReceive">
          确认收货
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="refundDialog.visible"
      title="模拟退款确认"
      width="520px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div class="refund-summary">
        <span>
          <em>本次商品退款</em>
          <strong>{{ formatMoney(afterSale?.refundAmount) }}</strong>
        </span>
        <span>
          <em>送装服务费退款</em>
          <strong>{{ serviceFeeRefundText }}</strong>
        </span>
        <span class="total">
          <em>本次执行金额</em>
          <strong>{{ formatMoney(afterSale?.refundAmount) }}</strong>
        </span>
      </div>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="退款金额只读，由系统按订单快照计算。同一售后业务最多成功退款一次。"
      />
      <p class="dialog-footnote">
        整单商品全部退货时，系统会额外生成一次送装服务费退款记录。
      </p>
      <template #footer>
        <el-button @click="refundDialog.visible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="refundDialog.submitting"
          @click="submitRefund"
        >
          确认模拟退款
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="repairDialog.visible"
      title="提交维修结果"
      width="520px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="维修结果">
          <el-radio-group v-model="repairDialog.success">
            <el-radio :value="true">维修成功</el-radio>
            <el-radio :value="false">维修失败</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="结果说明（必填）">
          <el-input
            v-model.trim="repairDialog.result"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            :placeholder="
              repairDialog.success ? '请填写维修完成情况' : '请填写维修失败原因和处理结论'
            "
          />
        </el-form-item>
      </el-form>
      <el-alert
        v-if="!repairDialog.success"
        type="warning"
        :closable="false"
        show-icon
        title="维修失败后，系统为对应数量开启 7 天退货退款窗口。"
      />
      <template #footer>
        <el-button @click="repairDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="repairDialog.submitting" @click="submitRepair">
          提交结果
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  CircleDollarSign,
  ClipboardCheck,
  PackageCheck,
  RefreshCw,
  Wrench,
} from '@lucide/vue'
import {
  completeAdminAfterSaleRefund,
  finishAdminAfterSaleRepair,
  getAdminAfterSaleDetail,
  receiveAdminAfterSale,
  reviewAdminAfterSale,
  startAdminAfterSaleRepair,
} from '@/api/commerce/aftersales'
import { getAdminOrderDetail } from '@/api/commerce/orders'
import { resolveAdminImage } from '@/lib/image'

const route = useRoute()
const router = useRouter()
const afterSaleId = computed(() => route.params.afterSaleId)
const afterSale = ref(null)
const order = ref(null)
const loading = ref(false)
const startingRepair = ref(false)
const pageError = ref('')
const orderError = ref('')
const statusOptions = [
  { value: 1, label: '待审核' },
  { value: 2, label: '待退回' },
  { value: 3, label: '待确认收货' },
  { value: 4, label: '退款处理中' },
  { value: 5, label: '已完成' },
  { value: 6, label: '已拒绝' },
  { value: 7, label: '待送修' },
  { value: 8, label: '维修中' },
  { value: 9, label: '维修失败' },
  { value: 10, label: '已取消' },
]
const reasonOptions = {
  QUALITY: '商品质量问题',
  DAMAGE: '运输破损或缺少部件',
  SIZE: '尺寸或空间不适配',
  COLOR: '颜色或材质与预期不符',
  FUNCTION: '功能或结构异常',
  DIAGNOSIS: '自助诊断未解决',
  OTHER: '其他原因',
}

const reviewDialog = reactive({
  visible: false,
  approved: true,
  reason: '',
  submitting: false,
})
const receiveDialog = reactive({
  visible: false,
  resellable: true,
  submitting: false,
})
const refundDialog = reactive({
  visible: false,
  idempotencyKey: '',
  submitting: false,
})
const repairDialog = reactive({
  visible: false,
  success: true,
  result: '',
  idempotencyKey: '',
  submitting: false,
})

const currentStatus = computed(() => Number(afterSale.value?.status || 0))
const canReview = computed(() => currentStatus.value === 1)
const canReceive = computed(() => currentStatus.value === 3)
const canRefund = computed(() => currentStatus.value === 4)
const canStartRepair = computed(() => currentStatus.value === 7)
const canFinishRepair = computed(() => currentStatus.value === 8)
const consumerName = computed(
  () =>
    afterSale.value?.nickname
    || afterSale.value?.username
    || `用户 ${afterSale.value?.userId || '-'}`,
)
const evidenceImages = computed(() =>
  (afterSale.value?.imageUrls || []).map((imageUrl) => resolveAdminImage(imageUrl)),
)
const timeline = computed(() => afterSale.value?.timeline || [])
const productImage = computed(() => {
  const item = order.value?.items?.find(
    (item) => String(item.orderItemId) === String(afterSale.value?.orderItemId),
  )
  return resolveAdminImage(item?.imageUrl || afterSale.value?.productImageUrl || '')
})
const refundedAmount = computed(() =>
  (order.value?.refunds || []).reduce((total, refund) => total + Number(refund.refundAmount || 0), 0),
)
const latestRefund = computed(() => {
  const refunds = order.value?.refunds || []
  return refunds.length ? refunds[refunds.length - 1] : null
})
const fullAddress = computed(() => {
  if (!order.value) return '-'
  return [
    order.value.province,
    order.value.city,
    order.value.district,
    order.value.detailAddress,
  ]
    .filter(Boolean)
    .join(' ')
})
const serviceFeeRefundText = computed(() => {
  const feeRefund = (order.value?.refunds || []).find((refund) => Number(refund.sourceType) === 3)
  if (feeRefund) return formatMoney(feeRefund.serviceFeeRefundAmount || feeRefund.refundAmount)
  return Number(order.value?.deliveryMode) === 2 ? '整单全退时核算' : '¥0.00'
})
const actionHint = computed(() => {
  const content = {
    1: {
      title: '等待审核申请',
      description: '核对商品、数量、问题说明和凭证后，选择通过或拒绝。',
      note: '拒绝时必须填写原因。',
    },
    2: {
      title: '等待消费者退回',
      description: '消费者提交退回说明和运单号后，售后会进入待确认收货。',
      note: '当前无需管理员执行操作。',
    },
    3: {
      title: '等待确认退回商品',
      description: '确认收到商品，并标记是否可再次销售。',
      note: '可再次销售时库存只回补一次。',
    },
    4: {
      title: '等待模拟退款',
      description: '核对系统计算的退款金额后完成本地模拟退款。',
      note: '退款金额不可由管理员修改。',
    },
    5: {
      title: '售后已完成',
      description: '退款或维修结果已经完成，记录将长期保留。',
      note: '当前无需继续处理。',
    },
    6: {
      title: '售后申请已拒绝',
      description: '拒绝原因已通知消费者，对应数量恢复可申请。',
      note: '消费者可在有效时限内重新申请。',
    },
    7: {
      title: '等待开始维修',
      description: '确认商品已进入维修环节后，开始记录维修时间。',
      note: '维修过程不收取费用。',
    },
    8: {
      title: '维修处理中',
      description: '维修完成后填写成功或失败结果及说明。',
      note: '失败结果会开启 7 天退货退款窗口。',
    },
    9: {
      title: '维修未完成',
      description: '维修失败结果已保留，对应数量可进入退货退款窗口。',
      note: '当前无需继续处理。',
    },
    10: {
      title: '售后已取消',
      description: '本次售后流程已经终止。',
      note: '当前无需继续处理。',
    },
  }
  return (
    content[currentStatus.value] || {
      title: '状态待确认',
      description: '请刷新页面获取最新售后状态。',
      note: '如状态持续异常，请检查服务端记录。',
    }
  )
})

function typeLabel(type) {
  return Number(type) === 1 ? '退货退款' : '免费维修'
}

function statusLabel(status) {
  return statusOptions.find((item) => item.value === Number(status))?.label || '状态未知'
}

function statusTagType(status) {
  const tone = statusTone(status)
  if (tone === 'danger') return 'danger'
  if (tone === 'success') return 'success'
  if (tone === 'pending') return 'warning'
  return 'info'
}

function statusTone(status) {
  const value = Number(status)
  if (value === 5) return 'success'
  if ([4, 8].includes(value)) return 'progress'
  if (value === 9) return 'danger'
  if ([6, 10].includes(value)) return 'muted'
  return 'pending'
}

function reasonLabel(reasonCode) {
  return reasonOptions[reasonCode] || '其他原因'
}

function operatorLabel(operatorType) {
  return { 1: '消费者', 2: '管理员', 3: '系统' }[Number(operatorType)] || '系统'
}

function deliveryLabel(deliveryMode) {
  return Number(deliveryMode) === 2 ? '送装一体' : '普通配送'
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

function createIdempotencyKey(prefix) {
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${token}`.slice(0, 64)
}

async function loadDetail() {
  loading.value = true
  pageError.value = ''
  orderError.value = ''
  try {
    const detail = await getAdminAfterSaleDetail(afterSaleId.value)
    afterSale.value = detail
    order.value = null
    if (detail.orderId) {
      try {
        order.value = await getAdminOrderDetail(detail.orderId)
      } catch (error) {
        orderError.value = error?.message || '订单快照加载失败'
      }
    }
  } catch (error) {
    afterSale.value = null
    order.value = null
    pageError.value = error?.message || '售后详情加载失败'
  } finally {
    loading.value = false
  }
}

function openReview() {
  Object.assign(reviewDialog, {
    visible: true,
    approved: true,
    reason: '',
    submitting: false,
  })
}

async function submitReview() {
  if (reviewDialog.submitting) return
  if (!reviewDialog.approved && !reviewDialog.reason) {
    ElMessage.warning('请填写拒绝原因')
    return
  }
  reviewDialog.submitting = true
  try {
    await reviewAdminAfterSale({
      afterSaleId: afterSale.value.afterSaleId,
      approved: reviewDialog.approved,
      reviewReason: reviewDialog.reason || null,
    })
    reviewDialog.visible = false
    ElMessage.success(reviewDialog.approved ? '售后申请已通过' : '售后申请已拒绝')
    await loadDetail()
  } catch (error) {
    ElMessage.error(error?.message || '售后审核失败')
  } finally {
    reviewDialog.submitting = false
  }
}

function openReceive() {
  Object.assign(receiveDialog, {
    visible: true,
    resellable: true,
    submitting: false,
  })
}

async function submitReceive() {
  if (receiveDialog.submitting) return
  receiveDialog.submitting = true
  try {
    await receiveAdminAfterSale({
      afterSaleId: afterSale.value.afterSaleId,
      resellable: receiveDialog.resellable,
    })
    receiveDialog.visible = false
    ElMessage.success('已确认退回商品')
    await loadDetail()
  } catch (error) {
    ElMessage.error(error?.message || '确认退回商品失败')
  } finally {
    receiveDialog.submitting = false
  }
}

function openRefund() {
  Object.assign(refundDialog, {
    visible: true,
    idempotencyKey: createIdempotencyKey('aftersale-refund'),
    submitting: false,
  })
}

async function submitRefund() {
  if (refundDialog.submitting) return
  refundDialog.submitting = true
  try {
    await completeAdminAfterSaleRefund({
      afterSaleId: afterSale.value.afterSaleId,
      idempotencyKey: refundDialog.idempotencyKey,
    })
    refundDialog.visible = false
    ElMessage.success('模拟退款已完成')
    await loadDetail()
  } catch (error) {
    ElMessage.error(error?.message || '模拟退款失败')
  } finally {
    refundDialog.submitting = false
  }
}

async function confirmStartRepair() {
  if (startingRepair.value) return
  try {
    await ElMessageBox.confirm(
      '确认商品已进入维修环节并开始记录维修时间吗？',
      '开始维修',
      {
        confirmButtonText: '开始维修',
        cancelButtonText: '取消',
        type: 'info',
      },
    )
  } catch {
    return
  }
  startingRepair.value = true
  try {
    await startAdminAfterSaleRepair(afterSale.value.afterSaleId)
    ElMessage.success('维修已开始')
    await loadDetail()
  } catch (error) {
    ElMessage.error(error?.message || '开始维修失败')
  } finally {
    startingRepair.value = false
  }
}

function openRepair() {
  Object.assign(repairDialog, {
    visible: true,
    success: true,
    result: '',
    idempotencyKey: createIdempotencyKey('aftersale-repair'),
    submitting: false,
  })
}

async function submitRepair() {
  if (repairDialog.submitting) return
  if (!repairDialog.result) {
    ElMessage.warning('请填写维修结果说明')
    return
  }
  repairDialog.submitting = true
  try {
    await finishAdminAfterSaleRepair({
      afterSaleId: afterSale.value.afterSaleId,
      success: repairDialog.success,
      result: repairDialog.result,
      idempotencyKey: repairDialog.idempotencyKey,
    })
    repairDialog.visible = false
    ElMessage.success(repairDialog.success ? '维修成功结果已提交' : '维修失败结果已提交')
    await loadDetail()
  } catch (error) {
    ElMessage.error(error?.message || '提交维修结果失败')
  } finally {
    repairDialog.submitting = false
  }
}

function openOrderDetail() {
  if (!afterSale.value?.orderId) return
  router.push(`/admin/orders/${afterSale.value.orderId}`)
}

onMounted(loadDetail)
</script>

<style scoped>
.after-sale-detail {
  width: 100%;
}

.detail-meta-line {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  color: #5f544a;
  font-size: 12px;
}

.detail-number {
  overflow: hidden;
  max-width: min(34vw, 420px);
  color: #3f352c;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-toolbar {
  align-items: center;
}

.page-toolbar__actions {
  flex-wrap: wrap;
}

.page-error {
  padding: 12px 14px;
  color: #9a4438;
  background: #f8ece9;
  border: 1px solid #eed3cd;
  border-radius: 6px;
  font-size: 12px;
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(330px, 390px);
  gap: 16px;
  align-items: start;
}

.detail-main,
.detail-side {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 16px;
}

.request-product {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 13px;
  padding-bottom: 17px;
  border-bottom: 1px solid #ece5df;
}

.request-image {
  display: inline-grid;
  flex: 0 0 58px;
  width: 58px;
  height: 52px;
  overflow: hidden;
  place-items: center;
  color: #7a563d;
  background: #f0ebe6;
  border-radius: 6px;
}

.request-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.request-product__copy {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.request-product__copy strong {
  overflow: hidden;
  color: #2d2318;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.request-product__copy small {
  overflow: hidden;
  color: #6f6257;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.refund-amount,
.repair-badge {
  flex: 0 0 auto;
  margin-left: auto;
  font-size: 15px;
  font-weight: 650;
  white-space: nowrap;
}

.refund-amount {
  color: #7a563d;
}

.repair-badge {
  padding: 5px 9px;
  color: #2e5040;
  background: #e8f0ec;
  border-radius: 5px;
  font-size: 12px;
}

.request-info {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0 20px;
  margin-top: 14px;
}

.request-info > div {
  min-width: 0;
  padding: 13px 0;
  border-top: 1px solid #eee7e1;
}

.request-info .wide {
  grid-column: 1 / -1;
}

.request-info dt {
  margin-bottom: 5px;
  color: #776a5f;
  font-size: 11px;
}

.request-info dd {
  margin: 0;
  color: #3f352c;
  font-size: 12px;
  line-height: 1.7;
}

.request-info .long-copy {
  color: #4f443a;
  line-height: 1.85;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.number-value {
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.evidence-section {
  padding-top: 15px;
  border-top: 1px solid #eee7e1;
}

.section-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.section-caption strong {
  color: #3f352c;
  font-size: 12px;
}

.section-caption span {
  color: #776a5f;
  font-size: 11px;
}

.evidence-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 10px;
}

.evidence-image {
  width: 100%;
  aspect-ratio: 1.18;
  overflow: hidden;
  background: #eee7df;
  border-radius: 6px;
}

.image-feedback {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  color: #776a5f;
  font-size: 11px;
}

.empty-inline {
  margin: 0;
  padding: 16px 0;
  color: #776a5f;
  font-size: 12px;
}

.timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline li {
  position: relative;
  display: flex;
  gap: 13px;
  min-height: 82px;
}

.timeline li:not(:last-child)::before {
  position: absolute;
  top: 13px;
  bottom: 0;
  left: 5px;
  width: 1px;
  background: #ded5cc;
  content: '';
}

.dot {
  z-index: 1;
  flex: 0 0 11px;
  width: 11px;
  height: 11px;
  margin-top: 4px;
  border: 2px solid #cfc3b8;
  border-radius: 50%;
  background: #fbf8f4;
}

.dot.pending {
  border-color: #846100;
  background: #846100;
  box-shadow: 0 0 0 4px #f4eedf;
}

.dot.progress {
  border-color: #7a563d;
  background: #7a563d;
}

.dot.success {
  border-color: #3f6a55;
  background: #3f6a55;
}

.dot.danger {
  border-color: #9c3936;
  background: #9c3936;
}

.dot.muted {
  border-color: #94877b;
  background: #94877b;
}

.timeline-copy {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 4px;
  padding-bottom: 16px;
}

.timeline-copy strong {
  color: #3f352c;
  font-size: 12px;
  font-weight: 600;
}

.timeline-copy p {
  margin: 0;
  color: #5f544a;
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.timeline-copy small {
  color: #897c70;
  font-size: 11px;
}

.snapshot-list {
  display: grid;
  gap: 11px;
}

.snapshot-list p {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin: 0;
  color: #776a5f;
  font-size: 11px;
}

.snapshot-list p strong {
  max-width: 68%;
  color: #3f352c;
  font-size: 11px;
  font-weight: 500;
  text-align: right;
  overflow-wrap: anywhere;
}

.snapshot-list p.wide {
  align-items: flex-start;
  flex-direction: column;
  gap: 4px;
}

.snapshot-list p.wide strong {
  max-width: 100%;
  text-align: left;
}

.snapshot-error {
  color: #9a4438 !important;
}

.next-step {
  display: grid;
  gap: 7px;
}

.next-step strong {
  color: #3f352c;
  font-size: 13px;
}

.next-step p {
  margin: 0;
  color: #5f544a;
  font-size: 12px;
  line-height: 1.7;
}

.next-step small {
  color: #846100;
  font-size: 11px;
  line-height: 1.6;
}

.refund-summary {
  display: grid;
  gap: 1px;
  overflow: hidden;
  margin-bottom: 18px;
  background: #e9e1d9;
  border-radius: 7px;
}

.refund-summary span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: #fbf8f4;
}

.refund-summary em {
  color: #675b50;
  font-size: 12px;
  font-style: normal;
}

.refund-summary strong {
  color: #2d2318;
  font-size: 13px;
  font-weight: 600;
}

.refund-summary .total {
  background: #f4f0ec;
}

.refund-summary .total strong {
  color: #7a563d;
  font-size: 18px;
}

.dialog-footnote {
  margin-top: 12px;
  color: #776a5f;
  font-size: 11px;
  line-height: 1.65;
}

@media (max-width: 1240px) {
  .request-info {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .detail-layout {
    grid-template-columns: minmax(0, 1fr) 330px;
  }
}

@media (max-width: 980px) {
  .detail-layout {
    grid-template-columns: 1fr;
  }

  .page-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 640px) {
  .detail-meta-line,
  .page-toolbar__actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .detail-number {
    max-width: 100%;
  }

  .request-product {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .refund-amount,
  .repair-badge {
    margin-left: 71px;
  }

  .request-info {
    grid-template-columns: 1fr;
  }

  .request-info .wide {
    grid-column: auto;
  }

  .evidence-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
