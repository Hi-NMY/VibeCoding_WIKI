import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCustomerProfile() {
  return unwrap(await get('/customer/account/profile'))
}

export async function updateCustomerProfile(payload) {
  return unwrap(await post('/customer/account/profile', payload))
}

export async function uploadCustomerAvatar(file) {
  return unwrap(await post('/customer/account/avatar', { file }))
}
