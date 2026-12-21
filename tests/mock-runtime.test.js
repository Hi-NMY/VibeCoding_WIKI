import { afterEach, describe, expect, it } from 'vitest'

import {
  installMockRuntime,
  installPreviewResetBridge,
} from '@vibe-coding-wiki/mock-runtime'

const runtimes = []

function installFixture(label) {
  const runtime = installMockRuntime({
    seed: { label, count: 0 },
    handlers: [
      {
        method: 'GET',
        path: '/api/state',
        handle: ({ state }) => ({ body: state }),
      },
      {
        method: 'POST',
        path: '/api/increment',
        handle: ({ state }) => {
          state.count += 1
          return { body: state }
        },
      },
    ],
  })
  runtimes.push(runtime)
  return runtime
}

afterEach(() => {
  while (runtimes.length) {
    runtimes.pop().uninstall()
  }
})

describe('mock runtime', () => {
  it('resets restored seed state without a Vite server', async () => {
    const runtime = installFixture('catalog')
    await fetch('/api/increment', { method: 'POST' })
    expect((await (await fetch('/api/state')).json()).count).toBe(1)

    runtime.reset()

    expect((await (await fetch('/api/state')).json()).count).toBe(0)
  })

  it('keeps separately installed project state independent', async () => {
    const first = installFixture('first')
    const firstFetch = globalThis.fetch
    await firstFetch('/api/increment', { method: 'POST' })

    const second = installFixture('second')
    await fetch('/api/increment', { method: 'POST' })
    await fetch('/api/increment', { method: 'POST' })
    first.reset()

    expect((await (await fetch('/api/state')).json())).toEqual({
      label: 'second',
      count: 2,
    })

    second.uninstall()
    expect((await (await fetch('/api/state')).json())).toEqual({
      label: 'first',
      count: 0,
    })
  })

  it('delegates unmatched paths to a previously installed mock runtime', async () => {
    const first = installMockRuntime({
      seed: { label: 'first' },
      handlers: [
        {
          method: 'GET',
          path: '/api/first',
          handle: ({ state }) => ({ body: state }),
        },
      ],
    })
    runtimes.push(first)
    const second = installMockRuntime({
      seed: { label: 'second' },
      handlers: [
        {
          method: 'GET',
          path: '/api/second',
          handle: ({ state }) => ({ body: state }),
        },
      ],
    })
    runtimes.push(second)

    expect(await (await fetch('/api/first')).json()).toEqual({ label: 'first' })
    expect(await (await fetch('/api/second')).json()).toEqual({ label: 'second' })
  })

  it('matches path parameters and persists mutations across a runtime rebuild', async () => {
    const values = new Map()
    const storage = {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    }
    const createRuntime = () =>
      installMockRuntime({
        seed: { counts: { cat: 0 } },
        storage,
        persistenceKey: 'fixture-persistence',
        handlers: [
          {
            method: 'POST',
            path: '/api/counter/:key',
            handle: ({ params, state }) => {
              state.counts[params.key] += 1
              return { body: { key: params.key, count: state.counts[params.key] } }
            },
          },
        ],
      })

    const first = createRuntime()
    runtimes.push(first)
    expect(
      await (await fetch('/api/counter/cat', { method: 'POST' })).json(),
    ).toEqual({ key: 'cat', count: 1 })
    first.uninstall()
    runtimes.pop()

    const second = createRuntime()
    runtimes.push(second)
    expect(second.getState().counts.cat).toBe(1)
    second.reset()
    expect(second.getState().counts.cat).toBe(0)
  })

  it('acknowledges only valid versioned reset requests from the parent window', () => {
    const listener = { current: null }
    const messages = []
    const target = {
      parent: {
        postMessage: (message) => messages.push(message),
      },
      location: { reload() {} },
      setTimeout: (callback) => callback(),
      addEventListener: (type, handler) => {
        if (type === 'message') listener.current = handler
      },
      removeEventListener: () => {
        listener.current = null
      },
    }
    const runtime = installMockRuntime({
      seed: { value: 1 },
      handlers: [
        {
          method: 'POST',
          path: '/increment',
          handle: ({ state }) => {
            state.value += 1
            return { body: state }
          },
        },
      ],
    })
    runtimes.push(runtime)
    const bridge = installPreviewResetBridge({
      runtime,
      projectSlug: 'fixture',
      side: 'front',
      target,
    })

    listener.current({
      source: {},
      data: {
        type: 'portfolio:preview:reset',
        version: 1,
        requestId: 'ignored',
        projectSlug: 'fixture',
        side: 'front',
      },
    })
    expect(messages).toHaveLength(0)

    listener.current({
      source: target.parent,
      data: {
        type: 'portfolio:preview:reset',
        version: 1,
        requestId: 'reset-1',
        projectSlug: 'fixture',
        side: 'front',
      },
    })
    expect(messages).toEqual([
      {
        type: 'portfolio:preview:reset-ack',
        version: 1,
        requestId: 'reset-1',
        projectSlug: 'fixture',
        side: 'front',
        ok: true,
        message: '',
      },
    ])
    bridge.uninstall()
    expect(listener.current).toBeNull()
  })

  it('resets domain state before clearing session and reloading', async () => {
    const events = []
    const target = {
      parent: {
        postMessage: (message) => events.push(`ack:${message.ok}`),
      },
      location: { reload: () => events.push('reload') },
      setTimeout: (callback) => {
        callback()
      },
      addEventListener: (type, handler) => {
        if (type === 'message') target.listener = handler
      },
      removeEventListener: () => {},
      listener: null,
    }
    const runtime = installMockRuntime({
      seed: { value: 1 },
      handlers: [],
    })
    runtimes.push(runtime)
    const bridge = installPreviewResetBridge({
      runtime: {
        ...runtime,
        reset() {
          events.push('domain-reset')
          runtime.reset()
        },
      },
      projectSlug: 'fixture',
      side: 'admin',
      target,
      reloadOnReset: true,
      async clearSession() {
        await Promise.resolve()
        events.push('session-clear')
      },
    })

    await target.listener({
      source: target.parent,
      data: {
        type: 'portfolio:preview:reset',
        version: 1,
        requestId: 'reset-order',
        projectSlug: 'fixture',
        side: 'admin',
      },
    })

    expect(events).toEqual([
      'domain-reset',
      'session-clear',
      'ack:true',
      'reload',
    ])
    bridge.uninstall()
  })

  it('reports cleanup failures without reloading the preview', async () => {
    const events = []
    const acknowledgements = []
    const target = {
      parent: {
        postMessage: (message) => {
          acknowledgements.push(message)
          events.push(`ack:${message.ok}`)
        },
      },
      location: { reload: () => events.push('reload') },
      setTimeout: (callback) => {
        callback()
      },
      addEventListener: (type, handler) => {
        if (type === 'message') target.listener = handler
      },
      removeEventListener: () => {},
      listener: null,
    }
    const runtime = installMockRuntime({
      seed: { value: 1 },
      handlers: [],
    })
    runtimes.push(runtime)
    const bridge = installPreviewResetBridge({
      runtime: {
        ...runtime,
        reset() {
          events.push('domain-reset')
          runtime.reset()
        },
      },
      projectSlug: 'fixture',
      side: 'front',
      target,
      reloadOnReset: true,
      clearSession() {
        events.push('session-failure')
        throw new Error('session storage blocked')
      },
    })

    await target.listener({
      source: target.parent,
      data: {
        type: 'portfolio:preview:reset',
        version: 1,
        requestId: 'reset-failure',
        projectSlug: 'fixture',
        side: 'front',
      },
    })

    expect(events).toEqual(['domain-reset', 'session-failure', 'ack:false'])
    expect(acknowledgements).toEqual([
      {
        type: 'portfolio:preview:reset-ack',
        version: 1,
        requestId: 'reset-failure',
        projectSlug: 'fixture',
        side: 'front',
        ok: false,
        message: 'session storage blocked',
      },
    ])
    bridge.uninstall()
  })
})
