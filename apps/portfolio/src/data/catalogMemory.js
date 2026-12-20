import {
  CATALOG_SNAPSHOT_VERSION,
  PORTFOLIO_ENTRY_KEY,
  cloneCatalogSnapshot,
  createCatalogSnapshot,
  createNavigationId,
  createPortfolioEntry,
  isValidCatalogSnapshot,
  readPortfolioEntry,
  removePortfolioEntry,
  updatePortfolioEntry,
  writePortfolioEntry,
} from './portfolioNavigation'

export { CATALOG_SNAPSHOT_VERSION, isValidCatalogSnapshot }

export function readCatalogSnapshot(historyState) {
  const entry = readPortfolioEntry(historyState)
  return entry?.catalog ? cloneCatalogSnapshot(entry.catalog) : null
}

export function readCatalogMemory(historyObject = globalThis.history) {
  return readCatalogSnapshot(historyObject?.state) ?? createCatalogSnapshot()
}

export function rememberCatalogState(patch = {}, historyObject = globalThis.history) {
  const existing = readPortfolioEntry(historyObject?.state)
  const entry =
    existing ??
    createPortfolioEntry({
      route: { name: 'projects' },
      documentId: 'portfolio-document',
      entryId: createNavigationId(),
      catalog: createCatalogSnapshot(),
    })
  if (!entry) {
    return createCatalogSnapshot()
  }

  const next = updatePortfolioEntry(entry, {
    scrollY: patch.scrollY,
    catalog: patch,
  })
  if (!next) {
    return entry.catalog ? cloneCatalogSnapshot(entry.catalog) : createCatalogSnapshot()
  }
  writePortfolioEntry(historyObject, next)
  return next.catalog ? cloneCatalogSnapshot(next.catalog) : createCatalogSnapshot()
}

export function resetCatalogMemory(historyObject = globalThis.history) {
  if (!historyObject?.state || !historyObject.state[PORTFOLIO_ENTRY_KEY]) {
    return false
  }
  return removePortfolioEntry(historyObject)
}
