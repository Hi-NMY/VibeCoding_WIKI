import { get, post } from '@/utils/http'

export function getProducts(params) {
  return get('/admin/products', params)
}

export function getProduct(productId) {
  return get(`/admin/products/${productId}`)
}

export function createProduct(payload) {
  return post('/admin/products', payload)
}

export function updateProduct(productId, payload) {
  return post(`/admin/products/${productId}`, payload)
}

export function updateSkuStatus(skuId, status) {
  return post(`/admin/skus/${skuId}/status`, { status })
}
