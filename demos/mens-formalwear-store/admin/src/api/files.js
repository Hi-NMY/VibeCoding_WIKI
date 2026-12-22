import { post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function uploadAdminFiles(scene, files, pageCode) {
  return unwrap(await post('/admin/files', { scene, pageCode, files }))
}
