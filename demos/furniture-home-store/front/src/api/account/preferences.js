import { get, post } from '@/utils/http'

export function listFavoriteProducts() {
  return get('/user/favorites')
}

export function toggleFavoriteProduct(productId) {
  return post('/user/favorites/toggle', { productId })
}

export function listBrowseHistory() {
  return get('/user/browse-history')
}

export function visitProduct(productId) {
  return post('/user/browse-history/visit', { productId })
}

export function clearBrowseHistory() {
  return post('/user/browse-history/clear')
}
