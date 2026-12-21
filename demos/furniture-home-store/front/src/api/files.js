import { post } from '@/utils/http'

export function uploadReviewImage(file) {
  return post('/user/files/review-image', { file })
}

export function uploadAfterSaleImage(file) {
  return post('/user/files/after-sale-image', { file })
}

export function uploadAvatar(file) {
  return post('/user/files/avatar', { file })
}
