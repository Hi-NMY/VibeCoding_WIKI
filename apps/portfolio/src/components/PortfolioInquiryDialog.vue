<template>
  <dialog
    ref="dialog"
    class="inquiry-dialog"
    aria-labelledby="inquiry-dialog-title"
    @cancel.prevent="requestClose"
    @click="handleDialogClick"
    @close="handleNativeClose"
    @keydown="handleDialogKeydown"
  >
    <button
      class="inquiry-scrim"
      type="button"
      tabindex="-1"
      aria-hidden="true"
      @click="requestClose"
    ></button>

    <section ref="panel" class="inquiry-panel" :data-inquiry-kind="kind">
      <header class="inquiry-header">
        <div class="inquiry-heading">
          <p class="inquiry-kicker">{{ copy.eyebrow }}</p>
          <h2 id="inquiry-dialog-title" ref="title" tabindex="-1">{{ copy.title }}</h2>
          <p>{{ copy.description }}</p>
        </div>
        <button class="inquiry-close" type="button" aria-label="关闭表单" @click="requestClose">
          <X :size="20" aria-hidden="true" />
        </button>
      </header>

      <div class="inquiry-body">
        <form
          v-if="!showResult"
          id="portfolio-inquiry-form"
          class="inquiry-form"
          novalidate
          @submit.prevent="submitForm"
        >
          <template v-if="kind === 'demand'">
            <label class="inquiry-field" for="inquiry-title">
              <span class="inquiry-field-label">
                题目名 <span class="field-required">必填</span>
              </span>
              <input
                id="inquiry-title"
                ref="titleInput"
                :value="values.title"
                type="text"
                autocomplete="off"
                :maxlength="INQUIRY_LIMITS.title"
                :aria-invalid="Boolean(errors.title)"
                :aria-describedby="errors.title ? 'inquiry-title-error' : undefined"
                @input="updateField('title', $event.target.value)"
              />
              <span v-if="errors.title" id="inquiry-title-error" class="field-error" role="alert">
                {{ errors.title }}
              </span>
            </label>

            <label class="inquiry-field" for="inquiry-content">
              <span class="inquiry-field-label">
                需求内容 <span class="field-required">必填</span>
              </span>
              <textarea
                id="inquiry-content"
                ref="contentInput"
                :value="values.content"
                rows="6"
                :maxlength="INQUIRY_LIMITS.content"
                :aria-invalid="Boolean(errors.content)"
                :aria-describedby="errors.content ? 'inquiry-content-error' : undefined"
                @input="updateField('content', $event.target.value)"
              ></textarea>
              <span
                v-if="errors.content"
                id="inquiry-content-error"
                class="field-error"
                role="alert"
              >
                {{ errors.content }}
              </span>
            </label>

            <label class="inquiry-field" for="inquiry-extra">
              <span class="inquiry-field-label">
                额外要求 <span class="field-optional">选填</span>
              </span>
              <textarea
                id="inquiry-extra"
                ref="extraInput"
                :value="values.extra"
                rows="4"
                :maxlength="INQUIRY_LIMITS.extra"
                :aria-invalid="Boolean(errors.extra)"
                :aria-describedby="errors.extra ? 'inquiry-extra-error' : undefined"
                @input="updateField('extra', $event.target.value)"
              ></textarea>
              <span v-if="errors.extra" id="inquiry-extra-error" class="field-error" role="alert">
                {{ errors.extra }}
              </span>
            </label>
          </template>

          <label v-else class="inquiry-field" for="inquiry-question">
            <span class="inquiry-field-label"> 问题 <span class="field-required">必填</span> </span>
            <textarea
              id="inquiry-question"
              ref="questionInput"
              :value="values.question"
              rows="7"
              :maxlength="INQUIRY_LIMITS.question"
              :aria-invalid="Boolean(errors.question)"
              :aria-describedby="errors.question ? 'inquiry-question-error' : undefined"
              @input="updateField('question', $event.target.value)"
            ></textarea>
            <span
              v-if="errors.question"
              id="inquiry-question-error"
              class="field-error"
              role="alert"
            >
              {{ errors.question }}
            </span>
          </label>

          <ContactMethodField
            :method="values.contactMethod"
            :value="values.contactValue"
            :method-error="errors.contactMethod"
            :value-error="errors.contactValue"
            id-prefix="inquiry-contact"
            @update:method="updateField('contactMethod', $event)"
            @update:value="updateField('contactValue', $event)"
          />
        </form>

        <section
          v-else
          ref="resultNotice"
          class="inquiry-result"
          role="status"
          aria-live="polite"
          tabindex="-1"
        >
          <ShieldCheck :size="30" aria-hidden="true" />
          <p>{{ STATIC_INQUIRY_NOTICE }}</p>
        </section>
      </div>

      <footer class="inquiry-footer" :class="{ 'is-result': showResult }">
        <button class="secondary-button" type="button" @click="requestClose">
          {{ showResult ? '关闭' : '取消' }}
        </button>
        <button
          v-if="!showResult"
          class="primary-button"
          type="submit"
          form="portfolio-inquiry-form"
        >
          {{ copy.submitLabel }}
        </button>
      </footer>
    </section>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ShieldCheck, X } from '@lucide/vue'

import ContactMethodField from '@/components/ContactMethodField.vue'
import {
  INQUIRY_COPY,
  INQUIRY_LIMITS,
  STATIC_INQUIRY_NOTICE,
  createInquiryValues,
  firstInvalidInquiryField,
  validateInquiryForm,
} from '@/data/inquiryForms'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  kind: {
    type: String,
    default: 'demand',
  },
})

