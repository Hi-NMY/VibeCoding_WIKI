import { get, post } from '@/utils/http'

export function getStockAlerts() {
  return get('/stock-alerts')
}

export function subscribeStockAlert(skuId) {
  return post(`/stock-alerts/${skuId}`)
}

export function cancelStockAlert(alertId) {
  return post(`/stock-alerts/${alertId}/cancel`)
}
