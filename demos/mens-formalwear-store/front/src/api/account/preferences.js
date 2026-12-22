import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCustomerPreferences() {
  return unwrap(await get('/customer/account/preferences'))
}

export async function saveCustomerPreferences(payload) {
  return unwrap(await post('/customer/account/preferences', payload))
}
