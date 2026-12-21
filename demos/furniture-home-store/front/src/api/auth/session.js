import { get, post } from '@/utils/http'

export function getConsumerCaptcha() {
  return get('/user/auth/captcha')
}

export function consumerLogin(payload) {
  return post('/user/auth/login', payload)
}

export function consumerRegister(payload) {
  return post('/user/auth/register', payload)
}

export function refreshConsumerToken(refreshToken) {
  return post('/user/auth/refresh', { refreshToken })
}

export function consumerLogout(refreshToken) {
  return post('/user/auth/logout', { refreshToken })
}
