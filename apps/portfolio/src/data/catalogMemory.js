export const CATALOG_SNAPSHOT_VERSION = 1
const CATALOG_STATE_KEY = 'portfolioCatalog'
const PREVIEW_SIDES = new Set(['', 'front', 'admin', 'both'])
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function createInitialState() {
  return {
    version: CATALOG_SNAPSHOT_VERSION,
    search: '',
    businessType: '',
    framework: '',
    previewSide: '',
    scrollY: 0,
    sourceSlug: '',
    sourceViewport: { width: 0, height: 0 },
    hasEnteredCatalog: false,
  }
}

let fallbackState = createInitialState()

function isPositiveViewportNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function isValidCatalogSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  if (value.version !== CATALOG_SNAPSHOT_VERSION) {
    return false
  }
  if (
    typeof value.search !== 'string' ||
    typeof value.businessType !== 'string' ||
    typeof value.framework !== 'string' ||
    !PREVIEW_SIDES.has(value.previewSide) ||
    typeof value.scrollY !== 'number' ||
    !Number.isFinite(value.scrollY) ||
    value.scrollY < 0 ||
    typeof value.hasEnteredCatalog !== 'boolean'
  ) {
    return false
  }
  if (
    typeof value.sourceSlug !== 'string' ||
    (value.sourceSlug && !SLUG_PATTERN.test(value.sourceSlug))
  ) {
    return false
  }
  const viewport = value.sourceViewport
  if (!viewport || typeof viewport !== 'object') {
    return false
  }
  return (
    (viewport.width === 0 && viewport.height === 0) ||
    (isPositiveViewportNumber(viewport.width) && isPositiveViewportNumber(viewport.height))
  )
}

function cloneSnapshot(snapshot) {
  return {
    ...snapshot,
    sourceViewport: { ...snapshot.sourceViewport },
  }
}

function mergeSnapshot(base, patch) {
  const candidate = {
    ...cloneSnapshot(base),
    ...patch,
    version: CATALOG_SNAPSHOT_VERSION,
  }
  if (patch?.sourceViewport) {
    candidate.sourceViewport = { ...patch.sourceViewport }
  }
  return isValidCatalogSnapshot(candidate) ? candidate : cloneSnapshot(base)
}

export function readCatalogSnapshot(historyState) {
  const snapshot = historyState?.[CATALOG_STATE_KEY]
  return isValidCatalogSnapshot(snapshot) ? cloneSnapshot(snapshot) : null
}

export function readCatalogMemory(historyObject = globalThis.history) {
  return readCatalogSnapshot(historyObject?.state) ?? cloneSnapshot(fallbackState)
}

export function rememberCatalogState(patch, historyObject = globalThis.history) {
  const current = readCatalogSnapshot(historyObject?.state) ?? fallbackState
  const next = mergeSnapshot(current, patch)
  fallbackState = next
  if (historyObject && typeof historyObject.replaceState === 'function') {
    const existing =
      historyObject.state && typeof historyObject.state === 'object' ? historyObject.state : {}
    historyObject.replaceState(
      { ...existing, [CATALOG_STATE_KEY]: cloneSnapshot(next) },
      '',
      globalThis.location?.href,
    )
  }
  return cloneSnapshot(next)
}

export function resetCatalogMemory(historyObject = globalThis.history) {
  fallbackState = createInitialState()
  if (
    historyObject?.state &&
    typeof historyObject.state === 'object' &&
    CATALOG_STATE_KEY in historyObject.state
  ) {
    const next = { ...historyObject.state }
    delete next[CATALOG_STATE_KEY]
    historyObject.replaceState(next, '', globalThis.location?.href)
  }
}
