<template>
  <StatusPage
    code="404"
    eyebrow="PAGE NOT FOUND / 页面不存在"
    title="没有找到这个页面"
    description="页面可能已经移动、下线，或链接地址不完整。可以返回首页，或继续浏览本季正装。"
    primary-label="返回首页"
    primary-to="/"
  />
</template>

<script setup>
import StatusPage from '@/components/status/StatusPage.vue'
document.title = '页面不存在 · 正式男士正装'
</script>
