import { post } from '@/utils/http'

export function uploadProfileImage(file) {
  return post('/files/profile-images', { file })
}

export function uploadPetImage(file) {
  return post('/files/pet-images', { file })
}
