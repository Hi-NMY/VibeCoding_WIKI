import { readonly, ref } from 'vue'

const message = ref('')
const visible = ref(false)
let dismissTimer

function dismissToast() {
  window.clearTimeout(dismissTimer)
  visible.value = false
}

function showToast(text, duration = 2600) {
  if (!text) return
  window.clearTimeout(dismissTimer)
  message.value = text
  visible.value = true
  dismissTimer = window.setTimeout(() => {
    visible.value = false
  }, duration)
}

export function useToast() {
  return {
    message: readonly(message),
    visible: readonly(visible),
    showToast,
    dismissToast,
  }
}
