import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getPublicCoupons(params = {}) {
  return unwrap(await get('/customer/coupons/public', params))
}

export async function getMyCoupons(params = {}) {
  return unwrap(await get('/customer/coupons/mine', params))
}

export async function claimCoupon(id) {
  return unwrap(await post('/customer/coupons/claim', { id }))
}
