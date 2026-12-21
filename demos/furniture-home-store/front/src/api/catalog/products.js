import { get } from '@/utils/http'

export function listConsumerProducts(params) {
  return get('/user/catalog/products', params)
}

export function getConsumerProductDetail(productId) {
  return get('/user/catalog/products/detail', { productId })
}
