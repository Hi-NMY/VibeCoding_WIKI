import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminUsers(params) {
  return unwrap(await get('/admin/adminUsers', params))
}

export async function saveAdminUser(payload) {
  return unwrap(await post('/admin/adminUsers', payload))
}

export async function resetAdminPassword(payload) {
  return unwrap(await post('/admin/adminUsers/passwordResets', payload))
}

export async function updateAdminUserStatus(payload) {
  return unwrap(await post('/admin/adminUsers/status', payload))
}
