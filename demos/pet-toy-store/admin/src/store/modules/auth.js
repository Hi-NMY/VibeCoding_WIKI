import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getAdminMenus,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '@/api/auth/session'
import {
  clearAdminSession,
  readAdminSession,
  writeAdminSession,
} from '@/utils/auth'

function collectPermissionCodes(menus, result = new Set()) {
  menus.forEach((menu) => {
    if (menu.permissionCode) result.add(menu.permissionCode)
    if (menu.children?.length) collectPermissionCodes(menu.children, result)
  })
  return result
}

export const useAdminAuthStore = defineStore('admin-auth', () => {
  const initialSession = readAdminSession()
  const accessToken = ref(initialSession?.accessToken || '')
  const refreshToken = ref(initialSession?.refreshToken || '')
  const profile = ref(initialSession?.profile || null)
  const identityType = ref(initialSession?.identityType || '')
  const menus = ref(Array.isArray(initialSession?.menus) ? initialSession.menus : [])
  const menusLoaded = ref(Boolean(initialSession?.menusLoaded))
  const restoring = ref(false)

  const isAuthenticated = computed(
    () => Boolean(accessToken.value && refreshToken.value),
  )
  const permissionCodes = computed(() => collectPermissionCodes(menus.value))

  function currentSession(patch = {}) {
    return {
      accessToken: accessToken.value,
      refreshToken: refreshToken.value,
      identityType: identityType.value,
      profile: profile.value,
      menus: menus.value,
      menusLoaded: menusLoaded.value,
      ...patch,
    }
  }

  function applySession(session) {
    if (session.identityType !== 'ADMIN') {
      clear()
      throw new Error('管理员身份校验失败')
    }
    accessToken.value = session.accessToken
    refreshToken.value = session.refreshToken
    profile.value = session.profile
    identityType.value = session.identityType
    menus.value = Array.isArray(session.menus) ? session.menus : []
    menusLoaded.value = Boolean(session.menusLoaded)
    writeAdminSession(currentSession())
  }

  async function loadMenus() {
    const tree = await getAdminMenus()
    menus.value = Array.isArray(tree) ? tree : []
    menusLoaded.value = true
    writeAdminSession(currentSession())
    return menus.value
  }

  async function login(credentials) {
    const session = await loginAdmin(credentials)
    applySession({ ...session, menus: [], menusLoaded: false })
    try {
      await loadMenus()
      return currentSession()
    } catch (error) {
      clear()
      throw error
    }
  }

  async function restoreSession() {
    if (!isAuthenticated.value || restoring.value) return profile.value
    restoring.value = true
    try {
      const currentProfile = await getCurrentAdmin()
      profile.value = currentProfile
      if (!menusLoaded.value) await loadMenus()
      else writeAdminSession(currentSession())
      return currentProfile
    } catch (error) {
      clear()
      throw error
    } finally {
      restoring.value = false
    }
  }

  function hasPermission(permissionCode) {
    return !permissionCode || permissionCodes.value.has(permissionCode)
  }

  async function logout() {
    try {
      if (isAuthenticated.value) await logoutAdmin()
    } finally {
      clear()
    }
  }

  function clear() {
    accessToken.value = ''
    refreshToken.value = ''
    profile.value = null
    identityType.value = ''
    menus.value = []
    menusLoaded.value = false
    clearAdminSession()
  }

  return {
    accessToken,
    refreshToken,
    profile,
    identityType,
    menus,
    menusLoaded,
    restoring,
    isAuthenticated,
    permissionCodes,
    login,
    loadMenus,
    restoreSession,
    hasPermission,
    logout,
    clear,
  }
})
