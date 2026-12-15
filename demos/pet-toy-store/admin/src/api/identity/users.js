import { get, post } from '@/utils/http'

export function getAdminUsers(params) {
  return get('/admin/users', params)
}

export function getAdminUser(userId) {
  return get(`/admin/users/${userId}`)
}

export function updateAdminUserStatus(userId, status) {
  return post(`/admin/users/${userId}/status`, { status })
}
