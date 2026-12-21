<script setup>
import { computed, reactive, ref, watch } from 'vue'
import {
  ArrowLeft,
  CalendarClock,
  CircleAlert,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileImage,
  MapPin,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Star,
  Stethoscope,
  X,
} from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import AccountShell from '@/components/account/AccountShell.vue'
import { confirmConsumerReceipt, submitConsumerAcceptance } from '@/api/commerce/fulfillments'
import {
  createConsumerAfterSale,
  listAfterSaleReasons,
  listConsumerAfterSales,
  listDiagnosisIssues,
} from '@/api/commerce/aftersales'
import {
  applyConsumerOrderCancellation,
  cancelUnpaidConsumerOrder,
  getConsumerOrderDetail,
  payConsumerOrder,
  withdrawConsumerOrderCancellation,
} from '@/api/commerce/orders'
import { createConsumerReview, listConsumerReviews } from '@/api/commerce/reviews'
import { getConsumerProductDetail } from '@/api/catalog/products'
import { uploadAfterSaleImage, uploadReviewImage } from '@/api/files'
import { useToast } from '@/composables/useToast'
import { formatPrice } from '@/data/catalog'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import {
  createIdempotencyKey,
  formatDateTime,
  getAppointmentStatusLabel,
  getDeliveryModeLabel,
  getExceptionStatusLabel,
  getFulfillmentStatusLabel,
  getFulfillmentStatusTone,
  getOrderStatusLabel,
  getOrderStatusTone,
  getTimelineTitle,
} from '@/lib/order-presenter'

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()

const order = ref(null)
const myReviews = ref([])
const myAfterSales = ref([])
const loading = ref(true)
const loadError = ref('')
const payDialogOpen = ref(false)
const cancelDialogOpen = ref(false)
const cancelMode = ref('unpaid')
const cancelReason = ref('')
const cancelError = ref('')
const operationError = ref('')
const processing = ref(false)
const payIdempotencyKey = ref('')
const reviewDialogOpen = ref(false)
const reviewSubmitting = ref(false)
const reviewTargetId = ref('')
const reviewFiles = ref([])
const reviewErrors = reactive({})
const reviewForm = reactive({
  rating: 5,
  content: '',
})
const afterSaleDrawerOpen = ref(false)
const afterSaleSubmitting = ref(false)
const afterSaleErrors = reactive({})
const afterSaleReasons = ref([])
const afterSaleTarget = ref(null)
const afterSaleProduct = ref(null)
const diagnosisIssues = ref([])
const diagnosisIssueId = ref('')
const diagnosisStepIndex = ref(0)
const diagnosisOpen = ref(false)
const afterSaleFiles = ref([])
const afterSaleForm = reactive({
  type: 1,
  quantity: 1,
  reasonCode: 'QUALITY',
  issueDesc: '',
})
const fulfillmentDrawerOpen = ref(false)
const acceptanceErrors = reactive({})
const acceptanceForm = reactive({
  quantityPassed: 1,
  appearancePassed: 1,
  installationPassed: 1,
  functionPassed: 1,
  cleanupPassed: 1,
  acceptanceRemark: '',
})

const acceptanceItems = [
  { key: 'quantityPassed', label: '数量与订单一致' },
  { key: 'appearancePassed', label: '外观无明显损伤' },
  { key: 'installationPassed', label: '安装位置与内容正确' },
  { key: 'functionPassed', label: '功能与结构正常' },
  { key: 'cleanupPassed', label: '现场清理完成' },
]

const statusLabel = computed(() => getOrderStatusLabel(order.value?.status))
const statusTone = computed(() => getOrderStatusTone(order.value?.status))
const deliveryModeLabel = computed(() => getDeliveryModeLabel(order.value?.deliveryMode))
const timeline = computed(() =>
  (order.value?.timeline || []).map((item) => ({
    ...item,
    title: getTimelineTitle(item),
    statusText: getOrderStatusLabel(item.toStatus),
    time: formatDateTime(item.createdAt),
  })),
)
const canPay = computed(() => Number(order.value?.status) === 1)
const canCancelUnpaid = computed(() => Number(order.value?.status) === 1)
const canApplyCancel = computed(() => Number(order.value?.status) === 2)
const canWithdrawCancel = computed(() => Number(order.value?.status) === 3)
const fulfillment = computed(() => order.value?.fulfillment ?? null)
const currentAppointment = computed(
  () =>
    fulfillment.value?.appointments?.find((appointment) => Number(appointment.status) === 1) ??
    null,
)
const fulfillmentStatusLabel = computed(() => getFulfillmentStatusLabel(fulfillment.value?.status))
const fulfillmentStatusTone = computed(() => getFulfillmentStatusTone(fulfillment.value?.status))
const activeExceptions = computed(
  () => fulfillment.value?.exceptions?.filter((exception) => Number(exception.status) === 1) ?? [],
)
const canConfirmDelivery = computed(
  () =>
    Number(order.value?.deliveryMode) === 1 &&
    Number(order.value?.status) === 6 &&
    Number(fulfillment.value?.status) === 6,
)
const canAcceptInstallation = computed(
  () =>
    Number(order.value?.deliveryMode) === 2 &&
    Number(order.value?.status) === 7 &&
    Number(fulfillment.value?.status) === 5,
)
const canOpenFulfillmentAction = computed(
  () => canConfirmDelivery.value || canAcceptInstallation.value,
)
const availableReasons = computed(() =>
  afterSaleReasons.value.filter((reason) =>
    Number(afterSaleForm.type) === 2 ? reason.repairAllowed : reason.returnAllowed,
  ),
)
const afterSaleAvailableQuantity = computed(() =>
  afterSaleTarget.value
    ? availableQuantityForItem(afterSaleTarget.value, Number(afterSaleForm.type))
    : 0,
)
const afterSaleRefundAmount = computed(() =>
  Number(afterSaleForm.type) === 1
    ? Number(afterSaleTarget.value?.unitPrice || 0) * Number(afterSaleForm.quantity || 0)
    : 0,
)
const selectedDiagnosisIssue = computed(() =>
  diagnosisIssues.value.find((issue) => String(issue.issueId) === String(diagnosisIssueId.value)),
)
const currentDiagnosisStep = computed(
  () => selectedDiagnosisIssue.value?.steps?.[diagnosisStepIndex.value] ?? null,
)
const fulfillmentDrawerTitle = computed(() => (canConfirmDelivery.value ? '确认收货' : '安装验收'))
const cancelTitle = computed(() => {
  if (cancelMode.value === 'unpaid') return '取消待支付订单'
  if (cancelMode.value === 'withdraw') return '撤回取消申请'
  return '申请取消订单'
})

function reviewForItem(item) {
  return myReviews.value.find((review) => String(review.orderItemId) === String(item.orderItemId))
}

function afterSalesForItem(item) {
  return myAfterSales.value.filter(
    (afterSale) => String(afterSale.orderItemId) === String(item.orderItemId),
  )
}

function activeAfterSaleQuantity(item) {
  return afterSalesForItem(item)
    .filter((afterSale) => [1, 2, 3, 4, 7, 8].includes(Number(afterSale.status)))
    .reduce((total, afterSale) => total + Number(afterSale.quantity || 0), 0)
}

