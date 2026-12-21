export const ADMIN_AUTH_STORAGE_KEY =
  'vibe-coding-wiki:furniture-home-store:admin:auth:v1'

function readJson(storage, key) {
  try {
    const value = storage?.getItem(key)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export function readAdminSession(targetWindow = window) {
  const session =
    readJson(targetWindow?.sessionStorage, ADMIN_AUTH_STORAGE_KEY) ||
    readJson(targetWindow?.localStorage, ADMIN_AUTH_STORAGE_KEY)
  return session?.tokens?.accessToken && session?.tokens?.refreshToken ? session : null
}

function writeSession(session, persistent, targetWindow = window) {
  const value = JSON.stringify(session)
  const primary = persistent ? targetWindow.localStorage : targetWindow.sessionStorage
  const secondary = persistent ? targetWindow.sessionStorage : targetWindow.localStorage
  primary.setItem(ADMIN_AUTH_STORAGE_KEY, value)
  secondary.removeItem(ADMIN_AUTH_STORAGE_KEY)
}

export function getAccessToken(targetWindow = window) {
  return readAdminSession(targetWindow)?.tokens?.accessToken ?? ''
}

export function getRefreshToken(targetWindow = window) {
  return readAdminSession(targetWindow)?.tokens?.refreshToken ?? ''
}

export function getStoredAdmin(targetWindow = window) {
  return readAdminSession(targetWindow)?.admin ?? null
}

export function getStoredMenus(targetWindow = window) {
  return readAdminSession(targetWindow)?.menus ?? []
}

export function saveAdminSession(session, targetWindow = window) {
  const persistent = targetWindow.localStorage.getItem(ADMIN_AUTH_STORAGE_KEY) != null
  writeSession(
    {
      tokens: { ...session.tokens },
      admin: session.admin ?? null,
      menus: session.menus ?? [],
    },
    persistent,
    targetWindow,
  )
}

export function saveAdminTokens(tokens, targetWindow = window) {
  const existing = readAdminSession(targetWindow)
  writeSession(
    {
      tokens: { ...tokens },
      admin: existing?.admin ?? null,
      menus: existing?.menus ?? [],
    },
    Boolean(targetWindow.localStorage.getItem(ADMIN_AUTH_STORAGE_KEY)),
    targetWindow,
  )
}

export function saveStoredAdmin(admin, targetWindow = window) {
  const existing = readAdminSession(targetWindow)
  if (!existing) return
  writeSession(
    { ...existing, admin },
    Boolean(targetWindow.localStorage.getItem(ADMIN_AUTH_STORAGE_KEY)),
    targetWindow,
  )
}

export function clearAdminSession(targetWindow = window) {
  targetWindow.localStorage.removeItem(ADMIN_AUTH_STORAGE_KEY)
  targetWindow.sessionStorage.removeItem(ADMIN_AUTH_STORAGE_KEY)
}
