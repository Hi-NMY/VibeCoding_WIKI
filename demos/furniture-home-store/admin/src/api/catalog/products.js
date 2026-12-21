import { get, post } from '@/utils/http'

export function listProducts(params) {
  return get('/admin/products', params)
}

export function getProductDetail(productId) {
  return get('/admin/products/detail', { productId })
}

export function saveProduct(payload) {
  return post('/admin/products/save', payload)
}

export function deleteProduct(id) {
  return post('/admin/products/delete', { id })
}

export function updateProductBatchStatus(productIds, action) {
  return post('/admin/products/batch-status', { productIds, action })
}
