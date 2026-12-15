import { get, post } from '@/utils/http'

export function getFavorites() {
  return get('/favorites')
}

export function getFavoriteStatus(productId) {
  return get(`/favorites/${productId}/status`)
}

export function addFavorite(productId) {
  return post(`/favorites/${productId}`)
}

export function cancelFavorite(productId) {
  return post(`/favorites/${productId}/cancel`)
}
