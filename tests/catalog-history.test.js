import { describe, expect, it } from 'vitest'

import {
  CATALOG_SNAPSHOT_VERSION,
  isValidCatalogSnapshot,
  readCatalogMemory,
  readCatalogSnapshot,
  rememberCatalogState,
  resetCatalogMemory,
} from '../apps/portfolio/src/data/catalogMemory.js'
import {
  PORTFOLIO_ENTRY_KEY,
  PORTFOLIO_ENTRY_VERSION,
  createCatalogSnapshot,
  createPortfolioNavigationLedger,
  createPortfolioEntry,
  isValidFocusToken,
  isValidPortfolioEntry,
  normalizeCatalogSnapshot,
  readPortfolioEntry,
  updatePortfolioEntry,
  writePortfolioEntry,
} from '../apps/portfolio/src/data/portfolioNavigation.js'

function createHistory(initialState = {}) {
  let state = initialState
  const urls = []
  return {
    history: {
      get state() {
        return state
      },
      location: { href: 'https://portfolio.test/projects' },
      replaceState(next, _title, url) {
        state = structuredClone(next)
        urls.push(url)
      },
    },
    urls,
    setState(next) {
      state = structuredClone(next)
    },
  }
}

function createEntry(route = { name: 'projects' }, patch = {}) {
  return createPortfolioEntry({
    route,
    documentId: 'document-one',
    entryId: 'entry-one',
    ...patch,
  })
}

function legacyCatalog(overrides = {}) {
  return {
    version: 2,
    search: '宠物',
    businessType: '宠物零售',
    framework: 'Vue 3',
    previewSide: 'front',
    scrollY: 420,
    sourceSlug: 'pet-toy-store',
    sourceViewport: { width: 2560, height: 1440 },
    hasEnteredCatalog: true,
    ...overrides,
  }
}

