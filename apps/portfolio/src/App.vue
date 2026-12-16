<template>
  <div class="app-shell" :class="{ 'app-shell--catalog': isCatalog }">
    <main :class="isCatalog ? 'catalog-main' : 'shell site-main'">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useRoute } from 'vue-router'

const route = useRoute()
const isCatalog = computed(() => route.name === 'projects')
</script>