function completedReturnQuantity(item) {
  return afterSalesForItem(item)
    .filter((afterSale) => Number(afterSale.afterSaleType) === 1 && Number(afterSale.status) === 5)
    .reduce((total, afterSale) => total + Number(afterSale.quantity || 0), 0)
}

function completedRepairQuantity(item) {
  return afterSalesForItem(item)
    .filter((afterSale) => Number(afterSale.afterSaleType) === 2 && Number(afterSale.status) === 5)
    .reduce((total, afterSale) => total + Number(afterSale.quantity || 0), 0)
}

function availableQuantityForItem(item, type) {
  const active = activeAfterSaleQuantity(item)
  const returned = completedReturnQuantity(item)
  const repaired = Number(type) === 2 ? completedRepairQuantity(item) : 0
  return Math.max(Number(item.quantity || 0) - returned - active - repaired, 0)
}

function canReviewItem(item) {
  return Number(order.value?.status) === 8 && !reviewForItem(item)
}

function canApplyAfterSale(item) {
  if (Number(order.value?.status) !== 8) return false
  return availableQuantityForItem(item, 1) > 0 || availableQuantityForItem(item, 2) > 0
}

function openReviewDialog(item) {
  reviewTargetId.value = String(item.orderItemId)
  Object.assign(reviewForm, {
    rating: 5,
    content: '',
  })
  reviewFiles.value = []
  Object.keys(reviewErrors).forEach((key) => delete reviewErrors[key])
  reviewDialogOpen.value = true
}

function captureReviewFiles(event) {
  const files = Array.from(event.target.files || []).slice(0, 6)
  const invalid = files.find(
    (file) =>
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024,
  )
  if (invalid) {
    reviewErrors.images = '仅支持 5 MB 以内的 JPG、PNG 或 WebP 图片'
    reviewFiles.value = []
    return
  }
  delete reviewErrors.images
  reviewFiles.value = files
}

async function uploadFiles(files, uploader) {
  const urls = []
  for (const file of files) {
    const result = await uploader(file)
    urls.push(result.url)
  }
  return urls
}

async function submitReview() {
  if (reviewSubmitting.value) return
  Object.keys(reviewErrors).forEach((key) => delete reviewErrors[key])
  if (!reviewForm.content.trim()) {
    reviewErrors.content = '请填写真实使用评价'
    return
  }
  reviewSubmitting.value = true
  try {
    let imageUrls = []
    try {
      imageUrls = await uploadFiles(reviewFiles.value, uploadReviewImage)
    } catch (error) {
      reviewErrors.images = error?.message || '评价图片上传失败，请重试'
      return
    }
    await createConsumerReview({
      orderItemId: Number(reviewTargetId.value),
      rating: reviewForm.rating,
      content: reviewForm.content.trim(),
      imageUrls,
    })
    reviewDialogOpen.value = false
    await loadOrder()
    showToast('评价已提交')
  } catch (error) {
    reviewErrors.content = error?.message || '评价提交失败'
  } finally {
    reviewSubmitting.value = false
  }
}

async function openAfterSaleDrawer(item) {
  afterSaleTarget.value = item
  afterSaleFiles.value = []
  diagnosisIssues.value = []
  diagnosisIssueId.value = ''
  diagnosisStepIndex.value = 0
  diagnosisOpen.value = false
  Object.assign(afterSaleForm, {
    type: 1,
    quantity: 1,
    reasonCode: 'QUALITY',
    issueDesc: '',
  })
  Object.keys(afterSaleErrors).forEach((key) => delete afterSaleErrors[key])
  try {
    if (!afterSaleReasons.value.length) {
      afterSaleReasons.value = await listAfterSaleReasons()
    }
    afterSaleProduct.value = await getConsumerProductDetail(item.productId)
    const reasons = afterSaleReasons.value.filter((reason) => reason.returnAllowed)
    if (reasons.length) afterSaleForm.reasonCode = reasons[0].code
    afterSaleDrawerOpen.value = true
  } catch (error) {
    showToast(error?.message || '售后申请信息加载失败')
  }
}

function selectAfterSaleType(type) {
  afterSaleForm.type = type
  afterSaleForm.quantity = 1
  diagnosisOpen.value = false
  diagnosisIssueId.value = ''
  const reasons = afterSaleReasons.value.filter((reason) =>
    Number(type) === 2 ? reason.repairAllowed : reason.returnAllowed,
  )
  afterSaleForm.reasonCode = reasons[0]?.code || ''
}

function captureAfterSaleFiles(event) {
  const files = Array.from(event.target.files || []).slice(0, 6)
  const invalid = files.find(
    (file) =>
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024,
  )
  if (invalid) {
    afterSaleErrors.images = '仅支持 5 MB 以内的 JPG、PNG 或 WebP 图片'
    afterSaleFiles.value = []
    return
  }
  delete afterSaleErrors.images
  afterSaleFiles.value = files
}

async function startDiagnosis() {
  if (!afterSaleProduct.value) return
  try {
    diagnosisIssues.value = await listDiagnosisIssues(afterSaleProduct.value.categoryId)
    diagnosisOpen.value = true
    diagnosisIssueId.value = ''
    diagnosisStepIndex.value = 0
    if (!diagnosisIssues.value.length) {
      showToast('当前商品暂未配置可用的自助诊断问题')
    }
  } catch (error) {
    showToast(error?.message || '诊断问题加载失败')
  }
}

function chooseDiagnosisIssue(issue) {
  diagnosisIssueId.value = String(issue.issueId)
  diagnosisStepIndex.value = 0
}

function nextDiagnosisStep() {
  const steps = selectedDiagnosisIssue.value?.steps || []
  if (!steps.length) return
  if (diagnosisStepIndex.value < steps.length - 1) {
    diagnosisStepIndex.value += 1
    return
  }
  afterSaleForm.type = 2
  afterSaleForm.reasonCode = 'DIAGNOSIS'
  afterSaleForm.issueDesc =
    afterSaleForm.issueDesc.trim() || `自助诊断：${selectedDiagnosisIssue.value.issueName} 未解决`
  diagnosisOpen.value = false
}

