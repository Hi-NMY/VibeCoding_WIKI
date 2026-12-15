<template>
  <AppToast />
  <router-view />
  <AppFooter v-if="showFooter" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppToast from '@/components/feedback/AppToast.vue'
import AppFooter from '@/components/layout/AppFooter.vue'

const route = useRoute()
const showFooter = computed(
  () => !['login', 'register'].includes(String(route.name)),
)
</script>

<style lang="less" scoped></style>
