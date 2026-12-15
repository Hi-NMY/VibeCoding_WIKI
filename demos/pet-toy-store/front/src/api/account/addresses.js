import { get, post } from '@/utils/http'

export function getAddresses() {
  return get('/account/addresses')
}

export function createAddress(payload) {
  return post('/account/addresses', payload)
}

export function updateAddress(addressId, payload) {
  return post(`/account/addresses/${addressId}`, payload)
}

export function setDefaultAddress(addressId) {
  return post(`/account/addresses/${addressId}/default`)
}

export function deleteAddress(addressId) {
  return post(`/account/addresses/${addressId}/delete`)
}
