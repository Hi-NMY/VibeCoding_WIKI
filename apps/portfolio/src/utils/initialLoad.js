import { nextTick } from 'vue'

export function getInitialLoadController() {
  const controller = globalThis.__VCW_INITIAL_LOAD__
  return controller?.version === 1 && typeof controller.ready === 'function'
    ? controller
    : null
}

export function reportInitialLoadStage(stage) {
  getInitialLoadController()?.stage(stage)
}

export function deferInitialReveal(callback) {
  const controller = getInitialLoadController()
  return (
    typeof controller?.deferReveal === 'function' &&
    controller.deferReveal(callback) === true
  )
}

export function deferInitialFocus(callback) {
  const controller = getInitialLoadController()
  return (
    typeof controller?.deferFocus === 'function' &&
    controller.deferFocus(callback) === true
  )
}

export function scheduleInitialFocus(callback) {
  if (!deferInitialFocus(callback)) {
    callback()
  }
}

function defaultWaitForFrame() {
  return new Promise((resolve) => {
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(() => resolve())
      return
    }
    globalThis.setTimeout(resolve, 0)
  })
}

function routeIdentity(route) {
  return route?.fullPath ?? route?.path ?? ''
}

function withoutBootGate(documentElement, callback) {
  if (!documentElement?.hasAttribute?.('data-portfolio-booting')) {
    return callback()
  }
  documentElement.removeAttribute('data-portfolio-booting')
  try {
    return callback()
  } finally {
    documentElement.setAttribute('data-portfolio-booting', '')
  }
}

function viewportSize(viewport) {
  const width = viewport?.width ?? viewport?.innerWidth ?? globalThis.innerWidth ?? 0
  const height = viewport?.height ?? viewport?.innerHeight ?? globalThis.innerHeight ?? 0
  return { width, height }
}

export function collectVisibleInitialImages(
  root,
  {
    viewport,
    documentElement = root?.ownerDocument?.documentElement ?? globalThis.document?.documentElement,
  } = {},
) {
  if (!root?.querySelectorAll) {
    return []
  }
  const { width, height } = viewportSize(viewport)
  return withoutBootGate(documentElement, () => {
    const images = []
    const seen = new Set()
    for (const image of root.querySelectorAll('main img')) {
      if (seen.has(image) || !image.getBoundingClientRect) {
        continue
      }
      const rect = image.getBoundingClientRect()
      const intersectsViewport =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.right > 0 &&
        rect.bottom > 0 &&
        rect.left < width &&
        rect.top < height
      if (!intersectsViewport) {
        continue
      }
      const view = image.ownerDocument?.defaultView ?? globalThis
      if (
        typeof image.checkVisibility === 'function' &&
        !image.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      ) {
        continue
      }
      const style = view.getComputedStyle?.(image)
      if (
        style?.display === 'none' ||
        style?.visibility === 'hidden' ||
        Number.parseFloat(style?.opacity || 1) === 0
      ) {
        continue
      }
      seen.add(image)
      images.push(image)
    }
    return images
  })
}

function withSignal(promise, signal) {
  if (!signal) {
    return promise
  }
  if (signal.aborted) {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    let settled = false
    const finish = (value) => {
      if (settled) {
        return
      }
      settled = true
      signal.removeEventListener('abort', handleAbort)
      resolve(value)
    }
    const handleAbort = () => finish(false)
    signal.addEventListener('abort', handleAbort, { once: true })
    Promise.resolve(promise).then(finish, () => finish(true))
  })
}

function decodeImage(image, signal) {
  if (typeof image.decode !== 'function') {
    return Promise.resolve(true)
  }
  let decoding
  try {
    decoding = Promise.resolve(image.decode()).then(
      () => true,
      () => true,
    )
  } catch {
    return Promise.resolve(true)
  }
  return withSignal(decoding, signal)
}

export function waitForImageSettled(image, { signal } = {}) {
  if (!image || signal?.aborted) {
    return Promise.resolve(false)
  }
  const source = image.currentSrc || image.getAttribute?.('src')
  if (!source) {
    return Promise.resolve(true)
  }
  if (image.complete) {
    return image.naturalWidth > 0 ? decodeImage(image, signal) : Promise.resolve(true)
  }

  return new Promise((resolve) => {
    let settled = false
    const cleanup = () => {
      image.removeEventListener('load', handleLoad)
      image.removeEventListener('error', handleError)
      signal?.removeEventListener('abort', handleAbort)
    }
    const finish = (value) => {
      if (settled) {
        return
      }
      settled = true
      cleanup()
      resolve(value)
    }
    const handleAbort = () => finish(false)
    const handleLoad = () => {
      if (settled) {
        return
      }
      settled = true
      cleanup()
      decodeImage(image, signal).then(resolve)
    }
    const handleError = () => finish(true)

    image.addEventListener('load', handleLoad, { once: true })
    image.addEventListener('error', handleError, { once: true })
    signal?.addEventListener('abort', handleAbort, { once: true })
  })
}

export async function waitForVisibleInitialImages({
  root,
  signal,
  viewport,
  documentElement,
} = {}) {
  const images = collectVisibleInitialImages(root, { viewport, documentElement })
  await Promise.all(
    images.map((image) =>
      waitForImageSettled(image, {
        signal,
      }),
    ),
  )
  return images.length
}

export async function coordinateInitialDestination({
  router,
  mount,
  root,
  controller = getInitialLoadController(),
  nextTickFn = nextTick,
  waitForFrame = defaultWaitForFrame,
  waitForImages = waitForVisibleInitialImages,
}) {
  await router.isReady()
  await mount()

  if (!controller?.isActive?.()) {
    return { ready: false, destination: router.currentRoute.value }
  }

  let revision = 0
  let activeAbort
  const removeAfterEach = router.afterEach(() => {
    revision += 1
    activeAbort?.abort()
  })

  try {
    while (controller.isActive()) {
      const route = router.currentRoute.value
      const identity = routeIdentity(route)
      const observedRevision = revision
      const abort = new AbortController()
      activeAbort = abort

      await nextTickFn()
      if (
        abort.signal.aborted ||
        revision !== observedRevision ||
        identity !== routeIdentity(router.currentRoute.value)
      ) {
        continue
      }

      await waitForFrame()
      if (
        abort.signal.aborted ||
        revision !== observedRevision ||
        identity !== routeIdentity(router.currentRoute.value)
      ) {
        continue
      }

      await waitForImages({
        root: typeof root === 'function' ? root() : root,
        signal: abort.signal,
        route,
      })
      if (
        abort.signal.aborted ||
        revision !== observedRevision ||
        identity !== routeIdentity(router.currentRoute.value)
      ) {
        continue
      }

      controller.ready({ destination: route.name })
      return { ready: true, destination: route }
    }
    return { ready: false, destination: router.currentRoute.value }
  } finally {
    activeAbort?.abort()
    removeAfterEach?.()
  }
}
