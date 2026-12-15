<script setup>
import SystemErrorPage from '@/components/feedback/SystemErrorPage.vue'
import dogImage from '@/assets/images/pets/dog.webp'
</script>

<template>
  <SystemErrorPage
    code="404"
    title="这条小路没有玩具。"
    description="页面可能已移动、地址输入有误，或链接已经失效。回到首页，继续为毛孩子挑一件真正合适的玩具。"
    :image="dogImage"
    image-alt="坐在草地上的柯基"
  />
</template>
