import { describe, expect, it, vi } from 'vitest'

import {
  ADMIN_STATE_STORAGE_KEY,
} from '../demos/mens-formalwear-store/admin/src/mock/data.js'
import {
  installDemoMockRuntime as installAdminMockRuntime,
} from '../demos/mens-formalwear-store/admin/src/mock/index.js'
import {
  clearAdminAuthStorage,
  safeAdminRedirect,
} from '../demos/mens-formalwear-store/admin/src/services/auth-session.js'
import {
  ADMIN_SESSION_KEY,
  ADMIN_TOKEN_KEY,
  STATE_KEY as ADMIN_STATE_KEY,
} from '../demos/mens-formalwear-store/admin/src/store/constants.js'
import {
  FRONT_STATE_STORAGE_KEY,
} from '../demos/mens-formalwear-store/front/src/mock/data.js'
import {
  clearFrontPreviewSession,
  installDemoMockRuntime as installFrontMockRuntime,
} from '../demos/mens-formalwear-store/front/src/mock/index.js'
import {
  clearCustomerAuthStorage,
  safeFrontRedirect,
} from '../demos/mens-formalwear-store/front/src/services/auth-session.js'
import {
  CUSTOMER_KEY,
  STATE_KEY as FRONT_STATE_KEY,
  TOKEN_KEY as FRONT_TOKEN_KEY,
} from '../demos/mens-formalwear-store/front/src/store/constants.js'

const DECOYS = {
  'vibe-coding-wiki:portfolio:settings:v1': 'portfolio-keep',
  'vibe-coding-wiki:pet-toy-store:front:state:v1': 'pet-keep',
  'vibe-coding-wiki:furniture-home-store:admin:state:v1': 'furniture-keep',
}

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  const clear = vi.fn(() => map.clear())
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear,
    has: (key) => map.has(key),
    get: (key) => map.get(key),
  }
}

function createTargetWindow({ local, session }) {
  const listeners = []
  const timeline = []
  const messages = []
  const parent = {
    postMessage(message, targetOrigin) {
      timeline.push(`ack:${message.ok}:${message.type}`)
      messages.push({ message, targetOrigin })
    },
  }
  const target = {
    localStorage: local,
    sessionStorage: session,
    parent,
    location: {
      reload: vi.fn(() => {
        timeline.push('reload')
      }),
    },
    setTimeout: vi.fn((callback) => {
      timeline.push('reload-scheduled')
      callback()
      return 1
    }),
    addEventListener: (type, listener) => {
      if (type === 'message') listeners.push(listener)
    },
    removeEventListener: (type, listener) => {
      if (type !== 'message') return
      const index = listeners.indexOf(listener)
      if (index >= 0) listeners.splice(index, 1)
    },
    emit(data, source = parent) {
      return Promise.all(listeners.map((listener) => listener({ data, source })))
    },
    messages,
    timeline,
  }
  return target
}

function resetMessage(overrides = {}) {
  return {
    type: 'portfolio:preview:reset',
    version: 1,
    projectSlug: 'mens-formalwear-store',
    side: 'front',
    requestId: 'request-1',
    ...overrides,
  }
}

