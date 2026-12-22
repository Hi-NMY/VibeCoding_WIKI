import { CUSTOMER_KEY, TOKEN_KEY } from '../store/constants.js'

export function safeFrontRedirect(raw, fallback = '/') {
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

export function clearCustomerAuthStorage(targetWindow = window) {
  for (const storage of [targetWindow.localStorage, targetWindow.sessionStorage]) {
    try {
      storage.removeItem(TOKEN_KEY)
      storage.removeItem(CUSTOMER_KEY)
    } catch {
      // Restricted storage contexts are ignored; the active bridge reports failure.
    }
  }
}
