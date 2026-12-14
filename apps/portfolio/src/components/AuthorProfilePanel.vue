<template>
  <div
    class="author-layer"
    :class="{ 'is-open': open }"
    :aria-hidden="open ? 'false' : 'true'"
    @keydown="handleKeydown"
  >
    <button
      class="author-scrim"
      type="button"
      tabindex="-1"
      aria-label="关闭作者资料"
      @click="$emit('close')"
    ></button>

    <section
      id="author-profile-dialog"
      ref="panel"
      class="author-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="author-panel-title"
      :inert="open ? null : ''"
    >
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
          @click="$emit('close')"
        >
          <X :size="19" aria-hidden="true" />
        </button>
      </header>

      <div class="author-profile">
        <img
          class="author-avatar"
          :src="author.avatar"
          :alt="`${author.account} 的 GitHub 头像`"
          width="72"
          height="72"
        />
        <div class="author-identity">
          <p class="author-account">{{ author.account }}</p>
          <h3>{{ getAuthorDisplayName(author) }}</h3>
          <p class="author-role">{{ author.role }}</p>
        </div>
      </div>

      <a
        class="author-github-link"
        :href="author.githubUrl"
        target="_blank"
        rel="noreferrer"
      >
        <span>GitHub 公开账号</span>
        <strong>{{ author.account }}</strong>
        <ExternalLink :size="17" aria-hidden="true" />
      </a>

      <section class="author-section" aria-labelledby="author-focus-title">
        <h3 id="author-focus-title">关注方向</h3>
        <p class="author-section-note">根据公开项目范围归纳</p>
        <ul class="author-focus-list">
          <li v-for="focus in author.focusAreas" :key="focus">{{ focus }}</li>
        </ul>
      </section>

      <section class="author-section" aria-labelledby="author-facts-title">
        <div class="author-section-heading">
          <h3 id="author-facts-title">待补充资料</h3>
          <span>可替换占位</span>
        </div>
        <p class="author-section-note">
          以下内容尚未由公开账号确认，标签不是个人事实。
        </p>
        <dl class="author-fact-list">
          <div v-for="row in fieldRows" :key="row.key" class="author-fact-row">
            <dt>{{ row.label }}</dt>
            <dd :class="{ 'is-pending': row.pending }">
              <span v-if="row.pending" :aria-label="`${row.label}待补充，尚未提供`">
                待补充
              </span>
              <template v-else>{{ row.value }}</template>
            </dd>
          </div>
        </dl>
      </section>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ExternalLink, X } from '@lucide/vue'

import { getAuthorDisplayName, getAuthorFieldRows } from '@/data/author'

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

const panel = ref(null)
const closeButton = ref(null)
const fieldRows = computed(() => getAuthorFieldRows(props.author))
let previouslyFocused = null
let previousBodyOverflow = ''

function restorePageState() {
  if (typeof document === 'undefined') {
    return
  }

  document.body.style.overflow = previousBodyOverflow
}

function focusableElements() {
  return Array.from(
    panel.value?.querySelectorAll(
      'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    ) ?? [],
  )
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

function emitClose() {
  emit('close')
}

watch(
  () => props.open,
  async (isOpen) => {
    if (typeof document === 'undefined') {
      return
    }

    if (isOpen) {
      previouslyFocused = document.activeElement
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      closeButton.value?.focus()
      return
    }

    restorePageState()
    await nextTick()
    previouslyFocused?.focus?.()
  },
)

onBeforeUnmount(restorePageState)
</script>