describe('mens-formalwear-store scoped storage', () => {
  it('uses project-and-side namespaced keys without conflicting with pet, furniture, or portfolio', () => {
    expect(FRONT_STATE_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:front:state:v1')
    expect(ADMIN_STATE_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:admin:state:v1')
    expect(FRONT_STATE_STORAGE_KEY).toBe(FRONT_STATE_KEY)
    expect(ADMIN_STATE_STORAGE_KEY).toBe(ADMIN_STATE_KEY)
    expect(FRONT_TOKEN_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:front:token:v1')
    expect(CUSTOMER_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:front:session:v1')
    expect(ADMIN_TOKEN_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:admin:token:v1')
    expect(ADMIN_SESSION_KEY).toBe('vibe-coding-wiki:mens-formalwear-store:admin:session:v1')
    expect(new Set([...Object.keys(DECOYS), FRONT_STATE_KEY, ADMIN_STATE_KEY]).size).toBe(5)
  })

  it('clears only front auth keys and never calls storage.clear', () => {
    const local = createStorage({
      ...DECOYS,
      [FRONT_TOKEN_KEY]: 'front-token',
      [CUSTOMER_KEY]: 'front-session',
      [ADMIN_TOKEN_KEY]: 'admin-token',
      [ADMIN_SESSION_KEY]: 'admin-session',
    })
    const session = createStorage({
      ...DECOYS,
      [FRONT_STATE_KEY]: 'front-state',
      [ADMIN_STATE_KEY]: 'admin-state',
    })
    const target = { localStorage: local, sessionStorage: session }
    clearFrontPreviewSession(target)
    expect(local.has(FRONT_TOKEN_KEY)).toBe(false)
    expect(local.has(CUSTOMER_KEY)).toBe(false)
    expect(local.has(ADMIN_TOKEN_KEY)).toBe(true)
    expect(local.has(ADMIN_SESSION_KEY)).toBe(true)
    for (const [key, value] of Object.entries(DECOYS)) {
      expect(local.get(key)).toBe(value)
      expect(session.get(key)).toBe(value)
    }
    expect(session.has(FRONT_STATE_KEY)).toBe(true)
    expect(session.has(ADMIN_STATE_KEY)).toBe(true)
    expect(local.clear).not.toHaveBeenCalled()
    expect(session.clear).not.toHaveBeenCalled()
  })

  it('clears only admin auth keys and never calls storage.clear', () => {
    const local = createStorage({
      ...DECOYS,
      [FRONT_TOKEN_KEY]: 'front-token',
      [CUSTOMER_KEY]: 'front-session',
      [ADMIN_TOKEN_KEY]: 'admin-token',
      [ADMIN_SESSION_KEY]: 'admin-session',
    })
    const session = createStorage({
      ...DECOYS,
      [FRONT_STATE_KEY]: 'front-state',
      [ADMIN_STATE_KEY]: 'admin-state',
    })
    clearAdminAuthStorage({ localStorage: local, sessionStorage: session })
    expect(local.has(ADMIN_TOKEN_KEY)).toBe(false)
    expect(local.has(ADMIN_SESSION_KEY)).toBe(false)
    expect(local.has(FRONT_TOKEN_KEY)).toBe(true)
    expect(local.has(CUSTOMER_KEY)).toBe(true)
    for (const [key, value] of Object.entries(DECOYS)) {
      expect(local.get(key)).toBe(value)
      expect(session.get(key)).toBe(value)
    }
    expect(local.clear).not.toHaveBeenCalled()
    expect(session.clear).not.toHaveBeenCalled()
  })

  it('sanitizes redirect targets to same-app hash paths', () => {
    expect(safeFrontRedirect('/orders/92009')).toBe('/orders/92009')
    expect(safeFrontRedirect(encodeURIComponent('/orders/92009'))).toBe('/orders/92009')
    expect(safeFrontRedirect('https://evil.example')).toBe('/')
    expect(safeFrontRedirect('//evil.example/path')).toBe('/')
    expect(safeFrontRedirect('/\\evil.example')).toBe('/')
    expect(safeAdminRedirect('/orders/92182')).toBe('/orders/92182')
    expect(safeAdminRedirect('//evil.example')).toBe('/workbench')
  })
})

describe('mens-formalwear-store reset protocol', () => {
  it('resets front seed before clearing memory/storage, then acknowledges and reloads', async () => {
    const local = createStorage({
      ...DECOYS,
      [FRONT_TOKEN_KEY]: 'front-token',
      [CUSTOMER_KEY]: 'front-session',
      [ADMIN_TOKEN_KEY]: 'admin-token',
    })
    const session = createStorage({
      ...DECOYS,
      [ADMIN_STATE_KEY]: 'admin-state',
    })
    const target = createTargetWindow({ local, session })
    let runtimeRef
    const originalName = '午夜蓝双排扣套装'
    const clearMemorySession = vi.fn(() => {
      target.timeline.push(
        `clear-memory:${runtimeRef.getState().products[0].productName === originalName ? 'seed-restored' : 'not-restored'}`,
      )
    })
    const installed = installFrontMockRuntime(target, { clearMemorySession })
    runtimeRef = installed.runtime
    runtimeRef.getState().products[0].productName = '已修改商品'
    session.setItem(FRONT_STATE_KEY, JSON.stringify(runtimeRef.getState()))

    await target.emit(resetMessage())

    expect(clearMemorySession).toHaveBeenCalledTimes(1)
    expect(runtimeRef.getState().products[0].productName).toBe(originalName)
    expect(local.has(FRONT_TOKEN_KEY)).toBe(false)
    expect(local.has(CUSTOMER_KEY)).toBe(false)
    expect(local.has(ADMIN_TOKEN_KEY)).toBe(true)
    expect(target.timeline[0]).toBe('clear-memory:seed-restored')
    expect(target.timeline).toContain('ack:true:portfolio:preview:reset-ack')
    expect(target.timeline.at(-1)).toBe('reload')
    expect(target.messages).toHaveLength(1)
    expect(target.messages[0].message).toMatchObject({
      type: 'portfolio:preview:reset-ack',
      version: 1,
      requestId: 'request-1',
      projectSlug: 'mens-formalwear-store',
      side: 'front',
      ok: true,
    })
    for (const [key, value] of Object.entries(DECOYS)) {
      expect(local.get(key)).toBe(value)
      expect(session.get(key)).toBe(value)
    }
    expect(session.has(ADMIN_STATE_KEY)).toBe(true)
    expect(local.clear).not.toHaveBeenCalled()
    expect(session.clear).not.toHaveBeenCalled()
    installed.bridge.uninstall()
  })

  it('resets admin seed before clearing admin memory/storage and preserves front/portfolio keys', async () => {
    const local = createStorage({
      ...DECOYS,
      [FRONT_TOKEN_KEY]: 'front-token',
      [CUSTOMER_KEY]: 'front-session',
      [ADMIN_TOKEN_KEY]: 'admin-token',
      [ADMIN_SESSION_KEY]: 'admin-session',
    })
    const session = createStorage({
      ...DECOYS,
      [FRONT_STATE_KEY]: 'front-state',
    })
    const target = createTargetWindow({ local, session })
    let runtimeRef
    const originalStock = 6
    const clearMemorySession = vi.fn(() => {
      target.timeline.push(
        `clear-memory:${runtimeRef.getState().skus.find((sku) => sku.id === 1).stockQuantity === originalStock ? 'seed-restored' : 'not-restored'}`,
      )
    })
    const installed = installAdminMockRuntime(target, { clearMemorySession })
    runtimeRef = installed.runtime
    runtimeRef.getState().skus.find((sku) => sku.id === 1).stockQuantity = 99
    session.setItem(ADMIN_STATE_KEY, JSON.stringify(runtimeRef.getState()))

    await target.emit(resetMessage({ side: 'admin', requestId: 'request-admin' }))

    expect(clearMemorySession).toHaveBeenCalledTimes(1)
    expect(runtimeRef.getState().skus.find((sku) => sku.id === 1).stockQuantity).toBe(originalStock)
    expect(local.has(ADMIN_TOKEN_KEY)).toBe(false)
    expect(local.has(ADMIN_SESSION_KEY)).toBe(false)
    expect(local.has(FRONT_TOKEN_KEY)).toBe(true)
    expect(local.has(CUSTOMER_KEY)).toBe(true)
    expect(target.timeline[0]).toBe('clear-memory:seed-restored')
    expect(target.messages[0].message).toMatchObject({
      side: 'admin',
      requestId: 'request-admin',
      ok: true,
    })
    expect(target.timeline.at(-1)).toBe('reload')
    for (const [key, value] of Object.entries(DECOYS)) {
      expect(local.get(key)).toBe(value)
      expect(session.get(key)).toBe(value)
    }
    expect(session.get(FRONT_STATE_KEY)).toBe('front-state')
    expect(local.clear).not.toHaveBeenCalled()
    expect(session.clear).not.toHaveBeenCalled()
    installed.bridge.uninstall()
  })

  it('ignores wrong project/side/version/source reset messages', async () => {
    const local = createStorage({ ...DECOYS })
    const session = createStorage({ ...DECOYS })
    const target = createTargetWindow({ local, session })
    const clearMemorySession = vi.fn()
    const installed = installFrontMockRuntime(target, { clearMemorySession })
    const wrongMessages = [
      resetMessage({ projectSlug: 'pet-toy-store' }),
      resetMessage({ side: 'admin' }),
      resetMessage({ version: 2 }),
      resetMessage({ requestId: '' }),
    ]
    for (const data of wrongMessages) await target.emit(data)
    await target.emit(resetMessage(), { not: target.parent })
    expect(clearMemorySession).not.toHaveBeenCalled()
    expect(target.messages).toEqual([])
    expect(target.location.reload).not.toHaveBeenCalled()
    installed.bridge.uninstall()
  })

  it('acknowledges cleanup failure without reload or pretending success', async () => {
    const local = createStorage({
      ...DECOYS,
      [FRONT_TOKEN_KEY]: 'front-token',
      [CUSTOMER_KEY]: 'front-session',
    })
    const session = createStorage({ ...DECOYS })
    const target = createTargetWindow({ local, session })
    const installed = installFrontMockRuntime(target, {
      clearMemorySession() {
        throw new Error('内存登录态清理失败')
      },
    })
    await target.emit(resetMessage({ requestId: 'request-fail' }))
    expect(target.messages).toHaveLength(1)
    expect(target.messages[0].message).toMatchObject({
      type: 'portfolio:preview:reset-ack',
      requestId: 'request-fail',
      ok: false,
      message: '内存登录态清理失败',
    })
    expect(target.location.reload).not.toHaveBeenCalled()
    expect(local.has(FRONT_TOKEN_KEY)).toBe(true)
    expect(local.has(CUSTOMER_KEY)).toBe(true)
    installed.bridge.uninstall()
  })
})
