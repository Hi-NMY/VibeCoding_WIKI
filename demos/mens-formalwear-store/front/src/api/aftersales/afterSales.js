import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function applyAfterSale(payload) {
  return unwrap(await post('/customer/afterSales', payload))
}

export async function getAfterSaleDetail(afterSaleId) {
  return unwrap(await get(`/customer/afterSales/${afterSaleId}`))
}

export async function cancelAfterSale(afterSaleId) {
  return unwrap(await post('/customer/afterSales/cancel', { afterSaleId }))
}

export async function submitAfterSaleShipment(payload) {
  return unwrap(await post('/customer/afterSales/shipments', payload))
}

export async function confirmExchangeReceipt(afterSaleId) {
  return unwrap(await post('/customer/afterSales/exchangeReceipt', { afterSaleId }))
}
