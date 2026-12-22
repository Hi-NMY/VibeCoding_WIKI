<template>
  <AdminStatusView
    code="403"
    title="无后台页面权限"
    description="当前管理员已登录，但没有访问该页面或其业务接口的权限。当前 URL 会保持不变。"
  />
</template>
<script setup>
import AdminStatusView from '@/views/AdminStatusView.vue'
document.title = '403 · 正式男士正装运营管理'
</script>
