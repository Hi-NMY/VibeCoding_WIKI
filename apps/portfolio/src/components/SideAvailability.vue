<template>
  <span
    class="availability"
    :class="{ 'is-available': side.available }"
    :title="side.available ? '可在线预览' : '暂未开放预览'"
  >
    <span class="availability-dot" aria-hidden="true"></span>
    {{ label }} · {{ side.available ? '可预览' : '暂未开放' }}
  </span>
</template>

<script setup>
defineProps({
  label: {
    type: String,
    required: true,
  },
  side: {
    type: Object,
    required: true,
  },
})
</script>
