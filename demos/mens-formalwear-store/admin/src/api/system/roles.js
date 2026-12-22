import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getRoles() {
  return unwrap(await get('/admin/roles'))
}

export async function saveRole(payload) {
  return unwrap(await post('/admin/roles', payload))
}

export async function updateRoleStatus(payload) {
  return unwrap(await post('/admin/roles/status', payload))
}

export async function getRolePages() {
  return unwrap(await get('/admin/roles/pages'))
}

export async function getRolePagePermissions(roleId) {
  return unwrap(await get('/admin/roles/pagePermissions', { roleId }))
}

export async function saveRolePagePermissions(payload) {
  return unwrap(await post('/admin/roles/pagePermissions', payload))
}
