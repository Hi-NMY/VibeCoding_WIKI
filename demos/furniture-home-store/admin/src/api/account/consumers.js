import { get, post } from '@/utils/http'

export function listConsumers(params) {
  return get('/admin/consumers', params)
}

export function getConsumerDetail(userId) {
  return get(`/admin/consumers/${encodeURIComponent(userId)}`)
}

export function updateConsumerStatus(payload) {
  return post('/admin/consumers/status', payload)
}
