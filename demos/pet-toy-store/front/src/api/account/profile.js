import { get, post } from '@/utils/http'

export function getAccountProfile() {
  return get('/account/profile')
}

export function updateAccountProfile(payload) {
  return post('/account/profile', payload)
}
