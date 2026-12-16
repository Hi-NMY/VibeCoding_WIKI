import { describe, expect, it } from 'vitest'

import {
  CATALOG_SNAPSHOT_VERSION,
  isValidCatalogSnapshot,
  readCatalogMemory,
  readCatalogSnapshot,
  rememberCatalogState,
  resetCatalogMemory,
} from '../apps/portfolio/src/data/catalogMemory.js'

function createEntry(initialState = {}) {
  let state = initialState
  return {
    history: {
      get state() {
        return state
      },
      replaceState(next) {
        state = structuredClone(next)
      },
    },
    setState(next) {
      state = structuredClone(next)
    },
  }
}

describe('catalog history snapshots', () => {
  it('keeps independent filter, scroll and source data on each catalog entry', () => {
    const older = createEntry({ back: '/projects?page=1', current: '/projects', position: 1 })
    const newer = createEntry({ back: '/projects?page=2', current: '/projects', position: 2 })

    rememberCatalogState(
      {
        search: '宠物',
        businessType: '宠物零售',
        framework: 'Vue 3',
        previewSide: 'front',
        scrollY: 420,
        sourceSlug: 'pet-toy-store',
        sourceViewport: { width: 2560, height: 1440 },
      },
      older.history,
    )
    rememberCatalogState(
      {
        search: '户外',
        businessType: '户外露营',
        previewSide: '',
        scrollY: 900,
        sourceSlug: 'camping-gear-marketplace',
        sourceViewport: { width: 390, height: 844 },
      },
      newer.history,
    )

    expect(readCatalogMemory(older.history)).toMatchObject({
      search: '宠物',
      businessType: '宠物零售',
      framework: 'Vue 3',
      previewSide: 'front',
      scrollY: 420,
      sourceSlug: 'pet-toy-store',
    })
    expect(readCatalogMemory(newer.history)).toMatchObject({
      search: '户外',
      businessType: '户外露营',
      previewSide: '',
      scrollY: 900,
      sourceSlug: 'camping-gear-marketplace',
    })
    expect(older.history.state).toMatchObject({
      back: '/projects?page=1',
      current: '/projects',
      position: 1,
    })
  })

  it('restores a forward entry after another history object changes', () => {
    const forward = createEntry()
    rememberCatalogState(
      {
        previewSide: 'admin',
        scrollY: 640,
        sourceSlug: 'sports-marketplace-community',
      },
      forward.history,
    )
    const unrelated = createEntry()
    rememberCatalogState({ previewSide: 'front', scrollY: 10 }, unrelated.history)

    expect(readCatalogMemory(forward.history)).toMatchObject({
      previewSide: 'admin',
      scrollY: 640,
      sourceSlug: 'sports-marketplace-community',
    })
  })

  it.each([
    null,
    { version: 99 },
    { version: CATALOG_SNAPSHOT_VERSION, scrollY: -1 },
    { version: CATALOG_SNAPSHOT_VERSION, previewSide: 'unknown' },
    { version: CATALOG_SNAPSHOT_VERSION, sourceSlug: 'Bad Slug!' },
    { version: CATALOG_SNAPSHOT_VERSION, sourceViewport: { width: 0, height: 844 } },
  ])('ignores a malformed or older snapshot instead of partially restoring it', (snapshot) => {
    expect(isValidCatalogSnapshot(snapshot)).toBe(false)
    expect(readCatalogSnapshot({ portfolioCatalog: snapshot })).toBeNull()
  })

  it('keeps unrelated history state and reset removes only the catalog snapshot', () => {
    const entry = createEntry({ routerState: { current: '/projects' } })
    rememberCatalogState({ search: '宠物', scrollY: 300 }, entry.history)
    expect(entry.history.state.routerState).toEqual({ current: '/projects' })

    resetCatalogMemory(entry.history)
    expect(readCatalogSnapshot(entry.history.state)).toBeNull()
  })
})
