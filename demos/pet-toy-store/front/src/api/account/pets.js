import { get, post } from '@/utils/http'

export function getPets() {
  return get('/account/pets')
}

export function createPet(payload) {
  return post('/account/pets', payload)
}

export function updatePet(petId, payload) {
  return post(`/account/pets/${petId}`, payload)
}

export function setCurrentPet(petId) {
  return post(`/account/pets/${petId}/current`)
}

export function deletePet(petId) {
  return post(`/account/pets/${petId}/delete`)
}
