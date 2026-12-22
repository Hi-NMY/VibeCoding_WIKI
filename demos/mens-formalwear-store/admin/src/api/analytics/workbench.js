import { get } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getWorkbench() {
  return unwrap(await get('/admin/workbench'))
}
