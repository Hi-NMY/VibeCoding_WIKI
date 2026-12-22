import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminContent(params) {
  return unwrap(await get('/admin/content', params))
}

export async function saveAdminContent(payload) {
  return unwrap(await post('/admin/content', payload))
}

export async function updateAdminContentStatus(payload) {
  return unwrap(await post('/admin/content/status', payload))
}
