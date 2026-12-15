import { readonly, ref } from 'vue'

const messages = ref([])
let nextId = 1

function dismiss(id) {
  messages.value = messages.value.filter((message) => message.id !== id)
}

export function showToast(text, tone = 'default') {
  const id = nextId++
  messages.value = [...messages.value, { id, text, tone }]
  window.setTimeout(() => dismiss(id), 2800)
}

export function useToast() {
  return {
    messages: readonly(messages),
    dismiss,
    showToast,
  }
}
