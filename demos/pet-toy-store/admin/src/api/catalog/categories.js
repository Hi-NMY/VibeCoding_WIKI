import { get, post } from '@/utils/http'

export function getCategories(params) {
  return get('/admin/categories', params)
}

export function createCategory(payload) {
  return post('/admin/categories', payload)
}

export function updateCategory(categoryId, payload) {
  return post(`/admin/categories/${categoryId}`, payload)
}
