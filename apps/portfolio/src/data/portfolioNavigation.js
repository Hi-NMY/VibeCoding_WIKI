export const PORTFOLIO_ENTRY_VERSION = 2
export const PORTFOLIO_ENTRY_KEY = 'portfolioEntry'
export const CATALOG_SNAPSHOT_VERSION = 2

const CATALOG_PREVIEW_SIDES = new Set(['', 'front', 'admin', 'both'])
const ROUTE_NAMES = new Set(['projects', 'project', 'preview', 'index', 'not-found'])
const FOCUS_TYPES = new Set([
  'catalog-project',
  'detail-preview',
  'detail-return',
  'preview-return',
])
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DOCUMENT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,160}$/
const MAX_SCROLL_Y = 10_000_000

export function createNavigationId(prefix = 'entry') {
  const random =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  return `${prefix}-${random}`
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isValidSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value)
}

function isPositiveViewportNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isValidViewport(value) {
  return (
    isRecord(value) &&
    ((value.width === 0 && value.height === 0) ||
      (isPositiveViewportNumber(value.width) && isPositiveViewportNumber(value.height)))
  )
}

export function isValidCatalogSnapshot(value) {
  if (!isRecord(value) || value.version !== CATALOG_SNAPSHOT_VERSION) {
    return false
  }
  if (
    typeof value.search !== 'string' ||
    typeof value.businessType !== 'string' ||
    typeof value.framework !== 'string' ||
    !CATALOG_PREVIEW_SIDES.has(value.previewSide) ||
    typeof value.scrollY !== 'number' ||
    !Number.isFinite(value.scrollY) ||
    value.scrollY < 0 ||
    typeof value.hasEnteredCatalog !== 'boolean' ||
    typeof value.sourceSlug !== 'string' ||
    (value.sourceSlug && !isValidSlug(value.sourceSlug))
  ) {
    return false
  }
  return isValidViewport(value.sourceViewport)
}

export function createCatalogSnapshot(patch = {}) {
  const candidate = {
    version: CATALOG_SNAPSHOT_VERSION,
    search: '',
    businessType: '',
    framework: '',
    previewSide: '',
    scrollY: 0,
    sourceSlug: '',
    sourceViewport: { width: 0, height: 0 },
    hasEnteredCatalog: false,
    ...patch,
  }
  if (isRecord(patch.sourceViewport)) {
    candidate.sourceViewport = { ...patch.sourceViewport }
  }
  return isValidCatalogSnapshot(candidate)
    ? cloneCatalogSnapshot(candidate)
    : createCatalogSnapshot()
}

export function cloneCatalogSnapshot(snapshot) {
  return {
    version: snapshot.version,
    search: snapshot.search,
    businessType: snapshot.businessType,
    framework: snapshot.framework,
    previewSide: snapshot.previewSide,
    scrollY: snapshot.scrollY,
    sourceSlug: snapshot.sourceSlug,
    sourceViewport: { ...snapshot.sourceViewport },
    hasEnteredCatalog: snapshot.hasEnteredCatalog,
  }
}

export function normalizeRouteIdentity(route) {
  if (!route || typeof route !== 'object') {
    return null
  }
  const name = route.name
  if (!ROUTE_NAMES.has(name)) {
    return null
  }
  if (name === 'project') {
    const slug = route.slug ?? route.params?.slug
    return isValidSlug(slug) ? { name, slug } : null
  }
  if (name === 'preview') {
    const slug = route.slug ?? route.params?.slug
    const side = route.side ?? route.params?.side
    return isValidSlug(slug) && ['front', 'admin'].includes(side) ? { name, slug, side } : null
  }
  return { name }
}

export function isValidRouteIdentity(value) {
  const normalized = normalizeRouteIdentity(value)
  if (!normalized) {
    return false
  }
  return (
    normalized.name === value.name &&
    (normalized.slug === undefined || normalized.slug === value.slug) &&
    (normalized.side === undefined || normalized.side === value.side)
  )
}

