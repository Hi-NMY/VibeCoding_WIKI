import { get } from '@/utils/http'

export function getCatalogProducts(params) {
  return get('/catalog/products', params)
}

export function getCatalogProduct(productId) {
  return get(`/catalog/products/${productId}`)
}

export function getSimilarProducts(productId) {
  return get(`/catalog/products/${productId}/similar`)
}

export function getHotProducts() {
  return get('/catalog/hot')
}

export function getCatalogFilters() {
  return get('/catalog/filters')
}
