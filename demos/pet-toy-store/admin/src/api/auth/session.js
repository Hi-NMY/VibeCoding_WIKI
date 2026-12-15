import { get, post } from '@/utils/http'

export function getAdminCaptcha() {
  return post('/admin/auth/captcha')
}

export function loginAdmin(payload) {
  return post('/admin/auth/login', payload)
}

export function refreshAdminSession(refreshToken) {
  return post('/admin/auth/refresh', { refreshToken })
}

export function logoutAdmin() {
  return post('/admin/auth/logout')
}

export function getCurrentAdmin() {
  return get('/admin/auth/session')
}

export function getAdminMenus() {
  return get('/admin/menus/tree')
}
