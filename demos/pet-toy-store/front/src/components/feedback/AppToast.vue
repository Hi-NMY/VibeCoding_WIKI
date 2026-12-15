<script setup>
import { CheckCircle2, Info, X } from '@lucide/vue'
import { useToast } from '@/composables/useToast'

const { messages, dismiss } = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite" aria-atomic="true">
      <TransitionGroup name="toast">
        <div
          v-for="message in messages"
          :key="message.id"
          class="toast"
          :class="`is-${message.tone}`"
        >
          <CheckCircle2 v-if="message.tone === 'success'" :size="19" aria-hidden="true" />
          <Info v-else :size="19" aria-hidden="true" />
          <span>{{ message.text }}</span>
          <button type="button" aria-label="关闭提示" @click="dismiss(message.id)">
            <X :size="16" aria-hidden="true" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  bottom: 26px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  left: 50%;
  pointer-events: none;
  position: fixed;
  transform: translateX(-50%);
  width: min(calc(100vw - 32px), 520px);
  z-index: 120;
}

.toast {
  align-items: center;
  background: var(--ink);
  border-radius: 12px;
  box-shadow: 0 16px 42px rgba(37, 54, 69, 0.24);
  color: #fff;
  display: grid;
  gap: 10px;
  grid-template-columns: auto 1fr auto;
  padding: 14px 15px;
  pointer-events: auto;
}

.toast.is-success {
  background: #2f6f67;
}

.toast span {
  font-size: 14px;
  line-height: 1.5;
}

.toast button {
  align-items: center;
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: flex;
  justify-content: center;
  padding: 4px;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
