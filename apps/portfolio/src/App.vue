<template>
  <div class="app-shell" :class="{ 'app-shell--catalog': isCatalog }">
    <AppHeader v-if="usesAppHeader" />
    <main :class="isCatalog ? 'catalog-main' : 'shell site-main'">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'

const route = useRoute()
const isCatalog = computed(() => route.name === 'projects')
const usesAppHeader = computed(() => route.meta.appHeader === true)
</script>
