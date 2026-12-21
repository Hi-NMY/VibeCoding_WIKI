import { get, post } from '@/utils/http'

export function listAdminAfterSales(params) {
  return get('/admin/aftersales', params)
}

export function getAdminAfterSaleDetail(afterSaleId) {
  return get('/admin/aftersales/detail', { afterSaleId })
}

export function reviewAdminAfterSale(payload) {
  return post('/admin/aftersales/review', payload)
}

export function receiveAdminAfterSale(payload) {
  return post('/admin/aftersales/receive', payload)
}

export function completeAdminAfterSaleRefund(payload) {
  return post('/admin/aftersales/refund/complete', payload)
}

export function startAdminAfterSaleRepair(afterSaleId) {
  return post(`/admin/aftersales/repair/start?afterSaleId=${afterSaleId}`)
}

export function finishAdminAfterSaleRepair(payload) {
  return post('/admin/aftersales/repair/finish', payload)
}
