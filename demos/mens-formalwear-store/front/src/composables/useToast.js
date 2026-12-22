import { readonly, ref } from 'vue'

const toast = ref(null)
let toastTimer

export function useToast() {
  function showToast(message, type = 'info') {
    window.clearTimeout(toastTimer)
    toast.value = {
      id: Date.now(),
      message,
      type,
    }
    toastTimer = window.setTimeout(() => {
      toast.value = null
    }, 2600)
  }

  function dismissToast() {
    window.clearTimeout(toastTimer)
    toast.value = null
  }

  return {
    toast: readonly(toast),
    showToast,
    dismissToast,
  }
}
