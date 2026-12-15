import { get, post } from '@/utils/http'

export function getAdminStore() {
  return get('/admin/store')
}

export function updateAdminStore(payload) {
  return post('/admin/store', payload)
}