describe('catalog history snapshots', () => {
  it('keeps current independent filters, scroll, and source data without adding URL parameters', () => {
    const older = createHistory({ back: '/projects?page=1', current: '/projects', position: 1 })
    const newer = createHistory({ back: '/projects?page=2', current: '/projects', position: 2 })

    rememberCatalogState(
      {
        search: '宠物',
        presence: ['front', 'admin'],
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'pet-retail',
        scrollY: 420,
        sourceSlug: 'pet-toy-store',
        sourceViewport: { width: 2560, height: 1440 },
      },
      older.history,
    )
    rememberCatalogState(
      {
        search: '户外',
        presence: ['miniProgram'],
        businessCategoryId: 'installation',
        businessSubcategoryId: 'travel-gear',
        scrollY: 900,
        sourceSlug: 'camping-gear-marketplace',
        sourceViewport: { width: 390, height: 844 },
      },
      newer.history,
    )

    expect(readCatalogMemory(older.history)).toMatchObject({
      version: CATALOG_SNAPSHOT_VERSION,
      search: '宠物',
      presence: ['front', 'admin'],
      businessCategoryId: 'commerce',
      businessSubcategoryId: 'pet-retail',
      scrollY: 420,
      sourceSlug: 'pet-toy-store',
    })
    expect(readCatalogMemory(newer.history)).toMatchObject({
      search: '户外',
      presence: ['miniProgram'],
      businessCategoryId: 'installation',
      businessSubcategoryId: 'travel-gear',
      scrollY: 900,
      sourceSlug: 'camping-gear-marketplace',
    })
    expect(older.history.state).toMatchObject({
      back: '/projects?page=1',
      current: '/projects',
      position: 1,
    })
    expect(older.urls.at(-1)).toBe('https://portfolio.test/projects')
    expect(newer.urls.at(-1)).toBe('https://portfolio.test/projects')
    expect(JSON.stringify(older.history.state)).not.toContain('framework')
    expect(JSON.stringify(older.history.state)).not.toContain('previewSide')
    expect(JSON.stringify(older.history.state)).not.toContain('businessType')
  })

  it('uses only the entry attached to the requested history object', () => {
    const forward = createHistory()
    rememberCatalogState(
      {
        presence: ['admin'],
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'pet-retail',
        scrollY: 640,
        sourceSlug: 'sports-marketplace-community',
      },
      forward.history,
    )
    const unrelated = createHistory()
    rememberCatalogState(
      {
        presence: ['front'],
        businessCategoryId: 'community',
        businessSubcategoryId: 'sports-retail',
        scrollY: 10,
      },
      unrelated.history,
    )

    expect(readCatalogMemory(forward.history)).toMatchObject({
      presence: ['admin'],
      businessCategoryId: 'commerce',
      businessSubcategoryId: 'pet-retail',
      scrollY: 640,
      sourceSlug: 'sports-marketplace-community',
    })
    expect(readCatalogMemory(createHistory().history)).toMatchObject({
      search: '',
      presence: [],
      businessCategoryId: '',
      businessSubcategoryId: '',
      scrollY: 0,
      sourceSlug: '',
    })
  })

  it('migrates a v2 snapshot by preserving only validated neutral fields', () => {
    const entry = {
      ...createEntry(),
      catalog: legacyCatalog(),
    }

    expect(normalizeCatalogSnapshot(entry.catalog)).toEqual({
      version: CATALOG_SNAPSHOT_VERSION,
      search: '宠物',
      presence: [],
      businessCategoryId: '',
      businessSubcategoryId: '',
      scrollY: 420,
      sourceSlug: 'pet-toy-store',
      sourceViewport: { width: 2560, height: 1440 },
      hasEnteredCatalog: true,
    })
    expect(readCatalogSnapshot({ [PORTFOLIO_ENTRY_KEY]: entry })).toEqual({
      version: CATALOG_SNAPSHOT_VERSION,
      search: '宠物',
      presence: [],
      businessCategoryId: '',
      businessSubcategoryId: '',
      scrollY: 420,
      sourceSlug: 'pet-toy-store',
      sourceViewport: { width: 2560, height: 1440 },
      hasEnteredCatalog: true,
    })
  })

  it('sanitizes stale current IDs field-by-field without resetting valid independent fields', () => {
    const snapshot = {
      ...createCatalogSnapshot({
        search: '宠物',
        presence: ['front'],
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'pet-retail',
      }),
      presence: ['front', 'removed-side'],
      businessCategoryId: 'removed-category',
    }
    const entry = { ...createEntry(), catalog: snapshot }

    expect(isValidCatalogSnapshot(snapshot)).toBe(false)
    expect(readCatalogSnapshot({ [PORTFOLIO_ENTRY_KEY]: entry })).toMatchObject({
      search: '宠物',
      presence: ['front'],
      businessCategoryId: '',
      businessSubcategoryId: 'pet-retail',
    })
  })

  it.each([
    null,
    {},
    { version: 1, search: '旧值' },
    { ...createCatalogSnapshot(), version: 99, search: '旧值' },
    { ...createCatalogSnapshot(), presence: 'front', search: '旧值' },
    { ...createCatalogSnapshot(), scrollY: -1, search: '旧值' },
    { ...createCatalogSnapshot(), sourceSlug: 'Bad Slug!', search: '旧值' },
    {
      ...createCatalogSnapshot(),
      sourceViewport: { width: 0, height: 844 },
      search: '旧值',
    },
    legacyCatalog({ previewSide: 'unknown' }),
    legacyCatalog({ framework: ['bad'] }),
  ])(
    'rejects malformed or unsupported snapshots instead of partially restoring them',
    (snapshot) => {
      expect(normalizeCatalogSnapshot(snapshot)).toBeNull()
      expect(readCatalogSnapshot({ [PORTFOLIO_ENTRY_KEY]: { catalog: snapshot } })).toBeNull()
    },
  )

  it('keeps unrelated history state and reset removes only the catalog entry', () => {
    const entry = createHistory({ routerState: { current: '/projects' } })
    rememberCatalogState({ search: '宠物', scrollY: 300 }, entry.history)
    expect(entry.history.state.routerState).toEqual({ current: '/projects' })

    resetCatalogMemory(entry.history)
    expect(readCatalogSnapshot(entry.history.state)).toBeNull()
    expect(entry.history.state.routerState).toEqual({ current: '/projects' })
  })
})

