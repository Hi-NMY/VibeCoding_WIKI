import { get, post } from '@/utils/http'

export function getSystemSettings() {
  return get('/admin/settings')
}

export function updateSystemSettings(payload) {
  return post('/admin/settings/update', payload)
}
