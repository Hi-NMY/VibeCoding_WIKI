import { get, post } from '@/utils/http'

export function listAdminOrders(params) {
  return get('/admin/orders', params)
}

export function getAdminOrderDetail(orderId) {
  return get('/admin/orders/detail', { orderId })
}

export function reviewAdminOrderCancellation(payload) {
  return post('/admin/orders/cancel/review', payload)
}

export function cancelAdminOrder(payload) {
  return post('/admin/orders/cancel', payload)
}
