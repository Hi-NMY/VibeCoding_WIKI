import { get, post } from '@/utils/http'

export function getOrders(params = {}) {
  return get('/orders', params)
}

export function getOrder(orderId) {
  return get(`/orders/${orderId}`)
}

export function getOrderFulfillment(orderId) {
  return get(`/orders/${orderId}/fulfillment`)
}

export function createOrder(payload) {
  return post('/orders', payload)
}

export function payOrder(orderId) {
  return post(`/orders/${orderId}/pay`)
}

export function cancelOrder(orderId) {
  return post(`/orders/${orderId}/cancel`)
}

export function confirmReceipt(orderId) {
  return post(`/orders/${orderId}/confirm-receipt`)
}
