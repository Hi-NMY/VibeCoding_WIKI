import { get, post } from '@/utils/http'

export function listScenes(params) {
  return get('/admin/scenes', params)
}

export function saveScene(payload) {
  return post('/admin/scenes/save', payload)
}

export function deleteScene(id) {
  return post('/admin/scenes/delete', { id })
}

export function uploadSceneImage(file) {
  return post('/admin/scenes/image', { file })
}
