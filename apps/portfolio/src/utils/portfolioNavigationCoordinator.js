import { nextTick } from 'vue'

import {
  PORTFOLIO_ENTRY_KEY,
  clonePortfolioEntry,
  createCatalogSnapshot,
  createPortfolioEntry,
  createPortfolioNavigationLedger,
  isSameRouteIdentity,
  normalizeRouteIdentity,
  readPortfolioEntry,
  writePortfolioEntry,
} from '@/data/portfolioNavigation'
import {
  applyPortfolioEntryRestoration,
  createPortfolioRestorationCoordinator,
  setManualScrollRestoration,
} from '@/utils/portfolioRestoration'

function focusTokenFromElement(element) {
  if (!element || typeof element.closest !== 'function') {
    return null
  }
  const returnControl = element.closest('[data-portfolio-return]')
  if (returnControl?.dataset?.portfolioReturn === 'detail') {
    return { type: 'detail-return' }
  }
  if (returnControl?.dataset?.portfolioReturn === 'preview') {
    return { type: 'preview-return' }
  }
  const previewLink = element.closest('[data-preview-side]')
  if (previewLink?.dataset?.previewSide) {
    return { type: 'detail-preview', side: previewLink.dataset.previewSide }
  }
  const card = element.closest('.project-sample[data-project-slug]')
  if (card?.dataset?.projectSlug && element.closest('.project-card-link')) {
    return { type: 'catalog-project', slug: card.dataset.projectSlug }
  }
  return null
}

function focusHeading(route, documentObject) {
  const selector =
    route?.name === 'project' ? '#case-title' : route?.name === 'preview' ? '#preview-title' : ''
  const target = selector ? documentObject?.querySelector?.(selector) : null
  target?.focus?.({ preventScroll: true })
  return Boolean(target)
}

