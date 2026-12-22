import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getProductFavorites() {
  return unwrap(await get('/customer/account/productFavorites'))
}

export async function addProductFavorite(productId) {
  return unwrap(await post('/customer/account/productFavorites', { id: productId }))
}

export async function removeProductFavorite(productId) {
  return unwrap(await post('/customer/account/productFavorites/cancel', { id: productId }))
}

export async function getOutfitFavorites() {
  return unwrap(await get('/customer/account/outfitFavorites'))
}

export async function addOutfitFavorite(contentId) {
  return unwrap(await post('/customer/account/outfitFavorites', { id: contentId }))
}

export async function removeOutfitFavorite(contentId) {
  return unwrap(await post('/customer/account/outfitFavorites/cancel', { id: contentId }))
}
