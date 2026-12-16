import { describe, expect, it, vi } from 'vitest'

import { announcePreviewReadyWhenSettled } from '../packages/mock-runtime/src/index.ts'

function createLifecycleTarget({
  href = 'http://127.0.0.1/demos/pet-toy-store/front/?portfolioProject=pet-toy-store&portfolioSide=front&previewProtocol=1&previewRequest=preview-1',
} = {}) {
  const frames = []
  const postMessage = vi.fn()
  return {
    frames,
    target: {
      location: { href },
      parent: { postMessage },
      setTimeout: (callback) => {
        frames.push(callback)
        return frames.length
      },
      requestAnimationFrame: (callback) => {
        frames.push(callback)
        return frames.length
      },
      cancelAnimationFrame: vi.fn(),
    },
    postMessage,
  }
}

async function flushReadyFrames(lifecycle) {
  await Promise.resolve()
  await Promise.resolve()
  while (lifecycle.frames.length) {
    lifecycle.frames.shift()()
    await Promise.resolve()
  }
}

describe('preview readiness lifecycle helper', () => {
  it('announces after the initial router navigation and two committed paint opportunities', async () => {
    const lifecycle = createLifecycleTarget()
    const isReady = vi.fn(() => Promise.resolve())
    announcePreviewReadyWhenSettled({
      target: lifecycle.target,
      projectSlug: 'pet-toy-store',
      side: 'front',
      router: { isReady },
    })

    await flushReadyFrames(lifecycle)

    expect(isReady).toHaveBeenCalledOnce()
    expect(lifecycle.postMessage).toHaveBeenCalledOnce()
    expect(lifecycle.postMessage).toHaveBeenCalledWith(
      {
        type: 'portfolio:preview:ready',
        version: 1,
        projectSlug: 'pet-toy-store',
        side: 'front',
        requestId: 'preview-1',
      },
      '*',
    )
  })

  it('reports an unresolved startup guard as a correlated runtime failure', async () => {
    const lifecycle = createLifecycleTarget()
    announcePreviewReadyWhenSettled({
      target: lifecycle.target,
      projectSlug: 'pet-toy-store',
      side: 'front',
      router: {
        isReady: () => Promise.reject(new Error('Initial route did not resolve')),
      },
    })

    await flushReadyFrames(lifecycle)

    expect(lifecycle.postMessage).toHaveBeenCalledWith(
      {
        type: 'portfolio:preview:runtime-error',
        version: 1,
        projectSlug: 'pet-toy-store',
        side: 'front',
        requestId: 'preview-1',
        message: 'Initial route did not resolve',
      },
      '*',
    )
  })

  it('does not announce for a standalone demonstration without a preview request', async () => {
    const lifecycle = createLifecycleTarget({
      href: 'http://127.0.0.1/demos/pet-toy-store/front/',
    })
    announcePreviewReadyWhenSettled({
      target: lifecycle.target,
      projectSlug: 'pet-toy-store',
      side: 'front',
      router: { isReady: () => Promise.resolve() },
    })

    await flushReadyFrames(lifecycle)
    expect(lifecycle.postMessage).not.toHaveBeenCalled()
  })
})
