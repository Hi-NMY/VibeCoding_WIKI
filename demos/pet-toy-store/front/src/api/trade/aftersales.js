import { get, post } from '@/utils/http'

export function getAfterSales() {
  return get('/aftersales')
}

export function getAfterSale(afterSaleId) {
  return get(`/aftersales/${afterSaleId}`)
}

export function applyAfterSale(payload) {
  return post('/aftersales', payload)
}

export function withdrawAfterSale(afterSaleId) {
  return post(`/aftersales/${afterSaleId}/withdraw`)
}

export function createReview(orderId, payload) {
  return post(`/orders/${orderId}/reviews`, payload)
}

export function uploadReviewImage(file) {
  return post('/files/review-images', { file })
}
