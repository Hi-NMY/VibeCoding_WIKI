<template>
  <header class="site-header">
    <div class="shell header-inner">
      <RouterLink class="brand" to="/projects" aria-label="返回项目目录">
        <span class="brand-mark" aria-hidden="true">VC</span>
        <span>VibeCoding WIKI</span>
      </RouterLink>
      <nav class="site-nav" aria-label="主导航">
        <RouterLink to="/projects">项目目录</RouterLink>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>
