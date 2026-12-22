import { post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function uploadCustomerFiles(scene, files) {
  return unwrap(await post('/customer/files', { scene, files }))
}
