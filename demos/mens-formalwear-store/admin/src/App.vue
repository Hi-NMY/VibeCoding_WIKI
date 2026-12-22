<template>
  <AdminForbiddenView v-if="authStore.forbiddenPath" />
  <router-view v-else />
</template>

<script setup>
import AdminForbiddenView from '@/views/AdminForbiddenView.vue'
import { useAdminAuthStore } from '@/store/modules/auth'

const authStore = useAdminAuthStore()
</script>

<style lang="less" scoped></style>
