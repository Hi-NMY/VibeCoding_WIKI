import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getInventory(params) {
  return unwrap(await get('/admin/inventory', params))
}

export async function adjustInventory(payload) {
  return unwrap(await post('/admin/inventory/adjust', payload))
}

export async function getInventoryLogs(skuId) {
  return unwrap(await get('/admin/inventory/logs', { skuId }))
}
