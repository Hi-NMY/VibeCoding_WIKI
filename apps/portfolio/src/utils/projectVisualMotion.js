import { nextTick } from 'vue'

const decodedProjectImages = new Set()
const projectImagePreparation = new Map()
const projectMaskAnchors = new Map()
let activeMaskToken = 0
let activeMaskTransition = null

export function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
}

export function captureProjectVisualRect(element) {
  if (!element?.getBoundingClientRect) {
    return null
  }
  const rect = element.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) {
    return null
  }
  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
  }
}

export function isSameProjectGeometry(source, destination) {
  return (
    Math.abs(source.x - destination.x) < 0.5 &&
    Math.abs(source.y - destination.y) < 0.5 &&
    Math.abs(source.width - destination.width) < 0.5 &&
    Math.abs(source.height - destination.height) < 0.5
  )
}

export function getProjectMaskPolygon(rect, viewport = window) {
  const right = Math.min(viewport.innerWidth, rect.x + rect.width)
  const bottom = Math.min(viewport.innerHeight, rect.y + rect.height)
  const left = Math.max(0, rect.x)
  const top = Math.max(0, rect.y)
  if (right <= left || bottom <= top) {
    return null
  }
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ]
}

function removePreparation(slug) {
  projectImagePreparation.delete(slug)
  decodedProjectImages.delete(slug)
}

export function prepareProjectImage(slug, image) {
  if (!slug || !image) {
    return Promise.resolve(false)
  }
  if (decodedProjectImages.has(slug)) {
    return Promise.resolve(true)
  }
  const existing = projectImagePreparation.get(slug)
  if (existing) {
    return existing
  }
  if (!image.complete || !image.naturalWidth) {
    return Promise.resolve(false)
  }

  let preparation
  if (typeof image.decode !== 'function') {
    decodedProjectImages.add(slug)
    preparation = Promise.resolve(true)
  } else {
    preparation = image
      .decode()
      .then(() => {
        decodedProjectImages.add(slug)
        return true
      })
      .catch(() => {
        decodedProjectImages.delete(slug)
        return false
      })
      .finally(() => {
        projectImagePreparation.delete(slug)
      })
  }

  projectImagePreparation.set(slug, preparation)
  return preparation
}

export function isProjectImageReady(slug) {
  return Boolean(slug && decodedProjectImages.has(slug))
}

export function resetProjectImagePreparation(slug) {
  if (slug) {
    removePreparation(slug)
    return
  }
  decodedProjectImages.clear()
  projectImagePreparation.clear()
}

export function rememberProjectMaskAnchor(slug, rect, viewport = window) {
  if (!slug || !rect || !viewport) {
    return
  }
  const polygon = getProjectMaskPolygon(rect, viewport)
  if (!polygon) {
    return
  }
  projectMaskAnchors.set(slug, {
    rect: { ...rect },
    viewport: {
      width: viewport.innerWidth,
      height: viewport.innerHeight,
    },
  })
}

export function readProjectMaskAnchor(
  slug,
  viewport = typeof window === 'undefined' ? null : window,
) {
  const anchor = slug && projectMaskAnchors.get(slug)
  if (
    !anchor ||
    !viewport ||
    anchor.viewport.width !== viewport.innerWidth ||
    anchor.viewport.height !== viewport.innerHeight
  ) {
    return null
  }
  return { ...anchor.rect }
}

export function resetProjectMaskNavigationForTests() {
  cancelProjectMaskNavigation()
  projectMaskAnchors.clear()
  resetProjectImagePreparation()
}

function clearMaskData(root) {
  root.removeAttribute('data-portfolio-mask')
  root.style.removeProperty('--portfolio-mask-x')
  root.style.removeProperty('--portfolio-mask-y')
  root.style.removeProperty('--portfolio-mask-width')
  root.style.removeProperty('--portfolio-mask-height')
}

function applyMaskData(root, rect, direction) {
  root.dataset.portfolioMask = direction
  root.style.setProperty('--portfolio-mask-x', `${rect.x}px`)
  root.style.setProperty('--portfolio-mask-y', `${rect.y}px`)
  root.style.setProperty('--portfolio-mask-width', `${rect.width}px`)
  root.style.setProperty('--portfolio-mask-height', `${rect.height}px`)
}

export function cancelProjectMaskNavigation() {
  activeMaskToken += 1
  const transition = activeMaskTransition
  activeMaskTransition = null
  try {
    transition?.skipTransition?.()
  } catch {
    // The transition may already be finished or unsupported by the browser.
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    clearMaskData(document.documentElement)
  }
}

export async function navigateWithProjectMask({
  navigate,
  slug,
  direction = 'forward',
  sourceElement,
  sourceRect,
}) {
  cancelProjectMaskNavigation()
  if (typeof document === 'undefined' || typeof navigate !== 'function') {
    return navigate?.()
  }

  const capturedRect = sourceRect ?? captureProjectVisualRect(sourceElement)
  const anchorRect = direction === 'back' ? readProjectMaskAnchor(slug) : capturedRect
  if (direction === 'forward' && slug && capturedRect) {
    rememberProjectMaskAnchor(slug, capturedRect)
  }

  const imageReady = !slug || isProjectImageReady(slug)
  const canAnimate =
    imageReady &&
    anchorRect &&
    getProjectMaskPolygon(anchorRect) &&
    !prefersReducedMotion() &&
    typeof document.startViewTransition === 'function'

  if (!canAnimate) {
    return navigate()
  }

  const root = document.documentElement
  const token = ++activeMaskToken
  applyMaskData(root, anchorRect, direction)

  let transition
  try {
    transition = document.startViewTransition(async () => {
      await navigate()
      await nextTick()
    })
    activeMaskTransition = transition
  } catch {
    if (token === activeMaskToken) {
      clearMaskData(root)
    }
    return navigate()
  }

  transition.finished
    .catch(() => {})
    .finally(() => {
      if (token === activeMaskToken) {
        activeMaskTransition = null
        clearMaskData(root)
      }
    })
  return transition.updateCallbackDone
}
