<template>
  <footer class="site-footer" :class="{ 'is-compact': compact, 'is-collapsed': collapsed }">
    🐮 全网认准「<span class="site-footer__name">牛牛不码代码</span>」 · © 2026 保留所有不写代码的权利 ·
    <span class="site-footer__id">
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" class="site-footer__mark">
        <path
          fill="#07c160"
          d="M8.7 3C4.9 3 2 5.5 2 8.6c0 1.8 1 3.4 2.5 4.4l-.6 2 2.2-1.1c.8.2 1.6.4 2.5.4h.4c-.2-.5-.3-1-.3-1.6 0-3 2.9-5.4 6.4-5.4h.4C15 4.7 12.1 3 8.7 3zM6.5 6.2c.5 0 .9.4.9.9s-.4.9-.9.9-.9-.4-.9-.9.4-.9.9-.9zm4.4 0c.5 0 .9.4.9.9s-.4.9-.9.9-.9-.4-.9-.9.4-.9.9-.9z"
        />
        <path
          fill="#07c160"
          d="M22 12.8c0-2.7-2.6-4.9-5.8-4.9s-5.8 2.2-5.8 4.9 2.6 4.9 5.8 4.9c.7 0 1.4-.1 2-.3l2 1-.5-1.8c1.4-.9 2.3-2.3 2.3-3.8zm-7.7-1.4c.4 0 .7.3.7.7s-.3.7-.7.7-.7-.3-.7-.7.3-.7.7-.7zm3.8 0c.4 0 .7.3.7.7s-.3.7-.7.7-.7-.3-.7-.7.3-.7.7-.7z"
        />
      </svg>
      <strong class="site-footer__account">niuniubumadaima</strong>
    </span>
    · 备注来意
  </footer>
</template>

<script setup>
defineProps({
  compact: {
    type: Boolean,
    default: false,
  },
  collapsed: {
    type: Boolean,
    default: false,
  },
})
</script>

<style scoped>
.site-footer {
  padding: 18px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: #0f0f0f;
  color: #9a9a9a;
  font-size: 13px;
  line-height: 1.7;
  text-align: center;
}

.site-footer.is-compact {
  padding: 12px 6px;
  font-size: 10px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.site-footer__id {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  vertical-align: -2px;
}

.site-footer__name {
  color: #ffffff;
  font-weight: 800;
}

.site-footer__mark {
  flex: none;
  display: block;
}

.site-footer__account {
  color: #07c160;
  font-weight: 800;
  user-select: all;
}

.site-footer.is-collapsed {
  padding: 12px 4px;
  font-size: 0;
}

.site-footer.is-collapsed .site-footer__id {
  font-size: 9px;
}

@media (prefers-reduced-motion: reduce) {
  .site-footer {
    transition: none;
  }
}
</style>
