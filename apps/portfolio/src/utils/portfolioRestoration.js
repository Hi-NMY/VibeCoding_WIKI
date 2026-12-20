const FOCUS_SELECTORS = {
  'detail-return': '[data-portfolio-return="detail"]',
  'preview-return': '[data-portfolio-return="preview"]',
}

export function setManualScrollRestoration(historyObject = globalThis.history) {
  if (!historyObject || typeof historyObject.scrollRestoration !== 'string') {
    return null
  }
  const previous = historyObject.scrollRestoration
  historyObject.scrollRestoration = 'manual'
  return previous
}

export function clampEntryScroll(scrollY, maximum = Number.POSITIVE_INFINITY) {
  const safeScroll = typeof scrollY === 'number' && Number.isFinite(scrollY) ? scrollY : 0
  const safeMaximum =
    typeof maximum === 'number' && Number.isFinite(maximum)
      ? Math.max(0, maximum)
      : Number.POSITIVE_INFINITY
  return Math.min(Math.max(0, safeScroll), safeMaximum)
}

export function resolvePortfolioFocusTarget(token, documentObject = globalThis.document) {
  if (!token || !documentObject?.querySelector) {
    return null
  }
  if (token.type === 'catalog-project') {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(token.slug ?? '')) {
      return null
    }
    return documentObject.querySelector(
      `.project-sample[data-project-slug="${token.slug}"] .project-card-link`,
    )
  }
  if (token.type === 'detail-preview') {
    if (!['front', 'admin'].includes(token.side)) {
      return null
    }
    return documentObject.querySelector(`[data-preview-side="${token.side}"]`)
  }
  const selector = FOCUS_SELECTORS[token.type]
  return selector ? documentObject.querySelector(selector) : null
}

function documentMaximumScroll(documentObject, windowObject) {
  const root = documentObject?.scrollingElement ?? documentObject?.documentElement
  const scrollHeight = root?.scrollHeight
  const height = windowObject?.innerHeight
  if (!Number.isFinite(scrollHeight) || !Number.isFinite(height)) {
    return Number.POSITIVE_INFINITY
  }
  return Math.max(0, scrollHeight - height)
}

export function applyPortfolioEntryRestoration(
  entry,
  {
    windowObject = globalThis.window,
    documentObject = globalThis.document,
    prepareView = () => {},
    restoreFocus = true,
  } = {},
) {
  if (!entry || !windowObject) {
    return {
      adjustedToVisible: false,
      focused: false,
      focusTarget: null,
      scrollY: 0,
    }
  }

  prepareView()
  const nextScrollY = clampEntryScroll(
    entry.scrollY,
    documentMaximumScroll(documentObject, windowObject),
  )
  windowObject.scrollTo?.({ left: 0, top: nextScrollY, behavior: 'auto' })

  const focusTarget = entry.focus ? resolvePortfolioFocusTarget(entry.focus, documentObject) : null
  let adjustedToVisible = false
  if (entry.focus?.type === 'catalog-project' && focusTarget?.getBoundingClientRect) {
    const rect = focusTarget.getBoundingClientRect()
    const height = windowObject.innerHeight ?? 0
    if (rect.top < 0 || rect.bottom > height) {
      focusTarget.scrollIntoView?.({ block: 'center', inline: 'nearest' })
      adjustedToVisible = true
    }
  }

  let focused = false
  if (restoreFocus && focusTarget?.focus) {
    focusTarget.focus({ preventScroll: true })
    focused =
      typeof documentObject.activeElement === 'undefined' ||
      documentObject.activeElement === focusTarget
  }

  return {
    adjustedToVisible,
    focused,
    focusTarget,
    scrollY: nextScrollY,
  }
}

export function createPortfolioRestorationCoordinator({
  ledger,
  windowObject = globalThis.window,
  documentObject = globalThis.document,
  historyObject = globalThis.history,
  prepareView = () => {},
} = {}) {
  setManualScrollRestoration(historyObject)

  function restoreCurrent({ restoreFocus = true, prepare = prepareView } = {}) {
    const entry = ledger?.current?.()
    if (!entry) {
      return null
    }
    return applyPortfolioEntryRestoration(entry, {
      windowObject,
      documentObject,
      prepareView: prepare,
      restoreFocus,
    })
  }

  function saveCurrent({ scrollY = windowObject?.scrollY ?? 0, focus } = {}) {
    if (!ledger?.current?.()) {
      return null
    }
    const patch = { scrollY }
    if (focus !== undefined) {
      patch.focus = focus
    }
    return ledger.updateCurrent(patch)
  }

  return {
    restoreCurrent,
    saveCurrent,
  }
}
