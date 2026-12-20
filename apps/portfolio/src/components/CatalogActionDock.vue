<template>
  <section ref="dock" class="rail-bottom" aria-label="项目咨询">
    <p class="rail-simulation-note">{{ catalogRailCopy.simulationNotice }}</p>
    <div class="inquiry-entry-list">
      <button
        class="inquiry-entry inquiry-entry--demand"
        type="button"
        @click="$emit('inquiry', 'demand')"
      >
        {{ catalogRailCopy.demandEntryLabel }}
      </button>
      <button
        class="inquiry-entry inquiry-entry--consultation"
        type="button"
        @click="$emit('inquiry', 'consultation')"
      >
        {{ catalogRailCopy.consultationEntryLabel }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { catalogRailCopy } from '@/data/catalogOptions'

defineEmits(['inquiry'])

const dock = ref(null)
let resizeObserver

function syncDockHeight() {
  const element = dock.value
  const shell = element?.closest?.('.catalog-shell')
  if (!element || !shell) {
    return
  }
  const height = Math.ceil(element.getBoundingClientRect().height)
  shell.style.setProperty('--catalog-action-dock-height', `${height}px`)
}

onMounted(() => {
  syncDockHeight()
  if (typeof ResizeObserver !== 'undefined' && dock.value) {
    resizeObserver = new ResizeObserver(syncDockHeight)
    resizeObserver.observe(dock.value)
  } else {
    window.addEventListener('resize', syncDockHeight)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', syncDockHeight)
  dock.value?.closest?.('.catalog-shell')?.style.removeProperty('--catalog-action-dock-height')
})
</script>
