import { get, post } from '@/utils/http'

export function listCartItems() {
  return get('/user/cart')
}

export function addCartItem(payload) {
  return post('/user/cart/add', payload)
}

export function updateCartItemQuantity(payload) {
  return post('/user/cart/quantity', payload)
}

export function removeCartItem(cartItemId) {
  return post('/user/cart/delete', { cartItemId })
}
