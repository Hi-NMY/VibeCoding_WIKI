import { post } from '@/utils/http'

export function uploadProductImage(file) {
  return post('/admin/files/product-images', { file })
}

export function uploadArticleImage(file) {
  return post('/admin/files/article-images', { file })
}