async function submitAfterSale() {
  if (afterSaleSubmitting.value || !afterSaleTarget.value) return
  Object.keys(afterSaleErrors).forEach((key) => delete afterSaleErrors[key])
  const available = availableQuantityForItem(afterSaleTarget.value, afterSaleForm.type)
  const quantity = Number(afterSaleForm.quantity || 0)
  if (quantity < 1 || quantity > available) {
    afterSaleErrors.quantity = `当前最多可申请 ${available} 件`
  }
  if (!afterSaleForm.reasonCode) {
    afterSaleErrors.reasonCode = '请选择售后原因'
  }
  if (!afterSaleForm.issueDesc.trim()) {
    afterSaleErrors.issueDesc = '请填写问题说明'
  }
  if (afterSaleForm.reasonCode === 'OTHER' && afterSaleForm.issueDesc.trim().length < 5) {
    afterSaleErrors.issueDesc = '其他原因需要填写完整说明'
  }
  if (Object.keys(afterSaleErrors).length) return
  afterSaleSubmitting.value = true
  try {
    let imageUrls = []
    try {
      imageUrls = await uploadFiles(afterSaleFiles.value, uploadAfterSaleImage)
    } catch (error) {
      afterSaleErrors.images = error?.message || '售后凭证上传失败，请重试'
      return
    }
    const result = await createConsumerAfterSale({
      orderItemId: Number(afterSaleTarget.value.orderItemId),
      afterSaleType: Number(afterSaleForm.type),
      quantity,
      reasonCode: afterSaleForm.reasonCode,
      issueDesc: afterSaleForm.issueDesc.trim(),
      imageUrls,
      diagnosisIssueId: diagnosisIssueId.value ? Number(diagnosisIssueId.value) : null,
    })
    afterSaleDrawerOpen.value = false
    await loadOrder()
    showToast('售后申请已提交')
    router.push(`/account/after-sales/${result.afterSaleId}`)
  } catch (error) {
    afterSaleErrors.issueDesc = error?.message || '售后申请提交失败'
    if (Number(error?.status) === 409) await loadOrder()
  } finally {
    afterSaleSubmitting.value = false
  }
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

async function loadOrder() {
  loading.value = true
  loadError.value = ''
  try {
    const [detail, reviewsResult, afterSalesResult] = await Promise.all([
      getConsumerOrderDetail(route.params.orderId),
      listConsumerReviews({ pageNum: 1, pageSize: 100, sortBy: 'latest' }),
      listConsumerAfterSales({ pageNum: 1, pageSize: 100 }),
    ])
    order.value = detail
    myReviews.value = reviewsResult.content || []
    myAfterSales.value = afterSalesResult.content || []
  } catch (error) {
    order.value = null
    loadError.value = error?.message || '订单详情加载失败'
  } finally {
    loading.value = false
  }
}

function openPayDialog() {
  payIdempotencyKey.value = ''
  operationError.value = ''
  payDialogOpen.value = true
}

async function confirmPay() {
  if (!order.value || processing.value) return
  processing.value = true
  operationError.value = ''
  try {
    if (!payIdempotencyKey.value) {
      payIdempotencyKey.value = createIdempotencyKey('consumer-pay')
    }
    order.value = await payConsumerOrder({
      orderId: order.value.orderId,
      idempotencyKey: payIdempotencyKey.value,
    })
    payDialogOpen.value = false
    showToast('支付成功')
  } catch (error) {
    operationError.value = error?.message || '支付失败'
    if (Number(error?.status) === 409) {
      await loadOrder()
    }
  } finally {
    processing.value = false
  }
}

function openCancelDialog(mode) {
  cancelMode.value = mode
  cancelReason.value = ''
  cancelError.value = ''
  operationError.value = ''
  cancelDialogOpen.value = true
}

async function confirmCancel() {
  if (!order.value || processing.value) return
  cancelError.value = ''
  operationError.value = ''
  if (cancelMode.value === 'apply' && !cancelReason.value.trim()) {
    cancelError.value = '申请取消需要填写原因'
    return
  }
  processing.value = true
  try {
    if (cancelMode.value === 'unpaid') {
      await cancelUnpaidConsumerOrder({
        orderId: order.value.orderId,
        reason: cancelReason.value.trim() || null,
      })
      showToast('订单已取消')
    } else if (cancelMode.value === 'apply') {
      await applyConsumerOrderCancellation({
        orderId: order.value.orderId,
        reason: cancelReason.value.trim(),
      })
      showToast('取消申请已提交，等待管理员审核')
    } else {
      await withdrawConsumerOrderCancellation({
        orderId: order.value.orderId,
        reason: '消费者撤回取消申请',
      })
      showToast('取消申请已撤回，订单恢复为待安排配送')
    }
    cancelDialogOpen.value = false
    await loadOrder()
  } catch (error) {
    operationError.value = error?.message || '订单状态操作失败'
    if (Number(error?.status) === 409) {
      await loadOrder()
    }
  } finally {
    processing.value = false
  }
}

function formatAppointment(appointment) {
  if (!appointment) return '待安排'
  return `${formatDateTime(appointment.appointmentStart)} 至 ${formatDateTime(
    appointment.appointmentEnd,
  )}`
}

function openFulfillmentDrawer() {
  Object.assign(acceptanceForm, {
    quantityPassed: 1,
    appearancePassed: 1,
    installationPassed: 1,
    functionPassed: 1,
    cleanupPassed: 1,
    acceptanceRemark: '',
  })
  Object.keys(acceptanceErrors).forEach((key) => delete acceptanceErrors[key])
  operationError.value = ''
  fulfillmentDrawerOpen.value = true
}

function hasAbnormalAcceptance() {
  return acceptanceItems.some((item) => Number(acceptanceForm[item.key]) === 2)
}

async function submitFulfillmentAction() {
  if (!order.value || processing.value) return
  Object.keys(acceptanceErrors).forEach((key) => delete acceptanceErrors[key])
  operationError.value = ''
  if (canAcceptInstallation.value) {
    if (hasAbnormalAcceptance() && !acceptanceForm.acceptanceRemark.trim()) {
      acceptanceErrors.acceptanceRemark = '存在异常项时必须填写验收说明'
      return
    }
  }
  processing.value = true
  try {
    if (canConfirmDelivery.value) {
      await confirmConsumerReceipt(order.value.orderId)
      showToast('已确认收货，订单完成')
    } else {
      await submitConsumerAcceptance({
        orderId: order.value.orderId,
        quantityPassed: acceptanceForm.quantityPassed,
        appearancePassed: acceptanceForm.appearancePassed,
        installationPassed: acceptanceForm.installationPassed,
        functionPassed: acceptanceForm.functionPassed,
        cleanupPassed: acceptanceForm.cleanupPassed,
        acceptanceRemark: acceptanceForm.acceptanceRemark.trim() || null,
      })
      showToast(
        hasAbnormalAcceptance() ? '验收异常已提交，商家将继续跟进' : '安装验收通过，订单已完成',
      )
    }
    fulfillmentDrawerOpen.value = false
    await loadOrder()
  } catch (error) {
    operationError.value = error?.message || '操作失败，请稍后重试'
    if (Number(error?.status) === 409) {
      await loadOrder()
    }
  } finally {
    processing.value = false
  }
}

watch(() => route.params.orderId, loadOrder, { immediate: true })
</script>

<template>
  <AccountShell
    active="orders"
    title="订单详情"
    description="查看订单明细、金额、收货地址和配送进度，并按当前状态完成支付或取消申请。"
  >
    <div v-if="loading" class="detail-loading" aria-live="polite">
      <span></span>
      <p>正在读取订单详情…</p>
    </div>

    <template v-else-if="order">
      <div class="order-detail-top">
        <RouterLink class="text-button" to="/account/orders">
          <ArrowLeft :size="15" :stroke-width="1.5" />
          返回订单列表
        </RouterLink>
        <div class="order-detail-actions">
          <button
            v-if="canCancelUnpaid"
            class="storefront-button storefront-button--ghost"
            type="button"
            @click="openCancelDialog('unpaid')"
          >
            取消订单
          </button>
          <button
            v-if="canApplyCancel"
            class="storefront-button storefront-button--ghost"
            type="button"
            @click="openCancelDialog('apply')"
          >
            申请取消
          </button>
          <button
            v-if="canWithdrawCancel"
            class="storefront-button storefront-button--ghost"
            type="button"
            @click="openCancelDialog('withdraw')"
          >
            <RotateCcw :size="16" :stroke-width="1.5" />
            撤回取消申请
          </button>
          <button
            v-if="canOpenFulfillmentAction"
            class="storefront-button"
            type="button"
            @click="openFulfillmentDrawer"
          >
            <ClipboardCheck :size="16" :stroke-width="1.5" />
            {{ canConfirmDelivery ? '确认收货' : '安装验收' }}
          </button>
          <button v-if="canPay" class="storefront-button" type="button" @click="openPayDialog">
            <CreditCard :size="16" :stroke-width="1.5" />
            去支付
          </button>
        </div>
      </div>

      <section class="order-detail-summary">
        <div>
          <p class="storefront-eyebrow">ORDER STATUS</p>
          <h2>{{ statusLabel }}</h2>
          <p>订单号 {{ order.orderNo }} · 创建于 {{ formatDateTime(order.createdAt) }}</p>
        </div>
        <span class="status-badge" :class="statusTone ? `status-badge--${statusTone}` : ''">
          {{ statusLabel }}
        </span>
      </section>

      <div class="order-detail-grid">
        <div class="order-detail-main">
          <section class="order-panel">
            <div class="order-panel-heading">
              <h3>购买商品</h3>
              <span>{{ order.items.length }} 种家具</span>
            </div>
            <article v-for="item in order.items" :key="item.orderItemId" class="order-product">
              <RouterLink :to="`/products/${item.productId}`">
                <div class="order-product-image">
                  <img
                    v-if="item.imageUrl"
                    v-image-state
                    :src="resolveMediaUrl(item.imageUrl)"
                    :alt="item.productName"
                    loading="lazy"
                    @error="hideBrokenImage"
                  />
                  <ShoppingBag v-else :size="22" :stroke-width="1.3" />
                </div>
              </RouterLink>
              <div>
                <p>{{ item.specText }}</p>
                <RouterLink :to="`/products/${item.productId}`">
                  {{ item.productName }}
                </RouterLink>
                <span> 数量 {{ item.quantity }} · 单价 {{ formatPrice(item.unitPrice) }} </span>
              </div>
              <strong>{{ formatPrice(item.itemAmount) }}</strong>
              <div v-if="Number(order.status) === 8" class="order-complete-actions">
                <button v-if="reviewForItem(item)" class="text-button" type="button" disabled>
                  <Star :size="14" :stroke-width="1.5" />
                  已评价
                </button>
                <button v-else class="text-button" type="button" @click="openReviewDialog(item)">
                  <Star :size="14" :stroke-width="1.5" />
                  评价
                </button>
                <button
                  v-if="canApplyAfterSale(item)"
                  class="text-button"
                  type="button"
                  @click="openAfterSaleDrawer(item)"
                >
                  <RotateCcw :size="14" :stroke-width="1.5" />
                  申请售后
                </button>
                <span v-else-if="activeAfterSaleQuantity(item)" class="order-action-note">
                  售后处理中
                </span>
              </div>
            </article>
          </section>

          <section v-if="fulfillment" class="order-panel fulfillment-panel">
            <div class="order-panel-heading">
              <h3>配送与安装进度</h3>
              <span
                class="status-badge"
                :class="fulfillmentStatusTone ? `status-badge--${fulfillmentStatusTone}` : ''"
              >
                {{ fulfillmentStatusLabel }}
              </span>
            </div>

            <div class="fulfillment-overview">
              <div>
                <span>当前预约</span>
                <strong>{{ formatAppointment(currentAppointment) }}</strong>
              </div>
              <div>
                <span>配送负责人</span>
                <strong>
                  {{ fulfillment.deliveryName || '待安排' }}
                  <small>{{ fulfillment.deliveryMobile || '' }}</small>
                </strong>
              </div>
              <div v-if="Number(fulfillment.deliveryMode) === 2">
                <span>安装负责人</span>
                <strong>
                  {{ fulfillment.installName || '待安排' }}
                  <small>{{ fulfillment.installMobile || '' }}</small>
                </strong>
              </div>
              <div>
                <span>
                  {{ order.confirmType === 2 ? '系统确认时间' : '服务完成时间' }}
                </span>
                <strong>
                  {{
                    formatDateTime(
                      fulfillment.completedAt || order.completedAt || order.confirmedAt,
                    ) || '尚未完成'
                  }}
                </strong>
              </div>
            </div>

            <div v-if="fulfillment.adminRemark" class="fulfillment-note">
              <strong>商家服务备注</strong>
              <p>{{ fulfillment.adminRemark }}</p>
            </div>

            <div
              v-if="fulfillment.completedResult || fulfillment.acceptance?.acceptanceRemark"
              class="fulfillment-note"
            >
              <strong>完成与验收说明</strong>
              <p>{{ fulfillment.completedResult || fulfillment.acceptance.acceptanceRemark }}</p>
            </div>

            <div
              v-if="fulfillment.confirmDeadline && !order.confirmedAt"
              class="fulfillment-deadline"
            >
              <Clock :size="15" :stroke-width="1.5" />
              <span>
                如未操作，系统将在
                {{ formatDateTime(fulfillment.confirmDeadline) }}
                自动确认
              </span>
            </div>

            <div v-if="activeExceptions.length" class="fulfillment-alert" role="alert">
              <CircleAlert :size="18" :stroke-width="1.5" />
              <div>
                <strong>当前存在配送或安装异常</strong>
                <p>
                  {{
                    activeExceptions
                      .map((item) => item.exceptionDesc)
                      .filter(Boolean)
                      .join('；')
                  }}
                </p>
              </div>
            </div>

            <div v-if="fulfillment.appointments?.length" class="fulfillment-history">
              <div class="fulfillment-history-heading">
                <CalendarClock :size="16" :stroke-width="1.5" />
                <strong>预约与改约记录</strong>
              </div>
              <article
                v-for="appointment in fulfillment.appointments"
                :key="appointment.appointmentId"
              >
                <div>
                  <strong>{{ formatAppointment(appointment) }}</strong>
                  <span>
                    {{ appointment.changeReason || getAppointmentStatusLabel(appointment.status) }}
                  </span>
                </div>
                <small>{{ getAppointmentStatusLabel(appointment.status) }}</small>
              </article>
            </div>

            <div v-if="fulfillment.exceptions?.length" class="fulfillment-history">
              <div class="fulfillment-history-heading">
                <CircleAlert :size="16" :stroke-width="1.5" />
                <strong>异常处理记录</strong>
              </div>
              <article v-for="exception in fulfillment.exceptions" :key="exception.exceptionId">
                <div>
                  <strong>{{ exception.exceptionType }}</strong>
                  <span>{{ exception.exceptionDesc }}</span>
                  <span v-if="exception.resolutionDesc">
                    处理结果：{{ exception.resolutionDesc }}
                  </span>
                </div>
                <small>{{ getExceptionStatusLabel(exception.status) }}</small>
              </article>
            </div>
          </section>

          <section class="order-panel">
            <div class="order-panel-heading">
              <h3>状态时间线</h3>
              <Clock :size="18" :stroke-width="1.4" />
            </div>
            <div v-if="timeline.length" class="timeline">
              <div v-for="item in timeline" :key="item.logId" class="timeline-item is-done">
                <span class="timeline-dot"></span>
                <div class="timeline-copy">
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.statusText }} · {{ item.time }}</span>
                </div>
              </div>
            </div>
            <p v-else class="order-panel-empty">暂无状态记录</p>
          </section>
        </div>

        <aside class="order-detail-side">
          <section class="order-panel">
            <div class="order-panel-heading">
              <h3>收货地址</h3>
              <MapPin :size="17" :stroke-width="1.4" />
            </div>
            <strong>
              {{ order.receiverName }} · {{ order.receiverMobile }}
              <span v-if="order.addressTag">{{ order.addressTag }}</span>
            </strong>
            <p>
              {{ order.province }} {{ order.city }} {{ order.district }}
              {{ order.detailAddress }}
            </p>
          </section>

          <section class="order-panel">
            <div class="order-panel-heading">
              <h3>金额与送装</h3>
              <PackageCheck :size="17" :stroke-width="1.4" />
            </div>
            <div class="summary-lines">
              <div class="summary-line">
                <span>商品金额</span>
                <strong>{{ formatPrice(order.productAmount) }}</strong>
              </div>
              <div class="summary-line">
                <span>送装服务费</span>
                <strong>{{ formatPrice(order.serviceFee) }}</strong>
              </div>
              <div class="summary-line">
                <span>配送方式</span>
                <strong>{{ deliveryModeLabel }}</strong>
              </div>
              <div class="summary-line summary-line--total">
                <span>订单金额</span>
                <strong>{{ formatPrice(order.payableAmount) }}</strong>
              </div>
            </div>
          </section>

          <section v-if="order.payment" class="order-panel">
            <div class="order-panel-heading">
              <h3>支付记录</h3>
            </div>
            <div class="order-meta-lines">
              <span>订单支付</span>
              <strong>{{ formatPrice(order.payment.payAmount) }}</strong>
              <small>{{ formatDateTime(order.payment.paidAt) }}</small>
            </div>
          </section>

          <section v-if="order.cancelRequest" class="order-panel">
            <div class="order-panel-heading">
              <h3>取消申请</h3>
            </div>
            <div class="order-meta-lines">
              <span>{{ order.cancelRequest.applyReason }}</span>
              <small>{{ formatDateTime(order.cancelRequest.createdAt) }}</small>
              <small v-if="order.cancelRequest.reviewReason">
                审核说明：{{ order.cancelRequest.reviewReason }}
              </small>
            </div>
          </section>

          <section v-if="order.refunds?.length" class="order-panel">
            <div class="order-panel-heading">
              <h3>退款记录</h3>
            </div>
            <article v-for="refund in order.refunds" :key="refund.refundId" class="refund-record">
              <span>退款完成</span>
              <strong>{{ formatPrice(refund.refundAmount) }}</strong>
              <small>{{ formatDateTime(refund.completedAt) }}</small>
            </article>
          </section>
        </aside>
      </div>
    </template>

    <div v-else class="empty-state">
      <PackageCheck :size="36" :stroke-width="1.3" />
      <h2>没有找到这笔订单</h2>
      <p>{{ loadError || '订单可能不存在，或不属于当前账户。' }}</p>
      <RouterLink class="storefront-button" to="/account/orders"> 返回订单列表 </RouterLink>
      <button class="text-button detail-retry" type="button" @click="loadOrder">
        <RefreshCw :size="14" :stroke-width="1.5" />
        重新加载
      </button>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="payDialogOpen" class="modal-backdrop" @click.self="payDialogOpen = false"></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="payDialogOpen"
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="pay-title">确认支付</h2>
              <p>确认后立即支付成功，不接入真实支付渠道，也不会产生实际扣款。</p>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="payDialogOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>
          <div class="pay-amount">
            <span>应付金额</span>
            <strong>{{ formatPrice(order?.payableAmount) }}</strong>
          </div>
          <p v-if="operationError" class="field-error operation-error">
            {{ operationError }}
          </p>
          <div class="dialog-actions">
            <button
              class="storefront-button storefront-button--ghost"
              type="button"
              @click="payDialogOpen = false"
            >
              暂不支付
            </button>
            <button
              class="storefront-button"
              type="button"
              :disabled="processing"
              @click="confirmPay"
            >
              {{ processing ? '正在支付…' : '确认支付' }}
            </button>
          </div>
        </section>
      </Transition>

      <Transition name="fade">
        <div
          v-if="cancelDialogOpen"
          class="modal-backdrop"
          @click.self="cancelDialogOpen = false"
        ></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="cancelDialogOpen"
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="cancel-title">{{ cancelTitle }}</h2>
              <p>
                {{
                  cancelMode === 'unpaid'
                    ? '待支付订单取消后将无法继续付款。'
                    : cancelMode === 'apply'
                      ? '已支付但尚未安排配送的订单需提交原因，由商家确认。'
                      : '撤回后订单恢复为待安排配送，仍可重新申请取消。'
                }}
              </p>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="cancelDialogOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>

          <div
            v-if="cancelMode !== 'withdraw'"
            class="form-field"
            :class="{ 'has-error': cancelError }"
          >
            <label for="cancel-reason">
              {{ cancelMode === 'apply' ? '取消原因' : '取消原因（选填）' }}
            </label>
            <textarea
              id="cancel-reason"
              v-model="cancelReason"
              maxlength="255"
              :placeholder="cancelMode === 'apply' ? '请说明取消原因' : '可填写取消原因'"
            ></textarea>
            <span v-if="cancelError" class="field-error">{{ cancelError }}</span>
          </div>
          <p v-if="operationError" class="field-error operation-error">
            {{ operationError }}
          </p>
          <div class="dialog-actions">
            <button
              class="storefront-button storefront-button--ghost"
              type="button"
              @click="cancelDialogOpen = false"
            >
              {{ cancelMode === 'withdraw' ? '保留申请' : '保留订单' }}
            </button>
            <button
              class="storefront-button"
              type="button"
              :disabled="processing"
              @click="confirmCancel"
            >
              {{
                processing
                  ? '正在处理…'
                  : cancelMode === 'apply'
                    ? '提交申请'
                    : cancelMode === 'withdraw'
                      ? '确认撤回'
                      : '确认取消'
              }}
            </button>
          </div>
        </section>
      </Transition>

      <Transition name="fade">
        <div
          v-if="fulfillmentDrawerOpen"
          class="drawer-backdrop"
          @click.self="fulfillmentDrawerOpen = false"
        ></div>
      </Transition>
      <Transition name="drawer">
        <aside
          v-if="fulfillmentDrawerOpen"
          class="side-drawer fulfillment-drawer"
          :aria-label="fulfillmentDrawerTitle"
        >
          <header class="drawer-header">
            <div>
              <p class="storefront-eyebrow">FULFILLMENT ACCEPTANCE</p>
              <h2>{{ fulfillmentDrawerTitle }}</h2>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="fulfillmentDrawerOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>

          <div class="drawer-body">
            <div v-if="canConfirmDelivery" class="fulfillment-confirm-card">
              <ClipboardCheck :size="28" :stroke-width="1.3" />
              <h3>确认已经收到全部家具？</h3>
              <p>
                配送负责人
                {{ fulfillment?.deliveryName || '未记录' }}
                <span v-if="fulfillment?.deliveryMobile"> · {{ fulfillment.deliveryMobile }} </span>
              </p>
              <small> 确认后订单完成，可继续评价或申请售后。 </small>
            </div>

            <template v-else>
              <p class="drawer-intro">
                请逐项确认数量、外观、安装位置、功能和现场清理。任一异常项需填写验收说明。
              </p>
              <div class="acceptance-list">
                <article v-for="item in acceptanceItems" :key="item.key">
                  <div>
                    <strong>{{ item.label }}</strong>
                    <span
                      class="status-badge"
                      :class="
                        Number(acceptanceForm[item.key]) === 2
                          ? 'status-badge--danger'
                          : 'status-badge--success'
                      "
                    >
                      {{ Number(acceptanceForm[item.key]) === 2 ? '异常' : '通过' }}
                    </span>
                  </div>
                  <div class="acceptance-actions">
                    <button
                      type="button"
                      :class="{ 'is-active': Number(acceptanceForm[item.key]) === 1 }"
                      @click="acceptanceForm[item.key] = 1"
                    >
                      通过
                    </button>
                    <button
                      type="button"
                      :class="{ 'is-active': Number(acceptanceForm[item.key]) === 2 }"
                      @click="acceptanceForm[item.key] = 2"
                    >
                      异常
                    </button>
                  </div>
                </article>
              </div>
              <div class="form-field" :class="{ 'has-error': acceptanceErrors.acceptanceRemark }">
                <label for="acceptance-remark">
                  验收说明
                  {{ hasAbnormalAcceptance() ? '（异常必填）' : '（选填）' }}
                </label>
                <textarea
                  id="acceptance-remark"
                  v-model="acceptanceForm.acceptanceRemark"
                  maxlength="500"
                  placeholder="填写现场验收情况或异常说明"
                ></textarea>
                <span v-if="acceptanceErrors.acceptanceRemark" class="field-error">
                  {{ acceptanceErrors.acceptanceRemark }}
                </span>
              </div>
            </template>

            <div v-if="fulfillment?.confirmDeadline" class="fulfillment-deadline drawer-deadline">
              <Clock :size="15" :stroke-width="1.5" />
              <span> 自动确认时间：{{ formatDateTime(fulfillment.confirmDeadline) }} </span>
            </div>
            <p v-if="operationError" class="field-error operation-error">
              {{ operationError }}
            </p>
          </div>

          <footer class="drawer-footer">
            <button
              class="storefront-button"
              type="button"
              :disabled="processing"
              @click="submitFulfillmentAction"
            >
              {{
                processing
                  ? '正在提交…'
                  : canConfirmDelivery
                    ? '确认收货'
                    : hasAbnormalAcceptance()
                      ? '提交异常'
                      : '全部通过并确认收货'
              }}
            </button>
          </footer>
        </aside>
      </Transition>

      <Transition name="fade">
        <div
          v-if="reviewDialogOpen"
          class="modal-backdrop"
          @click.self="reviewDialogOpen = false"
        ></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="reviewDialogOpen"
          class="dialog dialog--wide review-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="review-title">提交商品评价</h2>
              <p>每个订单商品只能评价一次。评价将使用公开昵称展示。</p>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="reviewDialogOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>
          <form class="form-stack" novalidate @submit.prevent="submitReview">
            <div class="form-field">
              <span>评分</span>
              <div class="rating-buttons">
                <button
                  v-for="star in 5"
                  :key="star"
                  type="button"
                  :aria-label="`${star} 星`"
                  :class="{ 'is-active': reviewForm.rating >= star }"
                  @click="reviewForm.rating = star"
                >
                  <Star :size="24" :stroke-width="1.4" />
                </button>
              </div>
            </div>
            <div class="form-field" :class="{ 'has-error': reviewErrors.content }">
              <label for="review-content">使用评价</label>
              <textarea
                id="review-content"
                v-model="reviewForm.content"
                maxlength="1000"
                placeholder="说说实际使用、材质、尺寸或配送安装体验"
              ></textarea>
              <span v-if="reviewErrors.content" class="field-error">
                {{ reviewErrors.content }}
              </span>
              <span class="field-hint">{{ reviewForm.content.length }} / 1000</span>
            </div>
            <div class="form-field">
              <span>图片（最多 6 张）</span>
              <label class="upload-button">
                <FileImage :size="18" :stroke-width="1.5" />
                选择图片
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  @change="captureReviewFiles"
                />
              </label>
              <span class="field-hint">
                {{ reviewFiles.length ? `已选择 ${reviewFiles.length} 张图片` : '未选择图片' }}
              </span>
              <span v-if="reviewErrors.images" class="field-error">
                {{ reviewErrors.images }}
              </span>
            </div>
            <div class="dialog-actions">
              <button
                class="storefront-button storefront-button--ghost"
                type="button"
                @click="reviewDialogOpen = false"
              >
                取消
              </button>
              <button class="storefront-button" type="submit" :disabled="reviewSubmitting">
                {{ reviewSubmitting ? '正在提交…' : '提交评价' }}
              </button>
            </div>
          </form>
        </section>
      </Transition>

      <Transition name="fade">
        <div
          v-if="afterSaleDrawerOpen"
          class="drawer-backdrop"
          @click.self="afterSaleDrawerOpen = false"
        ></div>
      </Transition>
      <Transition name="drawer">
        <aside
          v-if="afterSaleDrawerOpen"
          class="side-drawer after-sale-drawer"
          aria-label="申请售后"
        >
          <header class="drawer-header">
            <div>
              <p class="storefront-eyebrow">AFTER-SALES REQUEST</p>
              <h2>申请售后</h2>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="afterSaleDrawerOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>
          <div class="drawer-body">
            <div class="after-sale-target">
              <strong>{{ afterSaleTarget?.productName }}</strong>
              <span>请选择售后类型与原因</span>
            </div>

            <div class="form-field">
              <span>售后类型</span>
              <div class="segmented after-sale-type-switch">
                <button
                  type="button"
                  :class="{ 'is-active': Number(afterSaleForm.type) === 1 }"
                  @click="selectAfterSaleType(1)"
                >
                  退货退款
                </button>
                <button
                  type="button"
                  :class="{ 'is-active': Number(afterSaleForm.type) === 2 }"
                  @click="selectAfterSaleType(2)"
                >
                  免费维修
                </button>
              </div>
            </div>

            <div class="form-field" :class="{ 'has-error': afterSaleErrors.reasonCode }">
              <span>申请原因</span>
              <div class="reason-options">
                <button
                  v-for="reason in availableReasons"
                  :key="reason.code"
                  type="button"
                  :class="{ 'is-active': afterSaleForm.reasonCode === reason.code }"
                  @click="afterSaleForm.reasonCode = reason.code"
                >
                  {{ reason.label }}
                </button>
              </div>
              <span v-if="afterSaleErrors.reasonCode" class="field-error">
                {{ afterSaleErrors.reasonCode }}
              </span>
            </div>

            <div class="field-grid">
              <div class="form-field" :class="{ 'has-error': afterSaleErrors.quantity }">
                <label for="after-sale-quantity">申请数量</label>
                <input
                  id="after-sale-quantity"
                  v-model.number="afterSaleForm.quantity"
                  type="number"
                  min="1"
                  :max="afterSaleAvailableQuantity"
                />
                <span class="field-hint"> 当前最多可申请 {{ afterSaleAvailableQuantity }} 件 </span>
                <span v-if="afterSaleErrors.quantity" class="field-error">
                  {{ afterSaleErrors.quantity }}
                </span>
              </div>
              <div class="form-field">
                <label for="after-sale-refund">退款金额</label>
                <input
                  id="after-sale-refund"
                  :value="
                    Number(afterSaleForm.type) === 1
                      ? formatPrice(afterSaleRefundAmount)
                      : '维修不涉及退款'
                  "
                  type="text"
                  readonly
                />
              </div>
            </div>

            <div v-if="Number(afterSaleForm.type) === 2" class="diagnosis-card">
              <div>
                <strong>
                  <Stethoscope :size="16" :stroke-width="1.5" />
                  自助诊断
                </strong>
                <p>按商品分类的线性步骤检查问题，不改变订单或售后状态。</p>
              </div>
              <button class="text-button" type="button" @click="startDiagnosis">开始诊断</button>
            </div>

            <div v-if="diagnosisOpen" class="diagnosis-panel">
              <div v-if="!diagnosisIssues.length" class="diagnosis-empty">
                当前商品暂未配置可用的自助诊断问题。
              </div>
              <template v-else>
                <div class="diagnosis-issue-options">
                  <button
                    v-for="issue in diagnosisIssues"
                    :key="issue.issueId"
                    type="button"
                    :class="{
                      'is-active': String(diagnosisIssueId) === String(issue.issueId),
                    }"
                    @click="chooseDiagnosisIssue(issue)"
                  >
                    {{ issue.issueName }}
                  </button>
                </div>
                <div v-if="currentDiagnosisStep" class="diagnosis-step">
                  <span>
                    步骤 {{ diagnosisStepIndex + 1 }} /
                    {{ selectedDiagnosisIssue.steps.length }}
                  </span>
                  <h3>{{ currentDiagnosisStep.stepTitle }}</h3>
                  <p>{{ currentDiagnosisStep.stepContent }}</p>
                  <img
                    v-if="currentDiagnosisStep.imageUrl"
                    v-image-state
                    :src="resolveMediaUrl(currentDiagnosisStep.imageUrl)"
                    :alt="currentDiagnosisStep.stepTitle"
                    loading="lazy"
                  />
                  <button class="storefront-button" type="button" @click="nextDiagnosisStep">
                    {{
                      diagnosisStepIndex === selectedDiagnosisIssue.steps.length - 1
                        ? '仍未解决，继续维修申请'
                        : '下一步'
                    }}
                  </button>
                </div>
              </template>
            </div>

            <div class="form-field" :class="{ 'has-error': afterSaleErrors.issueDesc }">
              <label for="after-sale-issue">问题说明</label>
              <textarea
                id="after-sale-issue"
                v-model="afterSaleForm.issueDesc"
                maxlength="1000"
                placeholder="请描述使用时间、问题现象和已尝试的处理方式"
              ></textarea>
              <span v-if="afterSaleErrors.issueDesc" class="field-error">
                {{ afterSaleErrors.issueDesc }}
              </span>
            </div>

            <div class="form-field">
              <span>凭证图片（最多 6 张）</span>
              <label class="upload-button">
                <FileImage :size="18" :stroke-width="1.5" />
                选择图片
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  @change="captureAfterSaleFiles"
                />
              </label>
              <span class="field-hint">
                {{
                  afterSaleFiles.length ? `已选择 ${afterSaleFiles.length} 张图片` : '未选择图片'
                }}
              </span>
              <span v-if="afterSaleErrors.images" class="field-error">
                {{ afterSaleErrors.images }}
              </span>
            </div>
          </div>
          <footer class="drawer-footer">
            <button
              class="storefront-button"
              type="button"
              :disabled="afterSaleSubmitting || !afterSaleAvailableQuantity"
              @click="submitAfterSale"
            >
              {{
                afterSaleSubmitting
                  ? '正在提交…'
                  : Number(afterSaleForm.type) === 2
                    ? '提交维修申请'
                    : '提交退货退款申请'
              }}
            </button>
          </footer>
        </aside>
      </Transition>
    </Teleport>
  </AccountShell>
