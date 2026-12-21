import { get, post } from '@/utils/http'

export function listConsumerOrders(params) {
  return get('/user/orders', params)
}

export function previewConsumerOrder(payload) {
  return post('/user/orders/preview', payload)
}

export function submitConsumerOrder(payload) {
  return post('/user/orders/submit', payload)
}

export function getConsumerOrderDetail(orderId) {
  return get('/user/orders/detail', { orderId })
}

export function payConsumerOrder(payload) {
  return post('/user/orders/pay', payload)
}

export function cancelUnpaidConsumerOrder(payload) {
  return post('/user/orders/cancel', payload)
}

export function applyConsumerOrderCancellation(payload) {
  return post('/user/orders/cancel/apply', payload)
}

export function withdrawConsumerOrderCancellation(payload) {
  return post('/user/orders/cancel/withdraw', payload)
}