const emit = defineEmits(['close'])

const dialog = ref(null)
const panel = ref(null)
const title = ref(null)
const titleInput = ref(null)
const contentInput = ref(null)
const extraInput = ref(null)
const questionInput = ref(null)
const resultNotice = ref(null)
const values = ref(createInquiryValues(props.kind))
const errors = ref({})
const showResult = ref(false)

let returnFocusTarget = null
let previousBodyOverflow = ''
let previousBodyPaddingRight = ''
let pageScrollLocked = false
let closing = false

const copy = computed(() => INQUIRY_COPY[props.kind] ?? INQUIRY_COPY.demand)

function resetForm() {
  values.value = createInquiryValues(props.kind)
  errors.value = {}
  showResult.value = false
}

function lockPageScroll() {
  if (pageScrollLocked || typeof document === 'undefined') {
    return
  }
  previousBodyOverflow = document.body.style.overflow
  previousBodyPaddingRight = document.body.style.paddingRight
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  if (scrollbarWidth > 0) {
    const currentPadding = Number.parseFloat(window.getComputedStyle(document.body).paddingRight)
    document.body.style.paddingRight = `${(currentPadding || 0) + scrollbarWidth}px`
  }
  document.body.style.overflow = 'hidden'
  pageScrollLocked = true
}

function restorePageScroll() {
  if (!pageScrollLocked || typeof document === 'undefined') {
    return
  }
  document.body.style.overflow = previousBodyOverflow
  document.body.style.paddingRight = previousBodyPaddingRight
  pageScrollLocked = false
}

function openDialog() {
  const currentDialog = dialog.value
  if (!currentDialog || currentDialog.open) {
    return
  }
  const activeElement = document.activeElement
  if (
    !returnFocusTarget &&
    activeElement instanceof HTMLElement &&
    activeElement !== document.body &&
    activeElement !== currentDialog &&
    !currentDialog.contains(activeElement)
  ) {
    returnFocusTarget = activeElement
  }
  resetForm()
  closing = false
  lockPageScroll()
  if (typeof currentDialog.showModal === 'function') {
    currentDialog.showModal()
  } else {
    currentDialog.setAttribute('open', '')
  }
}

function closeDialog() {
  const currentDialog = dialog.value
  if (!currentDialog) {
    return
  }
  if (typeof currentDialog.close === 'function' && currentDialog.open) {
    currentDialog.close()
  } else {
    currentDialog.removeAttribute('open')
  }
  restorePageScroll()
  const target = returnFocusTarget
  resetForm()
  nextTick().then(() => {
    if (props.open) {
      return
    }
    target?.focus?.({ preventScroll: true })
    returnFocusTarget = null
    closing = false
  })
}

function requestClose() {
  if (!props.open || closing) {
    return
  }
  closing = true
  emit('close')
}

function handleDialogClick(event) {
  if (event.target === dialog.value) {
    requestClose()
  }
}

function handleNativeClose() {
  if (props.open) {
    requestClose()
  }
}

function focusableElements() {
  return Array.from(
    panel.value?.querySelectorAll(
      'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  ).filter((element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true')
}

function handleDialogKeydown(event) {
  if (event.defaultPrevented) {
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    requestClose()
    return
  }
  if (event.key !== 'Tab') {
    return
  }
  const focusable = focusableElements()
  if (!focusable.length) {
    event.preventDefault()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (event.shiftKey) {
    if (active === first || !focusable.includes(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last) {
    event.preventDefault()
    first.focus()
  }
}

function updateField(field, value) {
  values.value = { ...values.value, [field]: value }
  if (errors.value[field]) {
    const nextErrors = { ...errors.value }
    delete nextErrors[field]
    errors.value = nextErrors
  }
}

function focusFirstInvalid(kind, nextErrors) {
  const field = firstInvalidInquiryField(kind, nextErrors)
  const target =
    field === 'title'
      ? titleInput.value
      : field === 'content'
        ? contentInput.value
        : field === 'extra'
          ? extraInput.value
          : field === 'question'
            ? questionInput.value
            : field === 'contactMethod'
              ? document.getElementById('inquiry-contact-method')
              : field === 'contactValue'
                ? document.getElementById('inquiry-contact-value')
                : null
  target?.focus?.({ preventScroll: false })
  target?.scrollIntoView?.({ block: 'center', inline: 'nearest' })
}

async function submitForm() {
  const validation = validateInquiryForm(props.kind, values.value)
  errors.value = validation.errors
  if (!validation.valid) {
    await nextTick()
    focusFirstInvalid(props.kind, validation.errors)
    return
  }
  values.value = createInquiryValues(props.kind)
  errors.value = {}
  showResult.value = true
  await nextTick()
  resultNotice.value?.focus?.({ preventScroll: true })
}

watch(
  () => props.open,
  async (isOpen, wasOpen) => {
    if (typeof document === 'undefined') {
      return
    }
    if (isOpen) {
      if (wasOpen === false || !dialog.value?.open) {
        openDialog()
      }
      await nextTick()
      title.value?.focus?.({ preventScroll: true })
      return
    }
    closeDialog()
  },
  { immediate: true, flush: 'post' },
)

watch(
  () => props.kind,
  () => {
    if (props.open) {
      resetForm()
    }
  },
)

onBeforeUnmount(() => {
  const currentDialog = dialog.value
  if (currentDialog?.open) {
    if (typeof currentDialog.close === 'function') {
      currentDialog.close()
    } else {
      currentDialog.removeAttribute('open')
    }
  }
  restorePageScroll()
})
</script>
