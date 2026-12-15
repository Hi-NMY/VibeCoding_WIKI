import { get, post } from '@/utils/http'

export function getAdminAfterSales(params) {
  return get('/admin/aftersales', params)
}

export function getAdminAfterSale(afterSaleId) {
  return get(`/admin/aftersales/${afterSaleId}`)
}

export function approveAfterSale(afterSaleId) {
  return post(`/admin/aftersales/${afterSaleId}/approve`)
}

export function rejectAfterSale(afterSaleId, rejectReason) {
  return post(`/admin/aftersales/${afterSaleId}/reject`, { rejectReason })
}

export function refundAfterSale(afterSaleId) {
  return post(`/admin/aftersales/${afterSaleId}/refund`)
}
