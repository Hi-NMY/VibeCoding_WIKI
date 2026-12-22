<template>
  <Transition name="toast-host">
    <div
      v-if="toast"
      class="toast-host"
      :class="`is-${toast.type}`"
      role="status"
      aria-live="polite"
    >
      <span></span>
      <p>{{ toast.message }}</p>
      <button type="button" aria-label="关闭提示" @click="dismissToast">
        <X :size="15" :stroke-width="1.7" />
      </button>
    </div>
  </Transition>
</template>

<script setup>
import { X } from '@lucide/vue'
import { useToast } from '@/composables/useToast'

const { toast, dismissToast } = useToast()
</script>

<style scoped>
.toast-host {
  position: fixed;
  z-index: 90;
  right: 32px;
  bottom: 32px;
  display: grid;
  grid-template-columns: 4px minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  width: min(420px, calc(100vw - 40px));
  padding: 14px 14px 14px 0;
  color: #fff;
  background: #02173e;
  box-shadow: 0 18px 48px rgba(2, 12, 32, 0.22);
}

.toast-host > span {
  align-self: stretch;
  background: #f99418;
}

.toast-host.is-error > span {
  background: #b84932;
}

.toast-host p {
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
}

.toast-host button {
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  color: rgba(255, 255, 255, 0.72);
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  place-items: center;
}

.toast-host-enter-active,
.toast-host-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.toast-host-enter-from,
.toast-host-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 560px) {
  .toast-host {
    right: 20px;
    bottom: 20px;
    left: 20px;
    width: auto;
  }
}
</style>
