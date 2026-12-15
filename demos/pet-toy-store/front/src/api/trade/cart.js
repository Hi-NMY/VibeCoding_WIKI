import { get, post } from '@/utils/http'

export function getCart() {
  return get('/cart')
}

export function addCartItem(payload) {
  return post('/cart/add', payload)
}

export function updateCartItem(payload) {
  return post('/cart/update', payload)
}

export function removeCartItem(cartItemId) {
  return post('/cart/remove', { cartItemId })
}

export function previewCheckout(payload) {
  return post('/cart/checkout/preview', payload)
}
