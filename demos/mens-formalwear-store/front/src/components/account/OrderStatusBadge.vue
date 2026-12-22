<template>
  <span class="portal-badge" :class="toneClass">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
})

const toneClass = computed(() => {
  if (['COMPLETED', 'PAID', 'SUCCESS'].includes(props.status)) {
    return 'is-success'
  }
  if (['PENDING_PAYMENT', 'WAITING_SHIP', 'WAITING_RETURN'].includes(props.status)) {
    return 'is-warning'
  }
  if (['CANCELED', 'REJECTED', 'FAILED'].includes(props.status)) {
    return 'is-danger'
  }
  return 'is-info'
})
</script>
