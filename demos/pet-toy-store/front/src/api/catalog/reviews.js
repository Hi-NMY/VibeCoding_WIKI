import { get } from '@/utils/http'

export function getProductReviews(productId, params) {
  return get(`/catalog/products/${productId}/reviews`, params)
}
