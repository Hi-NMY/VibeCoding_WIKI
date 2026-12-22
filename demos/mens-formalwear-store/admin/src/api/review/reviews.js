import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminReviews(params) {
  return unwrap(await get('/admin/reviews', params))
}

export async function replyReview(payload) {
  return unwrap(await post('/admin/reviews/reply', payload))
}
