import { get, post } from '@/utils/http'

export function listInventory(params) {
  return get('/admin/inventory', params)
}

export function listInventoryRecords(skuId) {
  return get('/admin/inventory/records', { skuId })
}

export function adjustInventory(payload) {
  return post('/admin/inventory/adjust', payload)
}

export function updateInventoryThreshold(payload) {
  return post('/admin/inventory/threshold', payload)
}
