import { nextTick, reactive } from 'vue'

import { getProjectScreenshot } from '@/data/projectScreenshots'

const VISUAL_ROUTE_NAMES = new Set(['projects', 'project', 'preview'])
const ROLE_BY_ROUTE = Object.freeze({
  projects: 'catalog',
  project: 'detail',
  preview: 'cover',
})

export const projectVisualState = reactive({
  active: false,
  slug: '',
  role: '',
  image: '',
  direction: 'forward',
  token: 0,
  contentWaiting: false,
  phase: 'idle',
})

let hostElement = null
let hiddenSlots = []
let pendingTravel = null
let activeToken = 0

function visualRole(route) {
  return ROLE_BY_ROUTE[route?.name] ?? ''
}

function projectSlug(route) {
  const value = route?.params?.slug
  return typeof value === 'string' ? value : ''
}

function isModifiedActivation(event) {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (typeof event.button === 'number' && event.button !== 0) ||
    event.defaultPrevented
  )
}

export function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
}

function findSlot(slug, role) {
  if (!slug || !role || typeof document === 'undefined') {
    return null
  }
  return document.querySelector(
    `[data-project-visual="${role}"][data-project-slug="${CSS.escape(slug)}"]`,
  )
}

function captureRawRect(element) {
  if (!element) {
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

function getSlotSurface(slot) {
  return slot?.closest?.('figure') ?? slot
}

function parseClipInsets(value, width, height) {
  const numbers = [...String(value || '').matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((match) =>
    Number(match[1]),
  )
  if (!numbers.length) {
    return { top: 0, right: 0, bottom: 0, left: 0 }
  }
  const [top, right = top, bottom = top, left = right] = numbers
  return {
    top: Math.max(0, top),
    right: Math.max(0, right),
    bottom: Math.max(0, bottom),
    left: Math.max(0, Math.min(width, left)),
  }
}

function readAperture(host = hostElement) {
  if (!host) {
    return null
  }
  const style = getComputedStyle(host)
  const matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform)
  const width = host.offsetWidth
  const height = host.offsetHeight
  const clip = parseClipInsets(style.clipPath, width, height)
  const localWidth = Math.max(0, width - clip.left - clip.right)
  const localHeight = Math.max(0, height - clip.top - clip.bottom)
  return {
    x: matrix.e + matrix.a * clip.left + host.offsetLeft,
    y: matrix.f + matrix.d * clip.top + host.offsetTop,
    width: matrix.a * localWidth,
    height: matrix.d * localHeight,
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

function setHostGeometry(host, source, destination, animate) {
  if (isSameProjectGeometry(source, destination)) {
    host.style.transform = `translate3d(${destination.x}px, ${destination.y}px, 0) scale(1)`
    host.style.clipPath = 'inset(0px 0px 0px 0px)'
    host.style.transition = 'none'
    return false
  }

  const scale = Math.max(source.width / destination.width, source.height / destination.height)
  const apertureWidth = source.width / scale
  const apertureHeight = source.height / scale
  const clipLeft = (destination.width - apertureWidth) / 2
  const clipRight = Math.max(0, destination.width - apertureWidth - clipLeft)
  const clipTop = (destination.height - apertureHeight) / 2
  const clipBottom = Math.max(0, destination.height - apertureHeight - clipTop)
  const startTransform = `translate3d(${source.x - scale * clipLeft}px, ${source.y - scale * clipTop}px, 0) scale(${scale})`
  const startClip = `inset(${clipTop}px ${clipRight}px ${clipBottom}px ${clipLeft}px)`
  const endTransform = `translate3d(${destination.x}px, ${destination.y}px, 0) scale(1)`
  const endClip = 'inset(0px 0px 0px 0px)'

  host.style.left = '0px'
  host.style.top = '0px'
  host.style.width = `${destination.width}px`
  host.style.height = `${destination.height}px`
  host.style.transform = startTransform
  host.style.clipPath = startClip
  host.style.transition = 'none'
  void host.offsetWidth

  if (!animate) {
    host.style.transform = endTransform
    host.style.clipPath = endClip
    return false
  }

  const duration = projectVisualState.direction === 'back' ? '230ms' : '340ms'
  const curve =
    projectVisualState.direction === 'back' ? 'var(--ease-signal-in)' : 'var(--ease-signal-out)'
  host.style.transition = `transform ${duration} ${curve}, clip-path ${duration} ${curve}`
  host.style.transform = endTransform
  host.style.clipPath = endClip
  return true
}

function restoreHiddenSlots() {
  for (const element of hiddenSlots) {
    element.style.removeProperty('visibility')
  }
  hiddenSlots = []
}

export function finishProjectVisualTravel({ revealContent = true } = {}) {
  activeToken += 1
  projectVisualState.token = activeToken
  if (hostElement) {
    hostElement.style.transition = 'none'
  }
  restoreHiddenSlots()
  projectVisualState.active = false
  projectVisualState.role = ''
  projectVisualState.image = ''
  projectVisualState.slug = ''
  projectVisualState.direction = 'forward'
  projectVisualState.phase = 'idle'
  if (revealContent) {
    projectVisualState.contentWaiting = false
  }
}

export function settleProjectVisualTravel(event) {
  if (
    !projectVisualState.active ||
    event.target !== hostElement ||
    !['transform', 'clip-path'].includes(event.propertyName)
  ) {
    return
  }
  finishProjectVisualTravel()
}

function freezeProjectVisualTravel() {
  if (!projectVisualState.active || !hostElement) {
    return
  }
  const style = getComputedStyle(hostElement)
  hostElement.style.transition = 'none'
  hostElement.style.transform = style.transform
  hostElement.style.clipPath = style.clipPath === 'none' ? 'inset(0px 0px 0px 0px)' : style.clipPath
}

function captureBeforeNavigation(to, from, pending) {
  if (isModifiedActivation({ defaultPrevented: false }) || !VISUAL_ROUTE_NAMES.has(to.name)) {
    return null
  }

  const fromRole = visualRole(from)
  const toRole = visualRole(to)
  if (!fromRole || !toRole || (to.name === 'projects' && from.name === 'projects')) {
    return null
  }

  const targetSlug = projectSlug(to)
  let sourceSlug = projectSlug(from)
  let source = pending?.source ?? null

  if (from.name === 'projects') {
    sourceSlug = targetSlug || pending?.sourceSlug || ''
  } else if (to.name === 'projects') {
    sourceSlug = projectSlug(from)
  }

  if (!sourceSlug || (targetSlug && targetSlug !== sourceSlug)) {
    return null
  }

  if (projectVisualState.active) {
    source = { active: true }
  } else if (!source) {
    source = captureRawRect(findSlot(sourceSlug, fromRole))
  }
  if (!source) {
    return null
  }

  return {
    sourceSlug,
    sourceRole: fromRole,
    targetSlug: sourceSlug,
    targetRole: toRole,
    source,
    destinationName: to.name,
    direction: to.name === 'projects' || from.name === 'preview' ? 'back' : 'forward',
  }
}

async function waitForDestination(slug, role) {
  await nextTick()
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const slot = findSlot(slug, role)
    if (slot && captureRawRect(slot)) {
      return slot
    }
    await new Promise((resolve) => {
      globalThis.requestAnimationFrame?.(resolve) ?? setTimeout(resolve, 16)
    })
  }
  return null
}

async function beginTravel(travel) {
  if (!hostElement || travel.destinationName === 'not-found') {
    finishProjectVisualTravel()
    return
  }
  projectVisualState.phase = 'traveling'
  await new Promise((resolve) => {
    globalThis.requestAnimationFrame?.(resolve) ?? setTimeout(resolve, 16)
  })
  await new Promise((resolve) => {
    globalThis.requestAnimationFrame?.(resolve) ?? setTimeout(resolve, 16)
  })
  const destinationSlot = await waitForDestination(travel.targetSlug, travel.targetRole)
  if (!destinationSlot) {
    finishProjectVisualTravel()
    return
  }

  const source = travel.source.active ? readAperture() : travel.source
  const destination = captureRawRect(destinationSlot)
  if (!source || !destination) {
    finishProjectVisualTravel()
    return
  }

  restoreHiddenSlots()
  const destinationSurface = getSlotSurface(destinationSlot)
  destinationSurface.style.visibility = 'hidden'
  hiddenSlots.push(destinationSurface)

  activeToken += 1
  projectVisualState.token = activeToken
  projectVisualState.active = true
  projectVisualState.slug = travel.targetSlug
  projectVisualState.role = travel.targetRole
  projectVisualState.image = getProjectScreenshot({ slug: travel.targetSlug })
  projectVisualState.direction = travel.direction
  await nextTick()
  if (!hostElement || projectVisualState.token !== activeToken) {
    return
  }
  const animated = setHostGeometry(hostElement, source, destination, true)
  if (!animated) {
    finishProjectVisualTravel()
  }
}

export function installProjectVisualNavigation(router, getHostElement) {
  hostElement = typeof getHostElement === 'function' ? getHostElement() : getHostElement

  const captureLinkIntent = (event) => {
    if (isModifiedActivation(event)) {
      return
    }
    const anchor = event.target?.closest?.('a[href]')
    if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) {
      return
    }
    const from = router.currentRoute.value
    let to
    try {
      to = router.resolve(anchor.href)
    } catch {
      return
    }
    if (to.fullPath === from.fullPath) {
      return
    }
    const fromSlug =
      projectSlug(from) || anchor.closest('[data-project-slug]')?.dataset.projectSlug || ''
    const targetSlug = projectSlug(to) || fromSlug
    if (!fromSlug || targetSlug !== fromSlug) {
      return
    }
    const fromRole = visualRole(from)
    const toRole = visualRole(to)
    if (!fromRole || !toRole) {
      return
    }
    pendingTravel = {
      sourceSlug: fromSlug,
      sourceSlugHint: fromSlug,
      source: projectVisualState.active
        ? { active: true }
        : captureRawRect(findSlot(fromSlug, fromRole)),
    }
  }

  router.beforeEach((to, from) => {
    const pending = pendingTravel
    pendingTravel = null
    let travel = captureBeforeNavigation(to, from, pending)

    if (!travel && from.name === 'projects' && to.name !== 'projects') {
      const stateSlug = to.state?.portfolioSourceSlug
      if (stateSlug) {
        travel = {
          sourceSlug: stateSlug,
          sourceRole: 'catalog',
          targetSlug: stateSlug,
          targetRole: visualRole(to),
          source: captureRawRect(findSlot(stateSlug, 'catalog')),
          destinationName: to.name,
          direction: 'forward',
        }
      }
    }

    if (!travel) {
      if (!VISUAL_ROUTE_NAMES.has(to.name)) {
        finishProjectVisualTravel()
      }
      return true
    }

    freezeProjectVisualTravel()
    projectVisualState.contentWaiting = to.name === 'project' && !prefersReducedMotion()
    projectVisualState.phase = 'waiting'
    if (prefersReducedMotion()) {
      finishProjectVisualTravel()
      travel = null
    }
    router.__portfolioPendingTravel = travel
    return true
  })

  router.afterEach(async (to, from, failure) => {
    const travel = router.__portfolioPendingTravel
    delete router.__portfolioPendingTravel
    if (failure || !travel || prefersReducedMotion()) {
      if (projectVisualState.active || projectVisualState.contentWaiting) {
        finishProjectVisualTravel()
      }
      return
    }
    await beginTravel(travel)
  })

  document.addEventListener('click', captureLinkIntent, true)
  return () => {
    document.removeEventListener('click', captureLinkIntent, true)
    finishProjectVisualTravel()
  }
}
