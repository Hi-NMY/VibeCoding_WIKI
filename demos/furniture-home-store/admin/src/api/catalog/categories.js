import { get, post } from '@/utils/http'

export function listCategories() {
  return get('/admin/categories')
}

export function saveCategory(payload) {
  return post('/admin/categories/save', payload)
}

export function deleteCategory(id) {
  return post('/admin/categories/delete', { id })
}
