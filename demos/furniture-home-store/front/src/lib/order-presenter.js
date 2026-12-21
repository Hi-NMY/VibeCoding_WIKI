const STATUS_LABELS = {
  1: '待支付',
  2: '已支付，待安排配送',
  3: '取消审核中',
  4: '已取消',
  5: '送装服务中',
  6: '待确认收货',
  7: '待安装验收',
  8: '已完成',
}

const TIMELINE_TITLES = {
  1: '订单已提交',
  2: '支付成功',
  3: '取消申请已提交',
  4: '订单已取消',
  5: '商家开始安排配送与安装',
  6: '等待确认收货',
  7: '等待安装验收',
  8: '订单已完成',
}

const FULFILLMENT_STATUS_LABELS = {
  1: '待安排',
  2: '已预约',
  3: '配送中',
  4: '安装中',
  5: '待安装验收',
  6: '待确认收货',
  7: '已完成',
  8: '配送或安装异常',
}

const AFTER_SALE_STATUS_LABELS = {
  1: '待审核',
  2: '待退回',
  3: '待确认收货',
  4: '退款处理中',
  5: '已完成',
  6: '已拒绝',
  7: '待送修',
  8: '维修中',
  9: '维修失败',
  10: '已取消',
}

const AFTER_SALE_REASON_LABELS = {
  QUALITY: '商品质量问题',
  DAMAGE: '运输破损或缺少部件',
  SIZE: '尺寸或空间不适配',
  COLOR: '颜色或材质与预期不符',
  FUNCTION: '功能或结构异常',
  DIAGNOSIS: '自助排查未解决',
  OTHER: '其他原因',
}

export function getOrderStatusLabel(status) {
  return STATUS_LABELS[Number(status)] || '状态未知'
}

export function getOrderStatusTone(status) {
  if ([2, 5, 6, 7].includes(Number(status))) return 'active'
  if (Number(status) === 8) return 'success'
  if (Number(status) === 1) return 'danger'
  if ([3, 4].includes(Number(status))) return 'muted'
  return ''
}

export function getDeliveryModeLabel(deliveryMode) {
  return Number(deliveryMode) === 2 ? '送装一体' : '普通配送'
}

export function getFulfillmentStatusLabel(status) {
  return FULFILLMENT_STATUS_LABELS[Number(status)] || '配送状态未知'
}

export function getFulfillmentStatusTone(status) {
  if (Number(status) === 7) return 'success'
  if (Number(status) === 8) return 'danger'
  if ([5, 6].includes(Number(status))) return 'active'
  return 'muted'
}

export function getAppointmentStatusLabel(status) {
  if (Number(status) === 1) return '当前预约'
  if (Number(status) === 2) return '历史预约'
  return '已取消'
}

export function getExceptionStatusLabel(status) {
  if (Number(status) === 1) return '待处理'
  if (Number(status) === 2) return '已处理'
  return '需要进一步处理'
}

export function getAfterSaleTypeLabel(type) {
  return Number(type) === 2 ? '维修' : '退货退款'
}

export function getAfterSaleStatusLabel(status) {
  return AFTER_SALE_STATUS_LABELS[Number(status)] || '状态未知'
}

export function getAfterSaleStatusTone(status) {
  if (Number(status) === 5) return 'success'
  if ([9].includes(Number(status))) return 'danger'
  if ([1, 2, 3, 4, 7, 8].includes(Number(status))) return 'active'
  return 'muted'
}

export function getAfterSaleReasonLabel(reasonCode) {
  return AFTER_SALE_REASON_LABELS[reasonCode] || '其他原因'
}

export function getTimelineTitle(log) {
  const fallback = TIMELINE_TITLES[Number(log?.toStatus)] || '订单状态更新'
  return log?.changeReason || fallback
}

export function formatDateTime(value) {
  if (!value) return ''
  return String(value).replace('T', ' ')
}

export function createIdempotencyKey(prefix) {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `${prefix}-${random}`.slice(0, 48)
}
