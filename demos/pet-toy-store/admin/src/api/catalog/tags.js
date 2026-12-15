import { get, post } from '@/utils/http'

export function getTags(params) {
  return get('/admin/tags', params)
}

export function createTag(payload) {
  return post('/admin/tags', payload)
}

export function updateTag(tagId, payload) {
  return post(`/admin/tags/${tagId}`, payload)
}
