import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getAdminCaptcha() {
  return unwrap(await get('/admin/auth/captchas'))
}

export async function loginAdminSession(payload) {
  return unwrap(await post('/admin/auth/sessions', payload))
}

export async function renewAdminSession(token) {
  return unwrap(
    await post('/admin/auth/sessions/renew', undefined, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  )
}

export async function logoutAdminSession() {
  return unwrap(await post('/admin/auth/sessions/logout'))
}
