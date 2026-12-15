export function formatMoney(value) {
  const amount = Number(value || 0)
  const hasCents = Math.round(amount * 100) % 100 !== 0
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatDateTime(value) {
  return value || ''
}
