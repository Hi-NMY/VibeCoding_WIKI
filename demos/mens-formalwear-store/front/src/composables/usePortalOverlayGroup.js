import { nextTick, onBeforeUnmount, watch } from 'vue'

const OVERLAY_SELECTOR = '.portal-modal-layer, .portal-drawer-layer, .modal-layer, .preview-layer'
const INITIAL_FOCUS_SELECTOR = [
  '.portal-dialog-head button',
  '.size-assistant-modal header button',
  '.preview-toolbar button',
].join(', ')

export function usePortalOverlayGroup(activeOverlay, closeActiveOverlay) {
  let lastTrigger = null
  let previousOverflow = ''

  function focusCurrentOverlay() {
    const overlay = document.querySelector(OVERLAY_SELECTOR)
    const target =
      overlay?.querySelector(INITIAL_FOCUS_SELECTOR) ||
      overlay?.querySelector('input, textarea, select, button:not([aria-label^="关闭"])')
    target?.focus({ preventScroll: true })
  }

  function handleKeydown(event) {
    if (event.key !== 'Escape' || !activeOverlay.value || event.defaultPrevented) {
      return
    }
    event.preventDefault()
    closeActiveOverlay()
  }

  function restorePage() {
    document.body.style.overflow = previousOverflow
    previousOverflow = ''
  }

  watch(
    activeOverlay,
    async (nextOverlay, previousOverlay) => {
      if (nextOverlay && !previousOverlay) {
        lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
        previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      }

      if (nextOverlay) {
        await nextTick()
        focusCurrentOverlay()
        return
      }

      if (previousOverlay) {
        restorePage()
        await nextTick()
        if (lastTrigger?.isConnected) {
          lastTrigger.focus({ preventScroll: true })
        }
        lastTrigger = null
      }
    },
    { flush: 'post' },
  )

  window.addEventListener('keydown', handleKeydown)

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown)
    if (activeOverlay.value) {
      restorePage()
    }
  })
}
