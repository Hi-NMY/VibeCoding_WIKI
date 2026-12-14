import { afterEach, describe, expect, it } from 'vitest'

import { installMockRuntime } from '@vibe-coding-wiki/mock-runtime'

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
})