export function createPortfolioNavigationCoordinator({
  router,
  historyObject = globalThis.history,
  windowObject = globalThis.window,
  documentObject = globalThis.document,
  ledger = createPortfolioNavigationLedger(),
  nextTickFn = nextTick,
  onTraversal = () => {},
  onRouteError = () => {},
  setTimeoutFn = globalThis.setTimeout?.bind(globalThis),
  clearTimeoutFn = globalThis.clearTimeout?.bind(globalThis),
} = {}) {
  const plannedEntries = new Map()
  let pendingTraversal = null
  let installed = false
  let removeAfterEach
  let removeRouterError
  let restoringGeneration = -1
  let initialRouteSettled = false

  setManualScrollRestoration(historyObject)
  const restoration = createPortfolioRestorationCoordinator({
    ledger,
    windowObject,
    documentObject,
    historyObject,
  })

  function ensureHistorySnapshot({ restoreFocus = true } = {}) {
    const entry = ledger.current()
    if (!entry) {
      return null
    }
    writePortfolioEntry(historyObject, entry)
    return applyPortfolioEntryRestoration(entry, {
      windowObject,
      documentObject,
      restoreFocus,
    })
  }

  function saveOutgoingSnapshot(focus = focusTokenFromElement(documentObject?.activeElement)) {
    if (!ledger.current()) {
      return null
    }
    const patch = {
      scrollY: windowObject?.scrollY ?? 0,
    }
    if (focus !== undefined) {
      patch.focus = focus
    }
    return ledger.updateCurrent(patch)
  }

  function planDestination(route, options = {}) {
    return ledger.beginPortfolioNavigation(route, options)
  }

  function navigationState(navigation) {
    return navigation?.entry ? { [PORTFOLIO_ENTRY_KEY]: clonePortfolioEntry(navigation.entry) } : {}
  }

  function prepareNavigation(
    route,
    {
      replace = false,
      direction = 'forward',
      scrollY = windowObject?.scrollY ?? 0,
      focus = focusTokenFromElement(documentObject?.activeElement),
      catalog = null,
    } = {},
  ) {
    saveOutgoingSnapshot(focus)
    ensureHistorySnapshot({ restoreFocus: false })
    const navigation = planDestination(route, {
      replace,
      direction,
      scrollY: replace ? 0 : 0,
      focus: null,
      catalog,
    })
    if (navigation) {
      plannedEntries.set(navigation.entry.entryId, clonePortfolioEntry(navigation.entry))
      pendingTraversal = null
    }
    return navigation
  }

  function prepareVerifiedReturn(expectedRoute) {
    saveOutgoingSnapshot()
    ensureHistorySnapshot({ restoreFocus: false })
    return ledger.beginVerifiedReturn(normalizeRouteIdentity(expectedRoute))
  }

  function traverseVerifiedReturn(expectedRoute, { maxSteps = 48, retryDelay = 160 } = {}) {
    const targetRoute = normalizeRouteIdentity(expectedRoute)
    if (!targetRoute) {
      return Promise.resolve(false)
    }
    if (isSameRouteIdentity(router.currentRoute.value, targetRoute)) {
      return Promise.resolve(true)
    }
    const currentEntry = ledger.current()
    const jointHistoryGrowth =
      currentEntry?.route?.name === 'preview' && currentEntry.historyLength > 0
        ? Math.max(
            0,
            (historyObject?.length ?? currentEntry.historyLength) - currentEntry.historyLength,
          )
        : 0
    const initialBackDelta = 1 + jointHistoryGrowth

    return new Promise((resolve) => {
      let done = false
      let steps = 0
      let retryTimer
      let removeBeforeEach
      let removeAfterEach
      let navigationStarted = false
      let attemptedInitialDelta = false

      const finish = (result) => {
        if (done) {
          return
        }
        done = true
        clearTimeoutFn?.(retryTimer)
        removeBeforeEach?.()
        removeAfterEach?.()
        resolve(result)
      }

      removeBeforeEach = router.beforeEach((to) => {
        if (isSameRouteIdentity(to, targetRoute)) {
          navigationStarted = true
          clearTimeoutFn?.(retryTimer)
          removeBeforeEach?.()
          return
        }
        finish(false)
      })

      removeAfterEach = router.afterEach((to, _from, failure) => {
        if (navigationStarted) {
          finish(!failure && isSameRouteIdentity(to, targetRoute))
        }
      })

      const stepBack = () => {
        if (done || navigationStarted) {
          return
        }
        if (steps >= maxSteps) {
          finish(false)
          return
        }
        steps += 1
        const backDelta = attemptedInitialDelta ? 1 : initialBackDelta
        attemptedInitialDelta = true
        if (backDelta > 1 && typeof router.go === 'function') {
          router.go(-backDelta)
        } else {
          router.back()
        }
        retryTimer = setTimeoutFn?.(stepBack, retryDelay)
      }

      stepBack()
    })
  }

  function readCommittedEntry(route, intent = null) {
    if (intent?.destinationEntryId) {
      const historyEntry = readPortfolioEntry(historyObject?.state, route)
      const planned =
        historyEntry?.entryId === intent.destinationEntryId
          ? historyEntry
          : plannedEntries.get(intent.destinationEntryId)
      plannedEntries.delete(intent.destinationEntryId)
      if (planned) {
        return writtenOrClone(planned)
      }
    }

    const historyEntry = readPortfolioEntry(historyObject?.state, route)
    if (historyEntry) {
      const freshest = ledger.get(historyEntry.entryId)
      return writtenOrClone(
        freshest && freshest.documentId === historyEntry.documentId ? freshest : historyEntry,
      )
    }

    const normalizedRoute = normalizeRouteIdentity(route)
    if (!normalizedRoute) {
      return null
    }
    const fresh = createPortfolioEntry({
      route: normalizedRoute,
      documentId: ledger.documentId,
      catalog: normalizedRoute.name === 'projects' ? createCatalogSnapshot() : null,
    })
    return fresh ? writtenOrClone(fresh) : null
  }

  function writtenOrClone(entry) {
    const clone = clonePortfolioEntry(entry)
    writePortfolioEntry(historyObject, clone)
    return clone
  }

  async function settleRoute(
    route,
    {
      restoreFocus = true,
      focusNewRoute = false,
      intent = null,
      generation = ledger.currentGeneration(),
    } = {},
  ) {
    const entry = readCommittedEntry(route, intent)
    if (!entry) {
      return null
    }
    ledger.adopt(entry)
    if (entry.historyLength === 0 && Number.isInteger(historyObject?.length)) {
      const withHistoryLength = ledger.updateCurrent({
        historyLength: historyObject.length,
      })
      if (withHistoryLength) {
        writePortfolioEntry(historyObject, withHistoryLength)
      }
    }
    await nextTickFn()
    if (generation !== ledger.currentGeneration()) {
      return null
    }
    const shouldRestoreToken =
      restoreFocus &&
      Boolean(entry.focus) &&
      (intent?.kind === 'verified-return' ||
        intent?.kind === 'browser-traversal' ||
        pendingTraversal?.kind === 'browser-traversal')
    const result = applyPortfolioEntryRestoration(entry, {
      windowObject,
      documentObject,
      restoreFocus: shouldRestoreToken,
    })
    if (!shouldRestoreToken && restoreFocus && focusNewRoute) {
      focusHeading(entry.route, documentObject)
    }
    pendingTraversal = null
    plannedEntries.clear()
    return { entry, result }
  }

  async function handleRouteSettled(to, _from, failure) {
    if (failure) {
      ledger.invalidate()
      plannedEntries.clear()
      pendingTraversal = null
      onRouteError(failure)
      return
    }

    const pendingIntent = ledger.pendingIntent()
    const isInitialRoute = !initialRouteSettled
    initialRouteSettled = true
    let intent = null
    let generation = ledger.currentGeneration()
    if (pendingIntent?.kind === 'portfolio-link' || pendingIntent?.kind === 'replace') {
      intent = pendingIntent
      ledger.completeIntent(intent.generation)
      pendingTraversal = null
    } else if (pendingTraversal) {
      intent = pendingTraversal
      generation = intent.generation
    } else {
      intent = { kind: 'browser-traversal', generation }
    }

    if (!intent) {
      return
    }
    const restoreFocus = !isInitialRoute && intent.kind !== 'replace'
    const focusNewRoute = !isInitialRoute && intent.kind === 'portfolio-link'
    await settleRoute(to, {
      restoreFocus,
      focusNewRoute,
      intent,
      generation,
    })
  }

  function handlePopstate() {
    saveOutgoingSnapshot()
    pendingTraversal = ledger.classifyPopstate()
    onTraversal(pendingTraversal)
  }

  function handlePageShow() {
    ledger.invalidate()
    plannedEntries.clear()
    pendingTraversal = null
    onTraversal({
      kind: 'page-show',
      direction: 'none',
      generation: ledger.currentGeneration(),
    })
    scheduleSettledRestore({ restoreFocus: false })
  }

  async function scheduleSettledRestore({ restoreFocus = false } = {}) {
    const generation = ledger.currentGeneration()
    if (restoringGeneration === generation) {
      return null
    }
    restoringGeneration = generation
    return settleRoute(router.currentRoute.value, {
      restoreFocus,
      focusNewRoute: false,
      intent: null,
      generation,
    })
  }

  function reconcileAfterMount({ restoreFocus = false } = {}) {
    return scheduleSettledRestore({ restoreFocus })
  }

  function install() {
    if (installed) {
      return dispose
    }
    installed = true
    windowObject?.addEventListener?.('popstate', handlePopstate, true)
    windowObject?.addEventListener?.('pageshow', handlePageShow)
    removeAfterEach = router.afterEach(handleRouteSettled)
    removeRouterError = router.onError((error) => {
      ledger.invalidate()
      plannedEntries.clear()
      pendingTraversal = null
      onRouteError(error)
    })
    return dispose
  }

  function dispose() {
    windowObject?.removeEventListener?.('popstate', handlePopstate, true)
    windowObject?.removeEventListener?.('pageshow', handlePageShow)
    removeAfterEach?.()
    removeRouterError?.()
    plannedEntries.clear()
    installed = false
  }

  return {
    ledger,
    restoration,
    install,
    dispose,
    prepareNavigation,
    prepareVerifiedReturn,
    traverseVerifiedReturn,
    navigationState,
    saveOutgoingSnapshot,
    reconcileAfterMount,
    settleRoute,
  }
}

let activeCoordinator = null

export function installPortfolioNavigation(router, options = {}) {
  activeCoordinator?.dispose()
  activeCoordinator = createPortfolioNavigationCoordinator({ router, ...options })
  activeCoordinator.install()
  return activeCoordinator
}

export function getPortfolioNavigation() {
  return activeCoordinator
}
