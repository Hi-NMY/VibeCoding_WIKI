<script setup>
import { RefreshCw } from '@lucide/vue'

defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    required: true,
  },
  error: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue', 'refresh'])

defineOptions({
  inheritAttrs: false,
})
</script>

<template>
  <div class="captcha-field">
    <label for="captcha">图形验证码</label>
    <div class="captcha-row">
      <input
        id="captcha"
        :value="modelValue"
        v-bind="$attrs"
        autocomplete="off"
        inputmode="text"
        maxlength="4"
        placeholder="输入右侧字符"
        @input="emit('update:modelValue', $event.target.value.toUpperCase())"
      />
      <button
        class="captcha-card"
        type="button"
        title="刷新验证码"
        aria-label="刷新图形验证码"
        @click="emit('refresh')"
      >
        <img v-if="image" :src="image" alt="图形验证码" />
        <span v-else class="captcha-loading">加载中</span>
        <RefreshCw :size="16" aria-hidden="true" />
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

.captcha-row {
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr) 142px;
}

input {
  background: var(--canvas);
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--ink);
  font: inherit;
  font-size: 16px;
  min-height: 52px;
  padding: 0 16px;
  width: 100%;
}

input:focus {
  border-color: var(--mint);
  outline: 3px solid rgba(104, 201, 190, 0.2);
}

input::placeholder {
  color: var(--muted-ink);
}

.captcha-card {
  align-items: center;
  background: var(--sun);
  border: 0;
  border-radius: 10px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  gap: 12px;
  justify-content: center;
  min-height: 52px;
  padding: 0 12px;
  position: relative;
}

.captcha-card img {
  border-radius: 6px;
  height: 44px;
  object-fit: cover;
  width: 108px;
}

.captcha-card svg {
  flex-shrink: 0;
}

.captcha-loading {
  font-size: 12px;
  font-weight: 800;
}

.field-error {
  color: #a83725;
  font-size: 12px;
  margin: 7px 0 0;
}

@media (max-width: 460px) {
  .captcha-row {
    grid-template-columns: minmax(0, 1fr) 118px;
  }
}
</style>
