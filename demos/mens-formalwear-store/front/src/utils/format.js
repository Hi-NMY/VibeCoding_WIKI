export function formatMoney(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatPrice(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN')}`
}
