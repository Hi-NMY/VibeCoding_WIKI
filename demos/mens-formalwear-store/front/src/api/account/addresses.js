import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCustomerAddresses() {
  return unwrap(await get('/customer/account/addresses'))
}

export async function saveCustomerAddress(payload) {
  return unwrap(await post('/customer/account/addresses', payload))
}

export async function deleteCustomerAddress(id) {
  return unwrap(await post('/customer/account/addresses/delete', { id }))
}
