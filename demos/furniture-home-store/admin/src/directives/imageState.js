const TRANSPARENT_IMAGE =
  'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='
const states = new WeakMap()

function setState(element, state) {
  element.dataset.imageState = state
  element.classList.toggle('image-state-loading', state === 'loading')
  element.classList.toggle('image-state-error', state === 'error')
}

function markLoaded(element) {
  if (element.dataset.imageState === 'error') return
  setState(element, 'loaded')
}

function markError(element) {
  if (element.dataset.imageState === 'error') return
  setState(element, 'error')
  element.removeAttribute('srcset')
  element.src = TRANSPARENT_IMAGE
}

function attach(element) {
  if (states.has(element)) return
  const onLoad = () => markLoaded(element)
  const onError = () => markError(element)
  element.addEventListener('load', onLoad)
  element.addEventListener('error', onError)
  states.set(element, { onLoad, onError })
  element.dataset.imageSource = element.getAttribute('src') || ''
  setState(element, 'loading')
  queueMicrotask(() => {
    if (!element.src) return
    if (element.complete && element.naturalWidth > 0) markLoaded(element)
    if (element.complete && element.naturalWidth === 0) markError(element)
  })
}

function resetIfSourceChanged(element) {
  const source = element.getAttribute('src') || ''
  if (!source || source === TRANSPARENT_IMAGE || source === element.dataset.imageSource) {
    return
  }
  element.dataset.imageSource = source
  setState(element, 'loading')
}

export default {
  mounted(element) {
    attach(element)
  },
  updated(element) {
    attach(element)
    resetIfSourceChanged(element)
  },
  unmounted(element) {
    const listeners = states.get(element)
    if (listeners) {
      element.removeEventListener('load', listeners.onLoad)
      element.removeEventListener('error', listeners.onError)
      states.delete(element)
    }
  },
}
