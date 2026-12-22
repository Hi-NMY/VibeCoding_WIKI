<template>
  <StatusPage
    code="403"
    eyebrow="ACCESS DENIED / 无访问权限"
    title="当前账户不能访问这个页面"
    description="登录状态仍然有效，但该页面不在你的可访问范围内。当前访问地址会保留，不会自动跳转。"
    primary-label="返回个人中心"
    primary-to="/account/profile"
  />
</template>

<script setup>
import StatusPage from '@/components/status/StatusPage.vue'
document.title = '无访问权限 · 正式男士正装'
</script>
