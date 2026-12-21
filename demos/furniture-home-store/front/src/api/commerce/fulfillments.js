import { post } from '@/utils/http'

export function confirmConsumerReceipt(orderId) {
  return post('/user/fulfillments/confirm', { orderId })
}

export function submitConsumerAcceptance(payload) {
  return post('/user/fulfillments/acceptance', payload)
}