export function isSameRouteIdentity(first, second) {
  const left = normalizeRouteIdentity(first)
  const right = normalizeRouteIdentity(second)
  return Boolean(
    left &&
    right &&
    left.name === right.name &&
    left.slug === right.slug &&
    left.side === right.side,
  )
}

export function isValidFocusToken(value) {
  if (!isRecord(value) || !FOCUS_TYPES.has(value.type)) {
    return false
  }
  if (value.type === 'catalog-project') {
    return isValidSlug(value.slug)
  }
  if (value.type === 'detail-preview') {
    return ['front', 'admin'].includes(value.side)
  }
  return true
}

function isValidPredecessor(value) {
  return Boolean(
    isRecord(value) &&
    typeof value.entryId === 'string' &&
    value.entryId.length > 0 &&
    isValidRouteIdentity(value.route),
  )
}

function cloneFocusToken(value) {
  return value ? { ...value } : null
}

function clonePredecessor(value) {
  return value ? { entryId: value.entryId, route: { ...value.route } } : null
}

function clampScrollY(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0
  }
  return Math.min(MAX_SCROLL_Y, Math.max(0, value))
}

export function isValidPortfolioEntry(value, expectedRoute = null) {
  if (
    !isRecord(value) ||
    value.version !== PORTFOLIO_ENTRY_VERSION ||
    typeof value.entryId !== 'string' ||
    !value.entryId ||
    typeof value.documentId !== 'string' ||
    !DOCUMENT_ID_PATTERN.test(value.documentId) ||
    !isValidRouteIdentity(value.route) ||
    typeof value.scrollY !== 'number' ||
    !Number.isFinite(value.scrollY) ||
    value.scrollY < 0 ||
    value.scrollY > MAX_SCROLL_Y ||
    (value.historyLength !== undefined &&
      (!Number.isInteger(value.historyLength) ||
        value.historyLength < 0 ||
        value.historyLength > MAX_SCROLL_Y))
  ) {
    return false
  }
  if (value.predecessor !== null && !isValidPredecessor(value.predecessor)) {
    return false
  }
  if (value.focus !== null && !isValidFocusToken(value.focus)) {
    return false
  }
  if (value.route.name === 'projects') {
    if (!isValidCatalogSnapshot(value.catalog)) {
      return false
    }
  } else if (value.catalog !== null) {
    return false
  }
  return !expectedRoute || isSameRouteIdentity(value.route, expectedRoute)
}

export function clonePortfolioEntry(entry) {
  return {
    version: entry.version,
    entryId: entry.entryId,
    documentId: entry.documentId,
    route: { ...entry.route },
    predecessor: clonePredecessor(entry.predecessor),
    scrollY: entry.scrollY,
    historyLength: entry.historyLength ?? 0,
    focus: cloneFocusToken(entry.focus),
    catalog: entry.catalog ? cloneCatalogSnapshot(entry.catalog) : null,
  }
}

export function createPortfolioEntry({
  route,
  documentId = 'portfolio-document',
  entryId = createNavigationId(),
  predecessor = null,
  scrollY = 0,
  historyLength = 0,
  focus = null,
  catalog = null,
} = {}) {
  const normalizedRoute = normalizeRouteIdentity(route)
  if (!normalizedRoute || !DOCUMENT_ID_PATTERN.test(String(documentId))) {
    return null
  }

  const nextCatalog =
    normalizedRoute.name === 'projects'
      ? isValidCatalogSnapshot(catalog)
        ? cloneCatalogSnapshot(catalog)
        : createCatalogSnapshot()
      : null
  const nextScrollY = nextCatalog ? nextCatalog.scrollY : clampScrollY(scrollY)
  const entry = {
    version: PORTFOLIO_ENTRY_VERSION,
    entryId: typeof entryId === 'string' && entryId ? entryId : createNavigationId(),
    documentId,
    route: normalizedRoute,
    predecessor: isValidPredecessor(predecessor) ? clonePredecessor(predecessor) : null,
    scrollY: nextScrollY,
    historyLength,
    focus: isValidFocusToken(focus) ? cloneFocusToken(focus) : null,
    catalog: nextCatalog,
  }
  return isValidPortfolioEntry(entry) ? entry : null
}

