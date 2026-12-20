<template>
  <dialog
    ref="dialog"
    class="author-dialog"
    aria-labelledby="author-panel-title"
    @cancel.prevent="handleCancel"
    @click="handleDialogClick"
    @close="handleNativeClose"
    @keydown="handleKeydown"
  >
    <button
      class="author-scrim"
      type="button"
      tabindex="-1"
      aria-hidden="true"
      @click="emitClose"
    ></button>
    <section ref="panel" class="author-panel">
      <header class="author-panel-header">
        <div>
          <p class="author-panel-kicker">作者资料</p>
          <h2 id="author-panel-title">关于项目作者</h2>
        </div>
        <button
          ref="closeButton"
          class="author-panel-close"
          type="button"
          aria-label="关闭作者资料"
          @click="emitClose"
        >
          <X :size="19" aria-hidden="true" />
        </button>
      </header>

      <div class="author-profile">
        <img
          class="author-avatar"
          :src="author.avatar"
          :alt="getAuthorAvatarAlt(author)"
          width="72"
          height="72"
        />
        <div class="author-identity">
          <p class="author-account">{{ author.account }}</p>
          <h3>{{ getAuthorDisplayName(author) }}</h3>
          <p class="author-role">{{ author.role }}</p>
        </div>
      </div>

      <dl class="author-contact-list" aria-label="公开联系方式">
        <div
          v-for="contact in contactRows"
          :key="contact.type"
          class="author-contact-row"
          :data-contact-type="contact.type"
        >
          <dt>
            <MessageCircle v-if="contact.type === 'wechat'" :size="17" aria-hidden="true" />
            <BookOpen v-else :size="17" aria-hidden="true" />
            <span>{{ contact.label }}</span>
          </dt>
          <dd>{{ contact.value }}</dd>
        </div>
      </dl>

      <section class="author-section" aria-labelledby="author-facts-title">
        <div class="author-section-heading">
          <h3 id="author-facts-title">待补充资料</h3>
          <span>可替换占位</span>
        </div>
        <p class="author-section-note">以下内容尚未由公开账号确认，标签不是个人事实。</p>
        <dl class="author-fact-list">
          <div v-for="row in fieldRows" :key="row.key" class="author-fact-row">
            <dt>{{ row.label }}</dt>
            <dd :class="{ 'is-pending': row.pending }">
              <span v-if="row.pending" :aria-label="`${row.label}待补充，尚未提供`"> 待补充 </span>
              <template v-else>{{ row.value }}</template>
            </dd>
          </div>
        </dl>
      </section>
    </section>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { BookOpen, MessageCircle, X } from '@lucide/vue'

import {
  getAuthorAvatarAlt,
  getAuthorContactRows,
  getAuthorDisplayName,
  getAuthorFieldRows,
} from '@/data/author'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  author: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['close'])

const dialog = ref(null)
const panel = ref(null)
const closeButton = ref(null)
const fieldRows = computed(() => getAuthorFieldRows(props.author))
const contactRows = computed(() => getAuthorContactRows(props.author))

let returnFocusTarget = null
let previousBodyOverflow = ''
let previousBodyPaddingRight = ''
let pageScrollLocked = false

function emitClose() {
  emit('close')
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

function focusableElements() {
  return Array.from(
    panel.value?.querySelectorAll(
      'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  ).filter((element) => !element.hidden)
}

function handleKeydown(event) {
  if (!props.open) {
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emitClose()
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
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function handleCancel() {
  emitClose()
}

function handleDialogClick(event) {
  if (event.target === dialog.value) {
    emitClose()
  }
}

function handleNativeClose() {
  if (props.open) {
    emitClose()
  }
}

function syncDialogBounds() {
  const currentDialog = dialog.value
  if (!currentDialog || typeof window === 'undefined') {
    return
  }

  const narrow =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 900px)').matches
      : window.innerWidth <= 900
  const rail = document.querySelector('.control-rail')
  const railRect = rail?.getBoundingClientRect?.()
  const top = narrow ? Math.max(0, Math.ceil(railRect?.bottom ?? 0)) : 0
  const left = narrow ? 0 : Math.max(0, Math.ceil(railRect?.right ?? 0))

  currentDialog.style.setProperty('--author-dialog-top', `${top}px`)
  currentDialog.style.setProperty('--author-dialog-left', `${left}px`)
}

function handleViewportResize() {
  if (props.open) {
    syncDialogBounds()
  }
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

  syncDialogBounds()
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
  nextTick().then(() => {
    if (props.open) {
      return
    }
    target?.focus?.({ preventScroll: true })
    returnFocusTarget = null
  })
}

watch(
  () => props.open,
  async (isOpen) => {
    if (typeof document === 'undefined') {
      return
    }

    if (isOpen) {
      openDialog()
      await nextTick()
      closeButton.value?.focus()
      return
    }

    closeDialog()
  },
  { immediate: true, flush: 'post' },
)

if (typeof window !== 'undefined') {
  window.addEventListener('resize', handleViewportResize)
}

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', handleViewportResize)
  }
  if (dialog.value?.open) {
    if (typeof dialog.value.close === 'function') {
      dialog.value.close()
    } else {
      dialog.value.removeAttribute('open')
    }
  }
  restorePageScroll()
})
</script>
