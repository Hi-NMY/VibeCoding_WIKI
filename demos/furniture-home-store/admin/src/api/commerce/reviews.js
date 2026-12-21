import { get, post } from '@/utils/http'

export function listAdminReviews(params) {
  return get('/admin/reviews', params)
}

export function hideAdminReview(payload) {
  return post('/admin/reviews/hide', payload)
}

export function restoreAdminReview(payload) {
  return post('/admin/reviews/restore', payload)
}
