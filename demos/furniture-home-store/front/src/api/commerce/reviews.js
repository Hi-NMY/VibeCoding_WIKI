import { get, post } from '@/utils/http'

export function createConsumerReview(payload) {
  return post('/user/reviews/create', payload)
}

export function listConsumerReviews(params) {
  return get('/user/reviews', params)
}

export function getConsumerReviewDetail(reviewId) {
  return get('/user/reviews/detail', { reviewId })
}

export function listProductReviews(params) {
  return get('/user/catalog/reviews', params)
}

export function getProductReviewSummary(productId) {
  return get('/user/catalog/reviews/summary', { productId })
}
