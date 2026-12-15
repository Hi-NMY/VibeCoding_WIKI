<script setup>
import { ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  label: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  autocomplete: {
    type: String,
    default: 'off',
  },
  error: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])
const reveal = ref(false)

const inputId = `field-${props.label.replace(/\s+/g, '-')}`
</script>

<template>
  <div class="auth-field">
    <label :for="inputId">{{ label }}</label>
    <div class="input-shell">
      <input
        :id="inputId"
        :value="modelValue"
        :type="type === 'password' && reveal ? 'text' : type"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :aria-invalid="Boolean(error)"
        @input="emit('update:modelValue', $event.target.value)"
      />
      <button
        v-if="type === 'password'"
        type="button"
        :aria-label="reveal ? '隐藏密码' : '显示密码'"
        @click="reveal = !reveal"
      >
        <EyeOff v-if="reveal" :size="18" aria-hidden="true" />
        <Eye v-else :size="18" aria-hidden="true" />
      </button>
    </div>
    <p v-if="error" class="field-error">{{ error }}</p>
  </div>
</template>

<style scoped>
label {
  display: block;
  font-size: 13px;
  font-weight: 900;
  margin-bottom: 9px;
}

.input-shell {
  position: relative;
}

input {
  background: var(--canvas);
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--ink);
  font: inherit;
  font-size: 16px;
  min-height: 52px;
  padding: 0 48px 0 16px;
  width: 100%;
}

input:focus {
  border-color: var(--mint);
  outline: 3px solid rgba(104, 201, 190, 0.2);
}

.input-shell button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  display: flex;
  height: 44px;
  justify-content: center;
  position: absolute;
  right: 4px;
  top: 4px;
  width: 40px;
}

.field-error {
  color: #a83725;
  font-size: 12px;
  margin: 7px 0 0;
}

input::placeholder {
  color: var(--muted-ink);
}
</style>
