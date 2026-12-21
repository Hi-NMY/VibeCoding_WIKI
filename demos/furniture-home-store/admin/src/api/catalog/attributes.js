import { get, post } from '@/utils/http'

export function listStyles() {
  return get('/admin/styles')
}

export function saveStyle(payload) {
  return post('/admin/styles/save', payload)
}

export function deleteStyle(id) {
  return post('/admin/styles/delete', { id })
}

export function listMaterials() {
  return get('/admin/materials')
}

export function saveMaterial(payload) {
  return post('/admin/materials/save', payload)
}

export function deleteMaterial(id) {
  return post('/admin/materials/delete', { id })
}
