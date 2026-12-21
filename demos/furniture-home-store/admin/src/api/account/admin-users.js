import { get, post } from '@/utils/http'

export function listAdminUsers(params) {
  return get('/admin/adminUsers', params)
}

export function getCurrentAdminProfile() {
  return get('/admin/adminUsers/me')
}

export function createAdminUser(payload) {
  return post('/admin/adminUsers/create', payload)
}

export function updateCurrentAdminProfile(payload) {
  return post('/admin/adminUsers/profile', payload)
}

export function changeCurrentAdminPassword(payload) {
  return post('/admin/adminUsers/password', payload)
}

export function updateAdminUserStatus(payload) {
  return post('/admin/adminUsers/status', payload)
}
