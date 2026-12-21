import { get, post } from '@/utils/http'

export function listAdminSpaceCollections(params) {
  return get('/admin/spaceCollections', params)
}

export function getAdminSpaceCollectionDetail(collectionId) {
  return get('/admin/spaceCollections/detail', { collectionId })
}

export function saveAdminSpaceCollection(payload) {
  return post('/admin/spaceCollections/save', payload)
}

export function deleteAdminSpaceCollection(id) {
  return post('/admin/spaceCollections/delete', { id })
}

export function uploadSpaceCollectionImage(file) {
  return post('/admin/spaceCollections/image', { file })
}
