import { onBeforeUnmount, onMounted } from 'vue'

export function useReveal(rootRef) {
  let observer
  let mutationObserver

  onMounted(() => {
    const root = rootRef.value
    if (!root) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || !('IntersectionObserver' in window)) {
      root.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'))
      return
    }

    root.classList.add('reveal-enabled')
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' },
    )

    const register = (container) => {
      if (container.matches?.('.reveal:not(.is-visible)')) {
        observer.observe(container)
      }
      container.querySelectorAll?.('.reveal:not(.is-visible)').forEach((element) => {
        observer.observe(element)
      })
    }

    register(root)
    mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) register(node)
        })
      })
    })
    mutationObserver.observe(root, { childList: true, subtree: true })
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    mutationObserver?.disconnect()
  })
}
