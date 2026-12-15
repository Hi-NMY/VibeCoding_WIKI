import { get, post } from '@/utils/http'

export function getCaptcha() {
  return post('/auth/captcha')
}

export function registerUser(payload) {
  return post('/auth/register', payload)
}

export function loginUser(payload) {
  return post('/auth/login', payload)
}

export function refreshUserSession(refreshToken) {
  return post('/auth/refresh', { refreshToken })
}

export function logoutUser() {
  return post('/auth/logout')
}

export function getCurrentUser() {
  return get('/auth/session')
}

export function changeUserPassword(payload) {
  return post('/auth/password', payload)
}