export function updatePortfolioEntry(entry, patch = {}) {
  if (!isValidPortfolioEntry(entry) || !isRecord(patch)) {
    return null
  }

  const next = clonePortfolioEntry(entry)
  if (typeof patch.scrollY === 'number' && Number.isFinite(patch.scrollY) && patch.scrollY >= 0) {
    next.scrollY = clampScrollY(patch.scrollY)
    if (next.catalog) {
      next.catalog.scrollY = next.scrollY
    }
  }
  if (Number.isInteger(patch.historyLength) && patch.historyLength >= 0) {
    next.historyLength = Math.min(MAX_SCROLL_Y, patch.historyLength)
  }
  if (patch.focus === null || isValidFocusToken(patch.focus)) {
    next.focus = cloneFocusToken(patch.focus)
  }
  if (patch.catalog && next.route.name === 'projects') {
    const candidate = {
      ...next.catalog,
      ...patch.catalog,
      version: CATALOG_SNAPSHOT_VERSION,
    }
    if (isRecord(patch.catalog.sourceViewport)) {
      candidate.sourceViewport = { ...patch.catalog.sourceViewport }
    }
    if (isValidCatalogSnapshot(candidate)) {
      next.catalog = cloneCatalogSnapshot(candidate)
      next.scrollY = next.catalog.scrollY
    }
  }
  return isValidPortfolioEntry(next) ? next : null
}

export function readPortfolioEntry(historyState, expectedRoute = null) {
  const entry = historyState?.[PORTFOLIO_ENTRY_KEY]
  return isValidPortfolioEntry(entry, expectedRoute) ? clonePortfolioEntry(entry) : null
}

export function writePortfolioEntry(
  historyObject,
  entry,
  { uiLocation = globalThis.location } = {},
) {
  if (
    !historyObject ||
    typeof historyObject.replaceState !== 'function' ||
    !isValidPortfolioEntry(entry)
  ) {
    return false
  }
  const existing = isRecord(historyObject.state) ? historyObject.state : {}
  const next = { ...existing, [PORTFOLIO_ENTRY_KEY]: clonePortfolioEntry(entry) }
  const url = historyObject.location?.href ?? uiLocation?.href
  if (url) {
    historyObject.replaceState(next, '', url)
  } else {
    historyObject.replaceState(next, '')
  }
  return true
}

export function removePortfolioEntry(historyObject) {
  if (!historyObject?.state || !isRecord(historyObject.state)) {
    return false
  }
  if (!(PORTFOLIO_ENTRY_KEY in historyObject.state)) {
    return false
  }
  const next = { ...historyObject.state }
  delete next[PORTFOLIO_ENTRY_KEY]
  const url = historyObject.location?.href ?? globalThis.location?.href
  if (url) {
    historyObject.replaceState(next, '', url)
  } else {
    historyObject.replaceState(next, '')
  }
  return true
}

