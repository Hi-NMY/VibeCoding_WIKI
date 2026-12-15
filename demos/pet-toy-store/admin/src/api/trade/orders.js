import { get, post } from '@/utils/http'

export function getAdminOrders(params) {
  return get('/admin/orders', params)
}

export function getAdminOrder(orderId) {
  return get(`/admin/orders/${orderId}`)
}

export function shipOrder(orderId, payload) {
  return post(`/admin/orders/${orderId}/ship`, payload)
}

export function updateOrderLogistics(orderId, payload) {
  return post(`/admin/orders/${orderId}/logistics`, payload)
}

export function preparePickup(orderId) {
  return post(`/admin/orders/${orderId}/pickup-ready`)
}

export function verifyPickup(pickupCode) {
  return post('/admin/pickups/verify', { pickupCode })
}

export function regeneratePickupCode(orderId) {
  return post(`/admin/orders/${orderId}/pickup-code/regenerate`)
}