</template>

<style scoped>
.detail-loading {
  display: grid;
  min-height: 420px;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.detail-loading span {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: detail-spin 800ms linear infinite;
}

.order-detail-top {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--store-line);
}

.order-detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.order-detail-summary {
  display: flex;
  gap: 30px;
  align-items: flex-end;
  justify-content: space-between;
  padding-block: 42px;
}

.order-detail-summary h2 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 46px;
  font-weight: 500;
}

.order-detail-summary p:last-child {
  margin: 10px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 24px;
  align-items: start;
}

.order-detail-main,
.order-detail-side {
  display: grid;
  gap: 20px;
}

.order-panel {
  padding: 24px;
  background: rgb(251 248 244 / 72%);
}

.order-panel-heading {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--store-line);
}

.order-panel-heading h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 500;
}

.order-panel-heading span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.order-product {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding-block: 18px;
  border-bottom: 1px solid var(--store-line);
}

.order-product-image {
  display: grid;
  width: 112px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.order-product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.order-product > div:nth-child(2) {
  min-width: 0;
}

.order-product p {
  overflow: hidden;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-product > div > a {
  display: block;
  overflow: hidden;
  margin-top: 7px;
  color: var(--store-ink);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 22px;
  font-weight: 500;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-product > div > span {
  display: block;
  margin-top: 7px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-product > strong {
  font-size: 12px;
}

.order-complete-actions {
  display: flex;
  grid-column: 2 / -1;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
}

.order-complete-actions .text-button {
  font-size: 10px;
}

.order-complete-actions .text-button:disabled {
  color: var(--store-ink-soft);
  cursor: default;
}

.order-action-note {
  color: var(--store-walnut);
  font-size: 9px;
}

.order-panel-empty {
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.timeline {
  display: grid;
  gap: 0;
  margin-top: 20px;
}

.timeline-item {
  position: relative;
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 12px;
  padding-bottom: 22px;
}

.timeline-item:not(:last-child)::before {
  position: absolute;
  top: 9px;
  bottom: 0;
  left: 4px;
  width: 1px;
  background: var(--store-line);
  content: '';
}

.timeline-dot {
  position: relative;
  z-index: 1;
  width: 9px;
  height: 9px;
  margin-top: 5px;
  background: var(--store-walnut);
  border-radius: 50%;
}

.timeline-copy strong,
.timeline-copy span {
  display: block;
}

.timeline-copy strong {
  font-size: 12px;
}

.timeline-copy span {
  margin-top: 6px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.order-detail-side strong {
  display: block;
  margin-top: 18px;
  font-size: 12px;
}

.order-detail-side strong span {
  margin-left: 8px;
  padding: 3px 6px;
  color: var(--store-walnut);
  background: rgb(122 86 61 / 9%);
  font-size: 8px;
}

.order-detail-side p {
  margin: 10px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.7;
}

.order-detail-side .summary-lines {
  margin-top: 20px;
}

.order-meta-lines {
  display: grid;
  gap: 9px;
  margin-top: 18px;
}

.order-meta-lines span,
.order-meta-lines small {
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.6;
}

.order-meta-lines strong {
  margin: 0;
  font-size: 20px;
}

.refund-record {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px 12px;
  padding-block: 14px;
  border-bottom: 1px solid var(--store-line);
}

.refund-record span {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.refund-record strong {
  margin: 0;
  font-size: 13px;
}

.refund-record small {
  grid-column: 1 / -1;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.order-panel-heading .status-badge {
  padding-inline: 9px;
  font-size: 10px;
}

.fulfillment-overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin-top: 20px;
  overflow: hidden;
  background: var(--store-line);
}

.fulfillment-overview > div {
  min-width: 0;
  padding: 15px;
  background: var(--store-sand);
}

.fulfillment-overview span,
.fulfillment-overview strong {
  display: block;
}

.fulfillment-overview span {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.fulfillment-overview strong {
  margin-top: 6px;
  overflow: hidden;
  color: var(--store-ink);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fulfillment-overview strong small {
  margin-left: 6px;
  color: var(--store-ink-soft);
  font-size: 10px;
  font-weight: 400;
}

.fulfillment-note,
.fulfillment-deadline,
.fulfillment-alert {
  margin-top: 14px;
  padding: 14px;
  background: rgb(122 86 61 / 6%);
}

.fulfillment-note strong {
  font-size: 11px;
}

.fulfillment-note p,
.fulfillment-alert p {
  margin: 6px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.7;
}

.fulfillment-deadline {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--store-walnut);
  font-size: 10px;
}

.fulfillment-alert {
  display: flex;
  gap: 10px;
  color: #9a4438;
  background: rgb(156 57 54 / 8%);
}

.fulfillment-alert strong {
  font-size: 11px;
}

.fulfillment-history {
  margin-top: 20px;
  border-top: 1px solid var(--store-line);
}

.fulfillment-history-heading {
  display: flex;
  gap: 8px;
  align-items: center;
  padding-block: 14px;
  color: var(--store-walnut);
}

.fulfillment-history-heading strong {
  font-size: 11px;
}

.fulfillment-history article {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  justify-content: space-between;
  padding-block: 13px;
  border-top: 1px solid var(--store-line);
}

.fulfillment-history article > div {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.fulfillment-history article strong,
.fulfillment-history article span {
  overflow-wrap: anywhere;
}

.fulfillment-history article strong {
  font-size: 11px;
}

.fulfillment-history article span,
.fulfillment-history article small {
  color: var(--store-ink-soft);
  font-size: 9px;
}

.fulfillment-history article small {
  flex: 0 0 auto;
  white-space: nowrap;
}

.fulfillment-drawer {
  width: min(560px, 100vw);
}

.fulfillment-confirm-card {
  display: grid;
  justify-items: center;
  padding: 28px 20px;
  text-align: center;
  background: var(--store-sand);
}

.fulfillment-confirm-card svg {
  color: var(--store-moss);
}

.fulfillment-confirm-card h3 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 26px;
  font-weight: 500;
}

.fulfillment-confirm-card p {
  margin: 10px 0 0;
  font-size: 11px;
}

.fulfillment-confirm-card small {
  margin-top: 9px;
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.7;
}

.acceptance-list {
  display: grid;
  gap: 10px;
  margin-top: 18px;
}

.acceptance-list article {
  padding: 15px;
  background: var(--store-sand);
}

.acceptance-list article > div:first-child {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.acceptance-list strong {
  font-size: 11px;
}

.acceptance-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.acceptance-actions button {
  flex: 1;
  min-height: 34px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.acceptance-actions button.is-active {
  color: var(--store-porcelain);
  background: var(--store-ink);
  border-color: var(--store-ink);
}

.fulfillment-drawer .form-field {
  margin-top: 18px;
}

.rating-buttons {
  display: flex;
  gap: 8px;
}

.rating-buttons button {
  padding: 0;
  color: rgb(45 35 24 / 20%);
  background: transparent;
  border: 0;
  cursor: pointer;
}

.rating-buttons button.is-active {
  color: #846100;
  fill: rgb(132 97 0 / 14%);
}

.upload-button {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  align-self: flex-start;
  min-height: 40px;
  padding: 0 14px;
  color: var(--store-ink);
  border: 1px solid var(--store-line);
  font-size: 11px;
  cursor: pointer;
}

.upload-button input {
  display: none;
}

.after-sale-drawer {
  width: min(620px, 100vw);
}

.after-sale-target {
  padding: 16px;
  background: var(--store-sand);
}

.after-sale-target strong,
.after-sale-target span {
  display: block;
}

.after-sale-target strong {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 22px;
  font-weight: 500;
}

.after-sale-target span {
  margin-top: 6px;
  color: var(--store-ink-soft);
  font-size: 9px;
}

.after-sale-type-switch {
  margin-top: 8px;
}

.reason-options,
.diagnosis-issue-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.reason-options button,
.diagnosis-issue-options button {
  min-height: 36px;
  padding: 0 12px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.reason-options button.is-active,
.diagnosis-issue-options button.is-active {
  color: var(--store-porcelain);
  background: var(--store-ink);
  border-color: var(--store-ink);
}

.diagnosis-card {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-content: space-between;
  margin-block: 20px;
  padding: 16px;
  background: var(--store-sand);
}

.diagnosis-card strong {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  font-size: 11px;
}

.diagnosis-card p {
  margin: 6px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.diagnosis-panel {
  margin-bottom: 20px;
  padding: 16px;
  background: rgb(63 106 85 / 7%);
}

.diagnosis-empty {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.diagnosis-step {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--store-line);
}

.diagnosis-step > span {
  color: var(--store-moss);
  font-size: 9px;
}

.diagnosis-step h3 {
  margin: 9px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 24px;
  font-weight: 500;
}

.diagnosis-step p {
  margin: 9px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.7;
}

.diagnosis-step img {
  width: 100%;
  max-height: 240px;
  margin-top: 14px;
  object-fit: contain;
  background: var(--store-sand);
}

.diagnosis-step .storefront-button {
  margin-top: 16px;
}

.after-sale-drawer .form-field {
  margin-top: 18px;
}

.drawer-deadline {
  margin-top: 18px;
}

.pay-amount {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 22px;
  background: var(--store-sand);
}

.pay-amount span {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.pay-amount strong {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 36px;
  font-weight: 500;
}

.operation-error {
  margin: 16px 0 0;
}

.detail-retry {
  margin-top: 16px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 180ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dialog-enter-active,
.dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%);
}

.drawer-enter-active,
.drawer-leave-active {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}

@keyframes detail-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1080px) {
  .order-detail-grid {
    grid-template-columns: 1fr;
  }

  .order-detail-side {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .order-detail-top,
  .order-detail-summary {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-detail-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .order-detail-actions .storefront-button {
    width: 100%;
  }

  .order-detail-summary h2 {
    font-size: 38px;
  }

  .order-detail-side {
    grid-template-columns: 1fr;
  }

  .fulfillment-overview {
    grid-template-columns: 1fr;
  }

  .order-product {
    grid-template-columns: 82px minmax(0, 1fr);
  }

  .order-product-image {
    width: 82px;
  }

  .order-product > strong {
    grid-column: 2;
  }

  .dialog-enter-from,
  .dialog-leave-to {
    transform: translateY(24px);
  }
}
</style>
