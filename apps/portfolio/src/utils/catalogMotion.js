const PROJECT_TRANSITION_PREFIX = 'project-shot-'

export function getProjectTransitionName(slug) {
  return `${PROJECT_TRANSITION_PREFIX}${slug}`
}

export function prefersReducedMotion(
  mediaQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null,
) {
  return Boolean(mediaQuery?.matches)
}

export async function waitForProjectImage(slug, root = document) {
  const image = root.querySelector(`img[data-project-slug="${slug}"]`)
  if (!image) {
    return
  }

  if (typeof image.decode === 'function') {
    await image.decode().catch(() => {})
  }
}

export async function runSharedViewTransition(update) {
  const supportsViewTransition =
    typeof document !== 'undefined' && typeof document.startViewTransition === 'function'

  if (!supportsViewTransition || prefersReducedMotion()) {
    await update()
    return null
  }

  const transition = document.startViewTransition(async () => {
    await update()
  })

  try {
    await transition.finished
  } catch {
    // A newer transition may skip an older one. The route update has already completed.
  }

  return transition
}

export function restoreCatalogPosition(slug, savedScrollY = 0) {
  if (typeof window === 'undefined') {
    return
  }

  const hasSavedPosition = Number.isFinite(savedScrollY) && savedScrollY >= 0
  if (hasSavedPosition) {
    window.scrollTo({ top: savedScrollY, left: 0, behavior: 'auto' })
    return
  }

  const target = document.querySelector(`[data-project-slug="${slug}"]`)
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

  const target = document.querySelector(`[data-project-slug="${slug}"] .project-open`)
  target?.focus?.({ preventScroll: true })
}
