import { describe, expect, it, vi } from 'vitest'

import {
  PORTFOLIO_ENTRY_KEY,
  PORTFOLIO_ENTRY_VERSION,
  createPortfolioEntry,
} from '../apps/portfolio/src/data/portfolioNavigation.js'
import { createPortfolioNavigationCoordinator } from '../apps/portfolio/src/utils/portfolioNavigationCoordinator.js'

function createHarness(routeName = 'projects') {
  let state = { routerState: { current: '/projects', position: 0 } }
  const listeners = new Map()
  const afterEachHandlers = []
  const beforeEachHandlers = []
  let errorHandler
  const router = {
    currentRoute: {
      value:
        routeName === 'project'
          ? { name: 'project', params: { slug: 'pet-toy-store' } }
          : { name: routeName },
    },
    back: vi.fn(),
    go: vi.fn(),
    beforeEach: vi.fn((handler) => {
      beforeEachHandlers.push(handler)
      return () => {
        const index = beforeEachHandlers.indexOf(handler)
        if (index >= 0) beforeEachHandlers.splice(index, 1)
      }
    }),
    afterEach: vi.fn((handler) => {
      afterEachHandlers.push(handler)
      return () => {
        const index = afterEachHandlers.indexOf(handler)
        if (index >= 0) afterEachHandlers.splice(index, 1)
      }
    }),
    onError: vi.fn((handler) => {
      errorHandler = handler
      return vi.fn()
    }),
  }
  const historyObject = {
    get state() {
      return state
    },
    scrollRestoration: 'auto',
    length: 0,
    replaceState(next) {
      state = structuredClone(next)
    },
    setState(next) {
      state = structuredClone(next)
    },
  }
  const target = {
    focus: vi.fn(),
  }
  const documentObject = {
    activeElement: null,
    documentElement: { scrollHeight: 2400 },
    querySelector: vi.fn((selector) => {
      if (selector === '#case-title' || selector === '#preview-title') {
        return target
      }
      return null
    }),
  }
  const windowObject = {
    innerHeight: 1000,
    scrollY: 320,
    addEventListener: vi.fn((type, listener, capture) => {
      listeners.set(type, { listener, capture })
    }),
    removeEventListener: vi.fn((type) => {
      listeners.delete(type)
    }),
    scrollTo: vi.fn(),
  }

  return {
    router,
    historyObject,
    documentObject,
    windowObject,
    target,
    listeners,
    emitBeforeEach: (to) => beforeEachHandlers.map((handler) => handler(to, {})),
    emitAfterEach: async (to, failure = undefined) => {
      for (const handler of [...afterEachHandlers]) {
        await handler(to, {}, failure)
      }
    },
    emitError: (error) => errorHandler(error),
  }
}

