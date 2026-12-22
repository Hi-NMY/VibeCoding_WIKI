<template>
  <AdminStatusView
    code="404"
    title="页面不存在"
    description="页面可能已经移动、下线，或链接地址不完整。可以返回管理工作台继续操作。"
  />
</template>
<script setup>
import AdminStatusView from '@/views/AdminStatusView.vue'
document.title = '404 · 正式男士正装运营管理'
</script>
