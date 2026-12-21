import { get, post } from '@/utils/http'

export function getAdminCaptcha() {
  return get('/admin/auth/captcha')
}

export function adminLogin(payload) {
  return post('/admin/auth/login', payload)
}

export function refreshAdminToken(refreshToken) {
  return post('/admin/auth/refresh', { refreshToken })
}

export function adminLogout(refreshToken) {
  return post('/admin/auth/logout', { refreshToken })
}
