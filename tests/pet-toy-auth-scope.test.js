import { describe, expect, it } from 'vitest'

import {
  clearAdminSession,
  readAdminSession,
  writeAdminSession,
} from '../demos/pet-toy-store/admin/src/utils/auth.js'
import {
  clearAuthSession,
  readAuthSession,
  writeAuthSession,
} from '../demos/pet-toy-store/front/src/utils/auth.js'

function createStorage(entries = {}) {
  const values = new Map(Object.entries(entries))
  return {
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
      clear: () => {
        throw new Error('The entire storage must never be cleared')
      },
    },
    values,
  }
}

function createWindow(localEntries, sessionEntries) {
  const local = createStorage(localEntries)
  const session = createStorage(sessionEntries)
  return {
    targetWindow: { localStorage: local.storage, sessionStorage: session.storage },
    local: local.values,
    session: session.values,
  }
}

describe('pet toy scoped authentication storage', () => {
  it('clears only the user-facing project key from both storage scopes', () => {
    const target = createWindow(
      {
        'portfolio:theme': 'light',
        'other-project.auth': 'keep-local',
      },
      {
        'portfolio:preview': 'keep-session',
        'other-project.auth': 'keep-session-auth',
      },
    )
    const session = {
      accessToken: 'front-access',
      refreshToken: 'front-refresh',
      profile: { id: 1 },
    }

    writeAuthSession(session, true, target.targetWindow)
    expect(target.local.get('pet-toy-store.auth')).toBe(JSON.stringify(session))
    expect(readAuthSession(target.targetWindow)).toEqual(session)

    clearAuthSession(target.targetWindow)
    expect(target.local.has('pet-toy-store.auth')).toBe(false)
    expect(target.session.has('pet-toy-store.auth')).toBe(false)
    expect(Object.fromEntries(target.local)).toEqual({
      'portfolio:theme': 'light',
      'other-project.auth': 'keep-local',
    })
    expect(Object.fromEntries(target.session)).toEqual({
      'portfolio:preview': 'keep-session',
      'other-project.auth': 'keep-session-auth',
    })
  })

  it('clears only the admin project key from both storage scopes', () => {
    const target = createWindow(
      {
        'portfolio:theme': 'dark',
        'other-project.auth': 'keep-admin-local',
      },
      {
        'portfolio:preview': 'keep-admin-session',
        'other-project.auth': 'keep-admin-session-auth',
      },
    )
    const session = {
      accessToken: 'admin-access',
      refreshToken: 'admin-refresh',
      identityType: 'ADMIN',
      profile: { username: 'admin' },
      menus: [],
      menusLoaded: false,
    }

    writeAdminSession(session, false, target.targetWindow)
    expect(target.session.get('pet-toy-store-admin.auth')).toBe(
      JSON.stringify(session),
    )
    expect(readAdminSession(target.targetWindow)).toEqual(session)

    clearAdminSession(target.targetWindow)
    expect(target.local.has('pet-toy-store-admin.auth')).toBe(false)
    expect(target.session.has('pet-toy-store-admin.auth')).toBe(false)
    expect(Object.fromEntries(target.local)).toEqual({
      'portfolio:theme': 'dark',
      'other-project.auth': 'keep-admin-local',
    })
    expect(Object.fromEntries(target.session)).toEqual({
      'portfolio:preview': 'keep-admin-session',
      'other-project.auth': 'keep-admin-session-auth',
    })
  })
})
