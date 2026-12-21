import { describe, expect, it } from 'vitest'

import {
  clearAdminSession,
  readAdminSession,
  saveAdminSession,
} from '../demos/furniture-home-store/admin/src/services/auth-session.js'
import {
  clearAuthSession,
  FRONT_AUTH_STORAGE_KEY,
  readAuthSession,
  saveAuthSession,
} from '../demos/furniture-home-store/front/src/services/auth-session.js'
import {
  COMPARE_STORAGE_KEY,
  loadCompareProducts,
  saveCompareProducts,
} from '../demos/furniture-home-store/front/src/lib/product-compare.js'

const FRONT_DECOYS = {
  local: {
    'portfolio:theme': 'light',
    'other-project.auth': 'keep-local',
    'vibe-coding-wiki:pet-toy-store:front:state:v1': '{"keep":true}',
  },
  session: {
    'portfolio:preview-state': 'keep-session',
    'other-project.runtime': 'keep-session-runtime',
    'vibe-coding-wiki:furniture-home-store:admin:state:v1': '{"keep":true}',
  },
}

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

describe('furniture project scoped storage', () => {
  it('stores and clears only the furniture front scoped auth key', () => {
    const target = createWindow(FRONT_DECOYS.local, FRONT_DECOYS.session)
    const session = {
      tokens: { accessToken: 'front-access', refreshToken: 'front-refresh' },
      user: { userId: 1001, username: 'linzhixia' },
    }

    saveAuthSession(session.tokens, session.user, target.targetWindow)
    expect(readAuthSession(target.targetWindow)).toEqual(session)
    expect(target.local.get(FRONT_AUTH_STORAGE_KEY)).toBe(JSON.stringify(session))

    clearAuthSession(target.targetWindow)
    expect(Object.fromEntries(target.local)).toEqual(FRONT_DECOYS.local)
    expect(Object.fromEntries(target.session)).toEqual(FRONT_DECOYS.session)
  })

  it('stores and clears only the furniture admin scoped auth key', () => {
    const target = createWindow(FRONT_DECOYS.local, FRONT_DECOYS.session)
    const session = {
      tokens: { accessToken: 'admin-access', refreshToken: 'admin-refresh' },
      admin: { adminId: 9001, username: 'admin' },
      menus: [{ menuName: '总览' }],
    }

    saveAdminSession(session, target.targetWindow)
    expect(readAdminSession(target.targetWindow)).toEqual(session)
    clearAdminSession(target.targetWindow)
    expect(Object.fromEntries(target.local)).toEqual(FRONT_DECOYS.local)
    expect(Object.fromEntries(target.session)).toEqual(FRONT_DECOYS.session)
  })

  it('uses an isolated session key for furniture comparison state', () => {
    window.sessionStorage.clear = () => {
      throw new Error('The entire storage must never be cleared')
    }
    sessionStorage.setItem('portfolio:preview-state', 'keep')
    sessionStorage.setItem('vibe-coding-wiki:furniture-home-store:admin:state:v1', 'keep-admin')
    saveCompareProducts([{ id: 1001, categoryId: 301 }])

    expect(COMPARE_STORAGE_KEY).toBe(
      'vibe-coding-wiki:furniture-home-store:front:compare:v1',
    )
    expect(loadCompareProducts()).toEqual([{ id: 1001, categoryId: 301 }])
    sessionStorage.removeItem(COMPARE_STORAGE_KEY)
    expect(sessionStorage.getItem('portfolio:preview-state')).toBe('keep')
    expect(sessionStorage.getItem('vibe-coding-wiki:furniture-home-store:admin:state:v1')).toBe(
      'keep-admin',
    )
  })
})