describe('portfolio navigation entry records', () => {
  it('creates a strict versioned record and preserves unrelated router fields', () => {
    const entry = createEntry(
      { name: 'preview', params: { slug: 'pet-toy-store', side: 'admin' } },
      { scrollY: 880, focus: { type: 'detail-return' } },
    )
    const history = createHistory({
      routerState: { current: '/preview/pet-toy-store/admin', position: 4 },
    })

    expect(entry).toMatchObject({
      version: PORTFOLIO_ENTRY_VERSION,
      entryId: 'entry-one',
      documentId: 'document-one',
      route: { name: 'preview', slug: 'pet-toy-store', side: 'admin' },
      scrollY: 880,
      focus: { type: 'detail-return' },
      catalog: null,
    })
    expect(writePortfolioEntry(history.history, entry)).toBe(true)
    expect(history.history.state.routerState).toEqual(entryRouterState())
    expect(history.history.state[PORTFOLIO_ENTRY_KEY]).toEqual(entry)
  })

  it.each([
    ['version', (entry) => ({ ...entry, version: 1 })],
    ['route', (entry) => ({ ...entry, route: { name: 'project', slug: 'Bad Slug!' } })],
    ['focus', (entry) => ({ ...entry, focus: { type: 'catalog-project', slug: 'Bad Slug!' } })],
    [
      'predecessor',
      (entry) => ({ ...entry, predecessor: { entryId: '', route: { name: 'projects' } } }),
    ],
    [
      'catalog',
      (entry) => ({
        ...entry,
        catalog: { ...createCatalogSnapshot(), presence: 'front' },
      }),
    ],
  ])('rejects a record with invalid %s instead of partially applying it', (_field, mutate) => {
    const entry = createEntry()
    expect(isValidPortfolioEntry(mutate(entry))).toBe(false)
    expect(readPortfolioEntry({ [PORTFOLIO_ENTRY_KEY]: mutate(entry) })).toBeNull()
  })

  it('upgrades a valid legacy catalog entry on read and preserves its neutral navigation fields', () => {
    const entry = {
      ...createEntry(),
      catalog: legacyCatalog(),
    }

    expect(isValidPortfolioEntry(entry)).toBe(false)
    expect(readPortfolioEntry({ [PORTFOLIO_ENTRY_KEY]: entry })).toMatchObject({
      entryId: 'entry-one',
      catalog: {
        version: CATALOG_SNAPSHOT_VERSION,
        search: '宠物',
        presence: [],
        businessCategoryId: '',
        businessSubcategoryId: '',
        scrollY: 420,
        sourceSlug: 'pet-toy-store',
        hasEnteredCatalog: true,
      },
    })
  })

  it('ignores legacy portfolioCatalog state and invalid fields during creation', () => {
    const legacy = {
      portfolioCatalog: {
        version: 1,
        search: '宠物',
        scrollY: 120,
      },
    }
    expect(readPortfolioEntry(legacy)).toBeNull()
    expect(readCatalogSnapshot(legacy)).toBeNull()

    const entry = createEntry(
      { name: 'projects' },
      {
        focus: { type: 'catalog-project', slug: 'Bad Slug!' },
        predecessor: { entryId: '', route: { name: 'projects' } },
        catalog: { version: 1 },
      },
    )
    expect(entry.focus).toBeNull()
    expect(entry.predecessor).toBeNull()
    expect(entry.catalog).toMatchObject({
      version: CATALOG_SNAPSHOT_VERSION,
      search: '',
      presence: [],
      businessCategoryId: '',
      businessSubcategoryId: '',
      scrollY: 0,
    })
  })

  it('validates focus tokens and rejects unknown route identities', () => {
    expect(isValidFocusToken({ type: 'catalog-project', slug: 'pet-toy-store' })).toBe(true)
    expect(isValidFocusToken({ type: 'detail-preview', side: 'front' })).toBe(true)
    expect(isValidFocusToken({ type: 'detail-preview', side: 'unknown' })).toBe(false)
    expect(createPortfolioEntry({ route: { name: 'unknown' } })).toBeNull()
  })

  it('clamps scroll updates and rejects malformed update fields without losing valid ones', () => {
    const entry = createEntry({ name: 'projects' })
    const updated = updatePortfolioEntry(entry, {
      scrollY: 999_999_999,
      focus: { type: 'catalog-project', slug: 'pet-toy-store' },
      catalog: {
        search: '宠物',
        presence: ['front', 'removed-side'],
        businessCategoryId: 'removed-category',
        businessSubcategoryId: 'pet-retail',
      },
    })

    expect(updated.scrollY).toBe(10_000_000)
    expect(updated.focus).toEqual({ type: 'catalog-project', slug: 'pet-toy-store' })
    expect(updated.catalog).toMatchObject({
      search: '宠物',
      presence: ['front'],
      businessCategoryId: '',
      businessSubcategoryId: 'pet-retail',
      scrollY: 10_000_000,
    })
  })
})

