<template>
  <div
    class="app-shell"
    :class="{
      'app-shell--catalog': isCatalog,
      'is-project-content-waiting': projectVisualState.contentWaiting,
    }"
    :data-project-visual-phase="projectVisualState.phase"
  >
    <AppHeader v-if="usesAppHeader" />
    <main :class="isCatalog ? 'catalog-main' : 'shell site-main'">
      <RouterView />
    </main>
    <div
      v-show="projectVisualState.active"
      ref="visualHost"
      class="project-visual-host"
      :data-project-slug="projectVisualState.slug"
      :data-visual-role="projectVisualState.role"
      aria-hidden="true"
      @transitionend="settleProjectVisualTravel"
    >
      <img
        v-if="projectVisualState.active"
        :src="projectVisualState.image"
        alt=""
        draggable="false"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import {
  installProjectVisualNavigation,
  projectVisualState,
  settleProjectVisualTravel,
} from '@/utils/projectVisualMotion'

const route = useRoute()
const router = useRouter()
const visualHost = ref(null)
const isCatalog = computed(() => route.name === 'projects')
const usesAppHeader = computed(() => ['projects', 'project', 'preview'].includes(route.name))
let uninstallVisualNavigation

onMounted(() => {
  uninstallVisualNavigation = installProjectVisualNavigation(router, visualHost.value)
})

onBeforeUnmount(() => {
  uninstallVisualNavigation?.()
})
</script>
