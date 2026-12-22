import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCart() {
  return unwrap(await get('/customer/cart'))
}

export async function addCartItem(payload) {
  return unwrap(await post('/customer/cart', payload))
}

export async function updateCartQuantity(payload) {
  return unwrap(await post('/customer/cart/quantity', payload))
}

export async function updateCartSelected(payload) {
  return unwrap(await post('/customer/cart/select', payload))
}

export async function updateAllCartSelected(payload) {
  return unwrap(await post('/customer/cart/selectAll', payload))
}

export async function deleteCartItem(id) {
  return unwrap(await post('/customer/cart/delete', { id }))
}