describe('portfolio navigation ledger', () => {
  function createLedger() {
    let nextId = 0
    return createPortfolioNavigationLedger({
      documentId: 'current-document',
      createEntryId: () => `generated-entry-${++nextId}`,
    })
  }

  it('creates fresh portfolio-link destinations with a verified current predecessor', () => {
    const ledger = createLedger()
    ledger.adopt(
      createPortfolioEntry({
        route: { name: 'projects' },
        documentId: 'current-document',
        entryId: 'catalog-entry',
      }),
    )

    const navigation = ledger.beginPortfolioNavigation({
      name: 'project',
      slug: 'pet-toy-store',
    })

    expect(navigation.entry).toMatchObject({
      entryId: 'generated-entry-1',
      documentId: 'current-document',
      route: { name: 'project', slug: 'pet-toy-store' },
      predecessor: {
        entryId: 'catalog-entry',
        route: { name: 'projects' },
      },
    })
    expect(navigation.intent).toMatchObject({
      kind: 'portfolio-link',
      direction: 'forward',
      expectedRoute: { name: 'project', slug: 'pet-toy-store' },
    })
    ledger.adopt(navigation.entry)
    expect(ledger.findReturnPredecessor({ name: 'projects' }).entryId).toBe('catalog-entry')
  })

  it('rejects missing or cross-document predecessors and falls back safely', () => {
    const ledger = createLedger()
    ledger.adopt(
      createPortfolioEntry({
        route: { name: 'preview', slug: 'pet-toy-store', side: 'front' },
        documentId: 'other-document',
        entryId: 'preview-entry',
        predecessor: {
          entryId: 'detail-entry',
          route: { name: 'project', slug: 'pet-toy-store' },
        },
      }),
    )

    expect(ledger.beginVerifiedReturn({ name: 'project', slug: 'pet-toy-store' })).toMatchObject({
      allowed: false,
      target: null,
    })
  })

  it('classifies verified returns once and browser traversal on every other history move', () => {
    const ledger = createLedger()
    const catalog = createPortfolioEntry({
      route: { name: 'projects' },
      documentId: 'current-document',
      entryId: 'catalog-entry',
    })
    ledger.adopt(catalog)
    const navigation = ledger.beginPortfolioNavigation({
      name: 'project',
      slug: 'pet-toy-store',
    })
    ledger.adopt(navigation.entry)

    const verified = ledger.beginVerifiedReturn({
      name: 'projects',
    })
    expect(verified.allowed).toBe(true)
    expect(ledger.classifyPopstate()).toMatchObject({
      kind: 'verified-return',
      direction: 'back',
      expectedEntryId: 'catalog-entry',
    })
    expect(ledger.classifyPopstate()).toMatchObject({
      kind: 'browser-traversal',
      direction: 'unknown',
    })
  })

  it('lets the latest intent generation win over stale completion and traversal', () => {
    const ledger = createLedger()
    ledger.adopt(
      createPortfolioEntry({
        route: { name: 'projects' },
        documentId: 'current-document',
        entryId: 'catalog-entry',
      }),
    )
    const older = ledger.beginPortfolioNavigation({
      name: 'project',
      slug: 'pet-toy-store',
    })
    const newer = ledger.beginPortfolioNavigation(
      { name: 'project', slug: 'travel-gear-store' },
      { replace: true },
    )

    expect(newer.generation).toBeGreaterThan(older.generation)
    expect(newer.entry.predecessor).toBeNull()
    expect(ledger.completeIntent(older.generation)).toBe(false)
    expect(ledger.completeIntent(newer.generation)).toBe(true)
    expect(ledger.classifyPopstate().generation).toBeGreaterThan(newer.generation)
    expect(ledger.currentGeneration()).toBe(newer.generation + 1)
  })
})

function entryRouterState() {
  return { current: '/preview/pet-toy-store/admin', position: 4 }
}
