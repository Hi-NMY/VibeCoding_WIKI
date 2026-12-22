import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getMyReviews() {
  return unwrap(await get('/customer/reviews'))
}

export async function submitReview(payload) {
  return unwrap(await post('/customer/reviews', payload))
}

export async function getProductReviews(productId) {
  return unwrap(await get(`/customer/catalog/products/${productId}/reviews`))
}
