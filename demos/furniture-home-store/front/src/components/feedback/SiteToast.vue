<script setup>
import { useToast } from '@/composables/useToast'

const { message, visible, dismissToast } = useToast()
</script>

<template>
  <Teleport to="body">
    <Transition name="toast-fade">
      <button
        v-if="visible"
        class="site-toast"
        type="button"
        role="status"
        aria-live="polite"
        @click="dismissToast"
      >
        {{ message }}
      </button>
    </Transition>
  </Teleport>
</template>

<style scoped>
.site-toast {
  position: fixed;
  z-index: 120;
  bottom: 28px;
  left: 50%;
  max-width: min(520px, calc(100vw - 40px));
  padding: 13px 20px;
  color: #fbf8f4;
  background: rgb(45 35 24 / 94%);
  border: 0;
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
  text-align: left;
  cursor: pointer;
  transform: translateX(-50%);
  backdrop-filter: blur(10px);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
