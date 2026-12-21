import { get, post } from '@/utils/http'

export function listConsumerAddresses() {
  return get('/user/addresses')
}

export function createConsumerAddress(payload) {
  return post('/user/addresses/create', payload)
}

export function updateConsumerAddress(payload) {
  return post('/user/addresses/update', payload)
}

export function deleteConsumerAddress(addressId) {
  return post('/user/addresses/delete', { addressId })
}

export function setConsumerDefaultAddress(addressId) {
  return post('/user/addresses/default', { addressId })
}
