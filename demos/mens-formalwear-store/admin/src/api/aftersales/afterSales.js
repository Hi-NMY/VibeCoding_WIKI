import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminAfterSales(params) {
  return unwrap(await get('/admin/afterSales', params))
}

export async function getAdminAfterSaleDetail(afterSaleId) {
  return unwrap(await get(`/admin/afterSales/${afterSaleId}`))
}

export async function auditAfterSale(payload) {
  return unwrap(await post('/admin/afterSales/audit', payload))
}

export async function receiveAfterSaleReturn(payload) {
  return unwrap(await post('/admin/afterSales/receive', payload))
}

export async function processAfterSaleRefund(payload) {
  return unwrap(await post('/admin/afterSales/refunds', payload))
}

export async function shipAfterSaleExchange(payload) {
  return unwrap(await post('/admin/afterSales/exchangeShipments', payload))
}

export async function addAfterSaleNote(payload) {
  return unwrap(await post('/admin/afterSales/notes', payload))
}
