const AUTH_STORAGE_KEY = 'pet-toy-store-admin.auth'

function parseSession(value) {
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    return parsed?.accessToken && parsed?.refreshToken ? parsed : null
  } catch {
    return null
  }
}

export function readAdminSession(targetWindow = window) {
  return (
    parseSession(targetWindow.sessionStorage.getItem(AUTH_STORAGE_KEY)) ||
    parseSession(targetWindow.localStorage.getItem(AUTH_STORAGE_KEY))
  )
}

export function writeAdminSession(
  session,
  persistent = true,
  targetWindow = window,
) {
  const value = JSON.stringify(session)
  if (persistent) {
    targetWindow.localStorage.setItem(AUTH_STORAGE_KEY, value)
    targetWindow.sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } else {
    targetWindow.sessionStorage.setItem(AUTH_STORAGE_KEY, value)
    targetWindow.localStorage.removeItem(AUTH_STORAGE_KEY)
  }
}

export function updateAdminSession(session) {
  const persistent = Boolean(window.localStorage.getItem(AUTH_STORAGE_KEY))
  writeAdminSession(session, persistent)
}

export function clearAdminSession(targetWindow = window) {
  targetWindow.localStorage.removeItem(AUTH_STORAGE_KEY)
  targetWindow.sessionStorage.removeItem(AUTH_STORAGE_KEY)
}
