import { defineStore } from 'pinia'

import { ADMIN_SESSION_KEY, ADMIN_TOKEN_KEY } from '@/store/constants'

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

export const useAdminAuthStore = defineStore('admin-auth', {
  state: () => {
    const session = readSession()
    return {
      token: localStorage.getItem(ADMIN_TOKEN_KEY) || '',
      userId: session?.userId || '',
      username: session?.username || '',
      displayName: session?.displayName || '',
      roles: session?.roles || [],
      pages: session?.pages || [],
      expiresAt: session?.expiresAt || '',
      forbiddenPath: '',
    }
  },
  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    isSuperAdmin: (state) => state.roles.includes('超级管理员'),
  },
  actions: {
    setSession(token, session) {
      this.token = token
      this.userId = session.userId || ''
      this.username = session.username
      this.displayName = session.displayName || session.username
      this.roles = session.roles
      this.pages = session.pages
      this.expiresAt = session.expiresAt || ''
      this.forbiddenPath = ''
      localStorage.setItem(ADMIN_TOKEN_KEY, token)
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
    },
    clearSession() {
      this.token = ''
      this.userId = ''
      this.username = ''
      this.displayName = ''
      this.roles = []
      this.pages = []
      this.expiresAt = ''
      this.forbiddenPath = ''
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      localStorage.removeItem(ADMIN_SESSION_KEY)
    },
    denyRoute(path) {
      this.forbiddenPath = path
    },
    clearForbidden() {
      this.forbiddenPath = ''
    },
    isPageAllowed(route) {
      return this.isSuperAdmin || this.pages.some((page) => page.route === route)
    },
  },
})
