export const FRONT_AUTH_STORAGE_KEY = 'vibe-coding-wiki:furniture-home-store:front:auth:v1'

function readJson(storage, key) {
  try {
    const value = storage?.getItem(key)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export function readAuthSession(targetWindow = window) {
  const session =
    readJson(targetWindow?.sessionStorage, FRONT_AUTH_STORAGE_KEY) ||
    readJson(targetWindow?.localStorage, FRONT_AUTH_STORAGE_KEY)
  return session?.tokens?.accessToken && session?.tokens?.refreshToken ? session : null
}

function writeSession(session, persistent, targetWindow = window) {
  const value = JSON.stringify(session)
  const primary = persistent ? targetWindow.localStorage : targetWindow.sessionStorage
  const secondary = persistent ? targetWindow.sessionStorage : targetWindow.localStorage
  primary.setItem(FRONT_AUTH_STORAGE_KEY, value)
  secondary.removeItem(FRONT_AUTH_STORAGE_KEY)
}

export function getAccessToken(targetWindow = window) {
  return readAuthSession(targetWindow)?.tokens?.accessToken ?? ''
}

export function getRefreshToken(targetWindow = window) {
  return readAuthSession(targetWindow)?.tokens?.refreshToken ?? ''
}

export function getStoredUser(targetWindow = window) {
  return readAuthSession(targetWindow)?.user ?? null
}

export function saveAuthSession(tokens, user, targetWindow = window) {
  const persistent = targetWindow.localStorage.getItem(FRONT_AUTH_STORAGE_KEY) != null
  const existing = readAuthSession(targetWindow)
  writeSession(
    { tokens: { ...tokens }, user: user ?? existing?.user ?? null },
    persistent || !existing,
    targetWindow,
  )
}

export function saveAuthTokens(tokens, targetWindow = window) {
  const existing = readAuthSession(targetWindow)
  writeSession(
    { tokens: { ...tokens }, user: existing?.user ?? null },
    Boolean(targetWindow.localStorage.getItem(FRONT_AUTH_STORAGE_KEY)),
    targetWindow,
  )
}

export function saveStoredUser(user, targetWindow = window) {
  const existing = readAuthSession(targetWindow)
  if (!existing) return
  writeSession(
    { ...existing, user },
    Boolean(targetWindow.localStorage.getItem(FRONT_AUTH_STORAGE_KEY)),
    targetWindow,
  )
}

export function clearAuthSession(targetWindow = window) {
  targetWindow.localStorage.removeItem(FRONT_AUTH_STORAGE_KEY)
  targetWindow.sessionStorage.removeItem(FRONT_AUTH_STORAGE_KEY)
}
