import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCouponTemplates(params = {}) {
  return unwrap(await get('/admin/coupons', params))
}

export async function saveCouponTemplate(payload) {
  return unwrap(await post('/admin/coupons', payload))
}

export async function updateCouponTemplateStatus(payload) {
  return unwrap(await post('/admin/coupons/status', payload))
}

export async function issueTargetedCoupons(payload) {
  return unwrap(await post('/admin/coupons/issue', payload))
}

export async function getUserCoupons(params = {}) {
  return unwrap(await get('/admin/coupons/userCoupons', params))
}