describe('portfolio navigation coordinator startup', () => {
  it('initializes a direct route with manual scroll restoration and no stale focus', async () => {
    const harness = createHarness('project')
    const onTraversal = vi.fn()
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
      onTraversal,
    })
    coordinator.install()

    expect(harness.historyObject.scrollRestoration).toBe('manual')
    expect(harness.listeners.get('popstate')?.capture).toBe(true)
    await harness.emitAfterEach(harness.router.currentRoute.value)
    await coordinator.reconcileAfterMount({ restoreFocus: false })

    expect(harness.historyObject.state[PORTFOLIO_ENTRY_KEY]).toMatchObject({
      version: PORTFOLIO_ENTRY_VERSION,
      route: { name: 'project', slug: 'pet-toy-store' },
      catalog: null,
    })
    expect(harness.target.focus).not.toHaveBeenCalled()
    expect(onTraversal).not.toHaveBeenCalled()
  })

  it('commits prepared portfolio links and focuses a new detail heading once', async () => {
    const harness = createHarness()
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
    })
    coordinator.install()
    await harness.emitAfterEach(harness.router.currentRoute.value)

    const navigation = coordinator.prepareNavigation({
      name: 'project',
      slug: 'pet-toy-store',
    })
    expect(navigation.entry).toMatchObject({
      predecessor: { route: { name: 'projects' } },
      route: { name: 'project', slug: 'pet-toy-store' },
    })
    expect(harness.historyObject.state.routerState).toEqual({
      current: '/projects',
      position: 0,
    })

    harness.router.currentRoute.value = {
      name: 'project',
      params: { slug: 'pet-toy-store' },
    }
    harness.historyObject.setState({
      routerState: { current: '/projects/pet-toy-store', position: 1 },
      ...coordinator.navigationState(navigation),
    })
    await harness.emitAfterEach(harness.router.currentRoute.value)

    expect(coordinator.ledger.current().entryId).toBe(navigation.entry.entryId)
    expect(harness.target.focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it('classifies capture-phase history changes as browser traversal and keeps the latest one', async () => {
    const harness = createHarness()
    const onTraversal = vi.fn()
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
      onTraversal,
    })
    coordinator.install()
    await harness.emitAfterEach(harness.router.currentRoute.value)

    const first = createPortfolioEntry({
      route: { name: 'project', slug: 'pet-toy-store' },
      documentId: coordinator.ledger.documentId,
      entryId: 'catalog-return-entry',
    })
    const second = createPortfolioEntry({
      route: { name: 'project', slug: 'travel-gear-store' },
      documentId: coordinator.ledger.documentId,
      entryId: 'second-return-entry',
    })
    harness.historyObject.setState({ [PORTFOLIO_ENTRY_KEY]: first })
    harness.listeners.get('popstate').listener()
    harness.historyObject.setState({ [PORTFOLIO_ENTRY_KEY]: second })
    harness.listeners.get('popstate').listener()

    expect(onTraversal.mock.calls.map(([entry]) => entry.kind)).toEqual([
      'browser-traversal',
      'browser-traversal',
    ])
    expect(onTraversal.mock.calls[1][0].generation).toBeGreaterThan(
      onTraversal.mock.calls[0][0].generation,
    )

    coordinator.prepareNavigation({ name: 'project', slug: 'pet-toy-store' })
    harness.listeners.get('pageshow').listener()
    expect(onTraversal.mock.calls.at(-1)[0].kind).toBe('page-show')
    expect(coordinator.ledger.pendingIntent()).toBeNull()
  })

  it('invalidates pending intent on route failure and disposes listeners', async () => {
    const harness = createHarness()
    const onRouteError = vi.fn()
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
      onRouteError,
    })
    const dispose = coordinator.install()
    await harness.emitAfterEach(harness.router.currentRoute.value)
    coordinator.prepareNavigation({ name: 'project', slug: 'pet-toy-store' })
    const generation = coordinator.ledger.currentGeneration()

    harness.emitError(new Error('route failed'))

    expect(onRouteError).toHaveBeenCalledOnce()
    expect(coordinator.ledger.currentGeneration()).toBe(generation + 1)
    expect(coordinator.ledger.pendingIntent()).toBeNull()
    dispose()
    expect(harness.listeners.size).toBe(0)
  })

  it('retries iframe-only joint history steps and resolves after the parent route commits', async () => {
    const harness = createHarness('preview')
    let retry
    const clearTimeoutFn = vi.fn()
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
      setTimeoutFn: (callback) => {
        retry = callback
        return 1
      },
      clearTimeoutFn,
    })
    coordinator.install()

    const result = coordinator.traverseVerifiedReturn({
      name: 'project',
      slug: 'pet-toy-store',
    })
    expect(harness.router.back).toHaveBeenCalledTimes(1)

    retry()
    expect(harness.router.back).toHaveBeenCalledTimes(2)
    harness.router.currentRoute.value = {
      name: 'project',
      params: { slug: 'pet-toy-store' },
    }
    harness.emitBeforeEach(harness.router.currentRoute.value)
    retry()
    expect(harness.router.back).toHaveBeenCalledTimes(2)
    await harness.emitAfterEach(harness.router.currentRoute.value)

    await expect(result).resolves.toBe(true)
    expect(clearTimeoutFn).toHaveBeenCalled()
  })

  it('uses the captured top-level history length to skip entries added by a preview iframe', async () => {
    const harness = createHarness('preview')
    harness.router.currentRoute.value = {
      name: 'preview',
      params: { slug: 'pet-toy-store', side: 'front' },
    }
    harness.historyObject.length = 4
    const coordinator = createPortfolioNavigationCoordinator({
      ...harness,
      nextTickFn: () => Promise.resolve(),
      setTimeoutFn: () => 1,
    })
    coordinator.install()
    await harness.emitAfterEach(harness.router.currentRoute.value)
    expect(coordinator.ledger.current().historyLength).toBe(4)

    harness.historyObject.length = 6
    const result = coordinator.traverseVerifiedReturn({
      name: 'project',
      slug: 'pet-toy-store',
    })
    expect(harness.router.go).toHaveBeenCalledWith(-3)
    expect(harness.router.back).not.toHaveBeenCalled()

    harness.router.currentRoute.value = {
      name: 'project',
      params: { slug: 'pet-toy-store' },
    }
    harness.emitBeforeEach(harness.router.currentRoute.value)
    await harness.emitAfterEach(harness.router.currentRoute.value)
    await expect(result).resolves.toBe(true)
  })
})
