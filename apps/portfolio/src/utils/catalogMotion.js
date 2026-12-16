let firstCatalogPresentationClaimed = false

export function claimCatalogFirstPresentation() {
  if (firstCatalogPresentationClaimed) {
    return false
  }
  firstCatalogPresentationClaimed = true
  return true
}

export function resetCatalogFirstPresentation() {
  firstCatalogPresentationClaimed = false
}

export function prefersReducedMotion(
  mediaQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null,
) {
  return Boolean(mediaQuery?.matches)
}

export function restoreCatalogPosition(slug, savedScrollY = 0) {
  if (typeof window === 'undefined') {
    return
  }

  const hasSavedPosition = Number.isFinite(savedScrollY) && savedScrollY >= 0
  if (hasSavedPosition) {
    window.scrollTo({ top: savedScrollY, left: 0, behavior: 'auto' })
  }

  const target = document.querySelector(
    `[data-project-visual="catalog"][data-project-slug="${slug}"]`,
  )
  if (!target) {
    return
  }

  const rect = target.getBoundingClientRect()
  const isVisible = rect.top >= 0 && rect.bottom <= window.innerHeight
  if (!isVisible) {
    target.scrollIntoView?.({ block: 'center', inline: 'nearest' })
  }
}

export function restoreCatalogFocus(slug) {
  if (typeof document === 'undefined') {
    return
  }

  const card = document.querySelector(
    `[data-project-visual="catalog"][data-project-slug="${slug}"]`,
  )
  const target = card?.closest('.project-sample')?.querySelector('.project-card-link')
  target?.focus?.({ preventScroll: true })
}
