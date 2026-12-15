import { get, post } from '@/utils/http'

export function getInventoryRecords(params) {
  return get('/admin/inventory/records', params)
}

export function getInventorySkus(params) {
  return get('/admin/inventory/skus', params)
}

export function adjustSkuStock(skuId, payload) {
  return post(`/admin/skus/${skuId}/stock`, payload)
}
