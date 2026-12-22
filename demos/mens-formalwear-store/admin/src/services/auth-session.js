import { ADMIN_SESSION_KEY, ADMIN_TOKEN_KEY } from '../store/constants.js'

export function safeAdminRedirect(raw, fallback = '/workbench') {
  let value = typeof raw === 'string' ? raw : ''
  try {
    value = decodeURIComponent(value)
  } catch {
    value = ''
  }
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    /[\r\n]/.test(value)
  ) {
    return fallback
  }
  return value
}

export function clearAdminAuthStorage(targetWindow = window) {
  for (const storage of [targetWindow.localStorage, targetWindow.sessionStorage]) {
    try {
      storage.removeItem(ADMIN_TOKEN_KEY)
      storage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // Restricted storage contexts are ignored; the active bridge reports failure.
    }
  }
}
