import { post } from '@/utils/http'

export function uploadProductImage(file) {
  return post('/admin/products/image', { file })
}
