import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminProducts(params) {
  return unwrap(await get('/admin/products', params))
}

export async function getAdminProductDetail(productId) {
  return unwrap(await get(`/admin/products/${productId}`))
}

export async function saveAdminProduct(payload) {
  return unwrap(await post('/admin/products', payload))
}

export async function updateProductStatus(payload) {
  return unwrap(await post('/admin/products/status', payload))
}

export async function updateProductPrices(payload) {
  return unwrap(await post('/admin/products/prices', payload))
}

export async function updateProductStocks(payload) {
  return unwrap(await post('/admin/products/stocks', payload))
}

export async function updateSkuPrices(payload) {
  return unwrap(await post('/admin/products/prices/skus', payload))
}

export async function updateSkuStocks(payload) {
  return unwrap(await post('/admin/products/stocks/skus', payload))
}
