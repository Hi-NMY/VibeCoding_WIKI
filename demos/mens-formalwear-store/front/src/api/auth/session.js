import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCustomerCaptcha() {
  return unwrap(await get('/customer/auth/captchas'))
}

export async function sendCustomerSmsCode(phone, scene) {
  return unwrap(await post('/customer/auth/smsCodes', { phone, scene }))
}

export async function registerCustomer(payload) {
  return unwrap(await post('/customer/auth/registrations', payload))
}

export async function resetCustomerPassword(payload) {
  return unwrap(await post('/customer/auth/passwordResets', payload))
}

export async function loginCustomerSession(payload) {
  return unwrap(await post('/customer/auth/sessions', payload))
}

export async function logoutCustomerSession() {
  return unwrap(await post('/customer/auth/sessions/logout'))
}
