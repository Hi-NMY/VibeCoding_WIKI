import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  clearAdminSession,
  getAccessToken,
  getStoredAdmin,
  getStoredMenus,
  saveAdminSession,
  saveStoredAdmin,
} from '@/services/auth-session'

export const useAdminAuthStore = defineStore('adminAuth', () => {
  const admin = ref(getStoredAdmin())
  const menus = ref(getStoredMenus())
  const hasSession = ref(Boolean(getAccessToken()))
  const accessDeniedPath = ref('')

  const isAuthenticated = computed(() => hasSession.value && Boolean(admin.value))
  const menuGroups = computed(() => menus.value)
  const allowedMenuRoutes = computed(() => {
    const routes = []
    menus.value.forEach((group) => {
      group.children?.forEach((item) => {
        if (item.routePath?.startsWith('/admin/')) {
          routes.push(item.routePath)
        }
      })
    })
    return routes
  })

  function applySession(session) {
    saveAdminSession(session)
    admin.value = session.admin
    menus.value = session.menus ?? []
    hasSession.value = true
    accessDeniedPath.value = ''
  }

  function updateAdmin(profile) {
    admin.value = { ...admin.value, ...profile }
    saveStoredAdmin(admin.value)
  }

  function canAccess(path) {
    if (path === '/admin' || path === '/admin/403' || path === '/admin/404') {
      return true
    }
    return allowedMenuRoutes.value.some(
      (routePath) => path === routePath || path.startsWith(`${routePath}/`),
    )
  }

  function markAccessDenied(path) {
    accessDeniedPath.value = path
  }

  function clearAccessDenied() {
    accessDeniedPath.value = ''
  }

  function logoutLocal() {
    clearAdminSession()
    admin.value = null
    menus.value = []
    hasSession.value = false
    accessDeniedPath.value = ''
  }

  return {
    admin,
    menus,
    menuGroups,
    allowedMenuRoutes,
    accessDeniedPath,
    isAuthenticated,
    applySession,
    updateAdmin,
    canAccess,
    markAccessDenied,
    clearAccessDenied,
    logoutLocal,
  }
})
