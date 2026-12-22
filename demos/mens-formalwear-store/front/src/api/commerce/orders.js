import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function createOrder(payload) {
  return unwrap(await post('/customer/orders', payload))
}

export async function getOrderDetail(orderId) {
  return unwrap(await get(`/customer/orders/${orderId}`))
}

export async function getCustomerOrders(params) {
  return unwrap(await get('/customer/orders', params))
}

export async function cancelOrder(payload) {
  return unwrap(await post('/customer/orders/cancel', payload))
}

export async function confirmOrderReceipt(payload) {
  return unwrap(await post('/customer/orders/confirmReceipt', payload))
}
