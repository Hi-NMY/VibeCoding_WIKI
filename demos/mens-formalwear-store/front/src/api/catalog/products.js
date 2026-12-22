import { get } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getPublicProducts(params) {
  return unwrap(await get('/customer/catalog/products', params))
}

export async function getProductFilterOptions() {
  return unwrap(await get('/customer/catalog/products/filters'))
}

export async function getPublicProductsByIds(productIds) {
  if (!productIds?.length) {
    return []
  }
  return unwrap(
    await get('/customer/catalog/products/byIds', {
      ids: productIds.join(','),
    }),
  )
}

export async function getPublicProductDetail(productId) {
  return unwrap(await get(`/customer/catalog/products/${productId}`))
}

export async function getSimilarProducts(productId) {
  return unwrap(await get(`/customer/catalog/products/${productId}/similar`))
}
