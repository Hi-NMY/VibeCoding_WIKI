import { get, post } from '@/utils/http'

export function getConsumerProfile() {
  return get('/user/account/profile')
}

export function updateConsumerProfile(payload) {
  return post('/user/account/profile', payload)
}

export function changeConsumerPassword(payload) {
  return post('/user/account/password', payload)
}
