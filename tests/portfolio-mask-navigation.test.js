import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  cancelProjectMaskNavigation,
  navigateWithProjectMask,
  prepareProjectImage,
  resetProjectMaskNavigationForTests,
} from '../apps/portfolio/src/utils/projectVisualMotion.js'

function createTransition() {
  let finish
  const finished = new Promise((resolve) => {
    finish = resolve
  })
  return {
    transition: {
      ready: Promise.resolve(),
      updateCallbackDone: Promise.resolve(),
      finished,
      skipTransition: vi.fn(),
    },
    finish,
  }
}

const originalTransition = document.startViewTransition

afterEach(() => {
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    writable: true,
    value: originalTransition,
  })
  resetProjectMaskNavigationForTests()
})

describe('portfolio mask ownership', () => {
  it('cancels an obsolete transition and cannot let its completion clear a newer mask', async () => {
    const transitions = []
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: vi.fn(() => {
        const next = createTransition()
        transitions.push(next)
        return next.transition
      }),
    })
    await prepareProjectImage('pet-toy-store', {
      complete: true,
      naturalWidth: 640,
      decode: vi.fn(() => Promise.resolve()),
    })
    const rect = { x: 20, y: 30, width: 320, height: 200 }

    await navigateWithProjectMask({
      slug: 'pet-toy-store',
      direction: 'forward',
      sourceRect: rect,
      navigate: () => Promise.resolve(),
    })
    expect(document.documentElement.dataset.portfolioMask).toBe('forward')

    await navigateWithProjectMask({
      slug: 'pet-toy-store',
      direction: 'back',
      sourceRect: rect,
      navigate: () => Promise.resolve(),
    })
    expect(transitions[0].transition.skipTransition).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.portfolioMask).toBe('back')

    transitions[0].finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(document.documentElement.dataset.portfolioMask).toBe('back')

    cancelProjectMaskNavigation()
    expect(transitions[1].transition.skipTransition).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.portfolioMask).toBeUndefined()
  })
})
