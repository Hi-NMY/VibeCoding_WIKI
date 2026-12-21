import { get, post } from '@/utils/http'

export function getAdminFulfillment(orderId) {
  return get('/admin/fulfillments', { orderId })
}

export function saveAdminAppointment(payload) {
  return post('/admin/fulfillments/appointment', payload)
}

export function advanceAdminFulfillment(payload) {
  return post('/admin/fulfillments/status', payload)
}

export function createAdminFulfillmentException(payload) {
  return post('/admin/fulfillments/exception', payload)
}

export function resolveAdminFulfillmentException(payload) {
  return post('/admin/fulfillments/exception/resolve', payload)
}
