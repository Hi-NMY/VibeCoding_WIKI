import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminOrders(params) {
  return unwrap(await get('/admin/orders', params))
}

export async function getAdminOrderDetail(orderId) {
  return unwrap(await get(`/admin/orders/${orderId}`))
}

export async function shipOrder(payload) {
  return unwrap(await post('/admin/orders/ship', payload))
}

export async function advanceOrderLogistics(payload) {
  return unwrap(await post('/admin/orders/logistics/advance', payload))
}

export async function correctOrderTracking(payload) {
  return unwrap(await post('/admin/orders/logistics/tracking', payload))
}
