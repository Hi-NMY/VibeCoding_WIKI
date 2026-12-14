<template>
  <section class="unavailable-message">
    <MonitorX :size="34" aria-hidden="true" />
    <p class="eyebrow">NOT AVAILABLE</p>
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <RouterLink class="primary-button" to="/projects">返回项目目录</RouterLink>
  </section>
</template>

<script setup>
import { MonitorX } from '@lucide/vue'
import { RouterLink } from 'vue-router'

defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
})
</script>
