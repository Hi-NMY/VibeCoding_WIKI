import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '@/api/auth/session'
import {
  clearAuthSession,
  readAuthSession,
  writeAuthSession,
} from '@/utils/auth'

export const useAuthStore = defineStore('auth', () => {
  const initialSession = readAuthSession()
  const accessToken = ref(initialSession?.accessToken || '')
  const refreshToken = ref(initialSession?.refreshToken || '')
  const profile = ref(initialSession?.profile || null)
  const identityType = ref(initialSession?.identityType || '')
  const persistent = ref(Boolean(window.localStorage.getItem('pet-toy-store.auth')))
  const restoring = ref(false)

  const isAuthenticated = computed(
    () => Boolean(accessToken.value && refreshToken.value),
  )

  function applySession(session, keepPersistent = persistent.value) {
    persistent.value = keepPersistent
    accessToken.value = session.accessToken
    refreshToken.value = session.refreshToken
    profile.value = session.profile
    identityType.value = session.identityType
    writeAuthSession(session, keepPersistent)
  }

  async function login(credentials) {
    const session = await loginUser(credentials)
    applySession(session, credentials.remember !== false)
    return session
  }

  async function register(payload) {
    const session = await registerUser(payload)
    applySession(session, true)
    return session
  }

  async function restoreSession() {
    if (!isAuthenticated.value || restoring.value) return profile.value
    restoring.value = true
    try {
      const current = await getCurrentUser()
      profile.value = current
      const stored = readAuthSession()
      if (stored) {
        writeAuthSession({ ...stored, profile: current }, persistent.value)
      }
      return current
    } catch (error) {
      clear()
      throw error
    } finally {
      restoring.value = false
    }
  }

  async function logout() {
    try {
      if (isAuthenticated.value) {
        await logoutUser()
      }
    } finally {
      clear()
    }
  }

  function patchProfile(patch) {
    profile.value = {
      ...(profile.value || {}),
      ...patch,
    }
    const stored = readAuthSession()
    if (stored) {
      writeAuthSession({ ...stored, profile: profile.value }, persistent.value)
    }
  }

  function clear() {
    accessToken.value = ''
    refreshToken.value = ''
    profile.value = null
    identityType.value = ''
    clearAuthSession()
  }

  return {
    accessToken,
    refreshToken,
    profile,
    identityType,
    persistent,
    restoring,
    isAuthenticated,
    login,
    register,
    restoreSession,
    patchProfile,
    logout,
    clear,
  }
})
