<template>
  <fieldset class="contact-field" :aria-describedby="groupDescription">
    <legend>联系方式 <span class="field-required">必填</span></legend>
    <div class="contact-field-grid">
      <div ref="root" class="contact-method">
        <button
          :id="triggerId"
          ref="trigger"
          class="contact-method-trigger"
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          :aria-expanded="open"
          :aria-controls="listboxId"
          :aria-activedescendant="open ? optionId(activeIndex) : undefined"
          :aria-invalid="Boolean(methodError)"
          :aria-describedby="methodError ? methodErrorId : undefined"
          @click="toggleList"
          @keydown="handleTriggerKeydown"
        >
          <MessageCircle v-if="method === 'wechat'" :size="17" aria-hidden="true" />
          <MessagesSquare v-else :size="17" aria-hidden="true" />
          <span :id="triggerLabelId">{{ selectedMethod?.label ?? '选择微信 / QQ' }}</span>
          <ChevronDown
            class="contact-method-chevron"
            :class="{ 'is-open': open }"
            :size="16"
            aria-hidden="true"
          />
        </button>
        <ul
          v-show="open"
          :id="listboxId"
          class="contact-method-listbox"
          role="listbox"
          :aria-labelledby="triggerLabelId"
        >
          <li
            v-for="(option, index) in CONTACT_METHODS"
            :id="optionId(index)"
            :key="option.value"
            class="contact-method-option"
            :class="{ 'is-active': index === activeIndex }"
            role="option"
            :aria-selected="method === option.value"
            @mousedown.prevent
            @click="selectMethod(option.value)"
          >
            <MessageCircle v-if="option.value === 'wechat'" :size="16" aria-hidden="true" />
            <MessagesSquare v-else :size="16" aria-hidden="true" />
            <span>{{ option.label }}</span>
          </li>
        </ul>
      </div>

      <div class="contact-value">
        <label :for="valueId">{{ selectedMethod?.inputLabel ?? '联系方式账号' }}</label>
        <input
          :id="valueId"
          :value="value"
          type="text"
          autocomplete="off"
          :maxlength="INQUIRY_LIMITS.contactValue"
          :aria-invalid="Boolean(valueError)"
          :aria-describedby="valueError ? valueErrorId : undefined"
          @input="$emit('update:value', $event.target.value)"
        />
      </div>
    </div>
    <p v-if="methodError" :id="methodErrorId" class="field-error" role="alert">
      {{ methodError }}
    </p>
    <p v-if="valueError" :id="valueErrorId" class="field-error" role="alert">
      {{ valueError }}
    </p>
  </fieldset>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ChevronDown, MessageCircle, MessagesSquare } from '@lucide/vue'

import { CONTACT_METHODS, INQUIRY_LIMITS, getContactMethod } from '@/data/inquiryForms'

const props = defineProps({
  method: {
    type: String,
    default: '',
  },
  value: {
    type: String,
    default: '',
  },
  methodError: {
    type: String,
    default: '',
  },
  valueError: {
    type: String,
    default: '',
  },
  idPrefix: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:method', 'update:value'])

const root = ref(null)
const trigger = ref(null)
const open = ref(false)
const activeIndex = ref(0)

const triggerId = computed(() => `${props.idPrefix}-method`)
const triggerLabelId = computed(() => `${props.idPrefix}-method-label`)
const listboxId = computed(() => `${props.idPrefix}-method-listbox`)
const valueId = computed(() => `${props.idPrefix}-value`)
const methodErrorId = computed(() => `${props.idPrefix}-method-error`)
const valueErrorId = computed(() => `${props.idPrefix}-value-error`)
const selectedMethod = computed(() => getContactMethod(props.method))
const groupDescription = computed(
  () =>
    [props.methodError ? methodErrorId.value : '', props.valueError ? valueErrorId.value : '']
      .filter(Boolean)
      .join(' ') || undefined,
)
const optionId = (index) => `${props.idPrefix}-option-${index}`

function initialActiveIndex() {
  const index = CONTACT_METHODS.findIndex((option) => option.value === props.method)
  return index >= 0 ? index : 0
}

function openList(index = initialActiveIndex()) {
  activeIndex.value = index
  open.value = true
  document.addEventListener('pointerdown', handleOutsidePointer, true)
}

function closeList({ restoreFocus = false } = {}) {
  if (!open.value) {
    return
  }
  open.value = false
  document.removeEventListener('pointerdown', handleOutsidePointer, true)
  if (restoreFocus) {
    nextTick(() => trigger.value?.focus({ preventScroll: true }))
  }
}

function toggleList() {
  if (open.value) {
    closeList()
  } else {
    openList()
  }
}

function selectMethod(method) {
  emit('update:method', method)
  closeList({ restoreFocus: true })
}

function handleOutsidePointer(event) {
  if (!root.value?.contains(event.target)) {
    closeList()
  }
}

function handleTriggerKeydown(event) {
  const lastIndex = CONTACT_METHODS.length - 1
  if (event.key === 'Tab') {
    closeList()
    return
  }
  if (event.key === 'Escape') {
    if (open.value) {
      event.preventDefault()
      event.stopPropagation()
      closeList()
    }
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!open.value) {
      openList(initialActiveIndex())
    } else {
      activeIndex.value = activeIndex.value >= lastIndex ? 0 : activeIndex.value + 1
    }
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) {
      const selected = CONTACT_METHODS.findIndex((option) => option.value === props.method)
      openList(selected >= 0 ? selected : lastIndex)
    } else {
      activeIndex.value = activeIndex.value <= 0 ? lastIndex : activeIndex.value - 1
    }
    return
  }
  if ((event.key === 'Enter' || event.key === ' ') && open.value) {
    event.preventDefault()
    selectMethod(CONTACT_METHODS[activeIndex.value].value)
    return
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    openList()
    return
  }
  if (event.key === 'Home' && open.value) {
    event.preventDefault()
    activeIndex.value = 0
  } else if (event.key === 'End' && open.value) {
    event.preventDefault()
    activeIndex.value = lastIndex
  }
}

watch(
  () => props.method,
  (method) => {
    if (open.value) {
      const index = CONTACT_METHODS.findIndex((option) => option.value === method)
      activeIndex.value = index >= 0 ? index : 0
    }
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleOutsidePointer, true)
})
</script>