export function createPortfolioNavigationLedger({
  documentId = createNavigationId('document'),
  createEntryId = () => createNavigationId('entry'),
} = {}) {
  const entries = new Map()
  let currentEntryId = ''
  let generation = 0
  let pendingIntent = null

  function current() {
    const entry = entries.get(currentEntryId)
    return entry ? clonePortfolioEntry(entry) : null
  }

  function adopt(entry) {
    if (!isValidPortfolioEntry(entry)) {
      return null
    }
    const next = clonePortfolioEntry(entry)
    entries.set(next.entryId, next)
    currentEntryId = next.entryId
    return clonePortfolioEntry(next)
  }

  function update(entryId, patch = {}) {
    const entry = entries.get(entryId)
    if (!entry) {
      return null
    }
    const next = updatePortfolioEntry(entry, patch)
    if (!next) {
      return null
    }
    entries.set(next.entryId, next)
    return clonePortfolioEntry(next)
  }

  function updateCurrent(patch = {}) {
    return currentEntryId ? update(currentEntryId, patch) : null
  }

  function createDestination(
    route,
    { replace = false, scrollY = 0, focus = null, catalog = null } = {},
  ) {
    const previous = current()
    const predecessor =
      !replace && previous ? { entryId: previous.entryId, route: { ...previous.route } } : null
    return createPortfolioEntry({
      route,
      documentId,
      entryId: createEntryId(),
      predecessor,
      scrollY,
      focus,
      catalog,
    })
  }

  function beginPortfolioNavigation(
    route,
    { replace = false, direction = 'forward', scrollY = 0, focus = null, catalog = null } = {},
  ) {
    generation += 1
    const entry = createDestination(route, {
      replace,
      scrollY,
      focus,
      catalog,
    })
    if (!entry) {
      pendingIntent = null
      return null
    }
    const intent = {
      kind: replace ? 'replace' : 'portfolio-link',
      direction,
      generation,
      previousEntryId: currentEntryId,
      expectedRoute: { ...entry.route },
      destinationEntryId: entry.entryId,
    }
    pendingIntent = intent
    return {
      generation,
      intent: { ...intent, expectedRoute: { ...intent.expectedRoute } },
      entry: clonePortfolioEntry(entry),
    }
  }

  function findReturnPredecessor(expectedRoute) {
    const active = current()
    if (
      !active ||
      active.documentId !== documentId ||
      !active.predecessor ||
      !isSameRouteIdentity(active.predecessor.route, expectedRoute)
    ) {
      return null
    }
    const target = entries.get(active.predecessor.entryId)
    if (
      !target ||
      target.documentId !== documentId ||
      !isSameRouteIdentity(target.route, expectedRoute)
    ) {
      return null
    }
    return clonePortfolioEntry(target)
  }

  function beginVerifiedReturn(expectedRoute) {
    generation += 1
    const target = findReturnPredecessor(expectedRoute)
    if (!target) {
      pendingIntent = null
      return {
        allowed: false,
        generation,
        target: null,
      }
    }
    const intent = {
      kind: 'verified-return',
      direction: 'back',
      generation,
      expectedRoute: { ...target.route },
      expectedEntryId: target.entryId,
    }
    pendingIntent = intent
    return {
      allowed: true,
      generation,
      target: clonePortfolioEntry(target),
      intent: { ...intent, expectedRoute: { ...intent.expectedRoute } },
    }
  }

  function classifyPopstate() {
    if (pendingIntent?.kind === 'verified-return') {
      const intent = pendingIntent
      pendingIntent = null
      return {
        kind: 'verified-return',
        direction: 'back',
        generation: intent.generation,
        expectedEntryId: intent.expectedEntryId,
        expectedRoute: { ...intent.expectedRoute },
      }
    }
    generation += 1
    pendingIntent = null
    return {
      kind: 'browser-traversal',
      direction: 'unknown',
      generation,
    }
  }

  function completeIntent(intentGeneration) {
    if (intentGeneration !== generation) {
      return false
    }
    pendingIntent = null
    return true
  }

  function invalidate() {
    generation += 1
    pendingIntent = null
    return generation
  }

  return {
    documentId,
    adopt,
    current,
    get: (entryId) => {
      const entry = entries.get(entryId)
      return entry ? clonePortfolioEntry(entry) : null
    },
    update,
    updateCurrent,
    createDestination,
    beginPortfolioNavigation,
    findReturnPredecessor,
    beginVerifiedReturn,
    classifyPopstate,
    completeIntent,
    invalidate,
    currentGeneration: () => generation,
    pendingIntent: () => (pendingIntent ? { ...pendingIntent } : null),
  }
}
