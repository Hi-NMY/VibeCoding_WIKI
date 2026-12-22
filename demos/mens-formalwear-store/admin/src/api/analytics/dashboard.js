import { get } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getDashboard(params) {
  return unwrap(await get('/admin/dashboard', params))
}
