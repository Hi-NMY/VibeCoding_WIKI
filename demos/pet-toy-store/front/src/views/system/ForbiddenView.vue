<script setup>
import SystemErrorPage from '@/components/feedback/SystemErrorPage.vue'
import catImage from '@/assets/images/pets/cat.webp'
</script>

<template>
  <SystemErrorPage
    code="403"
    title="这里暂时不开放。"
    description="你暂时没有访问这个页面的权限。你可以返回上一页，或回到首页继续发现适合毛孩子的玩具。"
    :image="catImage"
    image-alt="正在看向镜头的猫咪"
  />
</template>
