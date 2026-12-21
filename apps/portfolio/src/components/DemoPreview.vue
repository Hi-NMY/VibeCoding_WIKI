<template>
  <section
    ref="previewRoot"
    class="preview-page"
    :style="projectThemeStyle"
    aria-labelledby="preview-title"
  >
    <div class="preview-theme-mark" aria-hidden="true"></div>
    <div class="preview-heading">
      <div>
        <a
          class="back-link"
          :href="projectDetailPath(project.slug)"
          data-portfolio-return="preview"
          @click="returnToProject"
        >
          <ArrowLeft :size="18" aria-hidden="true" />
          返回项目案例
        </a>
        <p class="eyebrow">LIVE CASE PREVIEW</p>
        <h1 id="preview-title">{{ project.title }}</h1>
      </div>
      <span class="sandbox-note">独立沙箱预览</span>
    </div>

    <div class="preview-toolbar">
      <div class="side-switcher" aria-label="选择演示端">
        <button
          v-for="side in sides"
          :key="side.key"
          type="button"
          :class="{ 'is-selected': currentSide === side.key }"
          :aria-pressed="currentSide === side.key"
          @click="selectSide(side.key)"
        >
          {{ side.label }}
          <span v-if="!isPreviewPublished(project, side.key)">（暂未开放）</span>
        </button>
      </div>

      <div class="preview-actions">
        <button
          v-if="currentSideConfig.resetSupported"
          class="toolbar-button"
          type="button"
          :disabled="loadState !== 'loaded' || resetState === 'pending'"
          :aria-describedby="`reset-status-${currentSide}`"
          @click="requestReset"
        >
          <RotateCcw :size="17" aria-hidden="true" />
          {{ resetState === 'pending' ? '正在重置' : '重置数据' }}
        </button>
        <p v-else :id="`reset-status-${currentSide}`" class="reset-unavailable" role="note">
          当前演示不支持重置
        </p>
        <button
          class="toolbar-button"
          type="button"
          :disabled="!iframeSrc"
          @click="toggleFullscreen"
        >
          <Minimize2 v-if="isFullscreen" :size="17" aria-hidden="true" />
          <Maximize2 v-else :size="17" aria-hidden="true" />
          {{ isFullscreen ? '退出全屏' : '全屏预览' }}
        </button>
      </div>
    </div>

    <p
      v-if="resetState === 'success' || resetState === 'failure'"
      class="reset-feedback"
      :class="`is-${resetState}`"
      role="status"
    >
      {{ resetAnnouncement }}
    </p>

    <div ref="previewShell" class="preview-shell">
      <div
        v-if="!isPreviewPublished(project, currentSide)"
        class="preview-state unavailable-preview"
      >
        <MonitorX :size="34" aria-hidden="true" />
        <h2>{{ currentSideLabel }}演示暂未开放</h2>
        <p>当前项目尚未发布这一端的演示，不会发起无效的应用请求。</p>
        <a
          class="secondary-button"
          :href="projectDetailPath(project.slug)"
          data-portfolio-return="preview"
          @click="returnToProject"
        >
          查看项目详情
        </a>
      </div>

      <div v-else-if="!iframeSrc" class="preview-state preview-request">
        <Play :size="34" aria-hidden="true" />
        <h2>准备打开{{ currentSideLabel }}</h2>
        <p>演示应用会在你确认后按需加载。</p>
        <button class="primary-button" type="button" @click="startPreview">加载演示</button>
      </div>

      <template v-else>
        <div ref="previewStage" class="preview-stage">
          <div
            class="preview-canvas"
            :style="{ '--preview-scale': previewScale }"
            data-logical-width="2560"
            data-logical-height="1440"
          >
            <iframe
              ref="iframeRef"
              :key="`${currentSide}-${reloadToken}`"
              class="preview-frame"
              :class="{ 'is-ready': loadState === 'loaded' }"
              :src="iframeSrc"
              :title="`${project.title} ${currentSideLabel}演示`"
              width="2560"
              height="1440"
              sandbox="allow-scripts allow-forms allow-downloads allow-same-origin"
              referrerpolicy="no-referrer"
              @load="handleIframeLoad"
              @error="showRuntimeFailure"
            ></iframe>
          </div>

          <figure
            class="preview-project-cover"
            :class="{ 'is-revealed': loadState === 'loaded' }"
            :data-project-slug="project.slug"
            data-project-visual="cover"
          >
            <img :src="getProjectScreenshot(project)" alt="" draggable="false" />
            <figcaption v-if="loadState === 'loading'" role="status" aria-live="polite">
              <LoaderCircle class="spin" :size="26" aria-hidden="true" />
              <span>正在加载演示</span>
            </figcaption>
          </figure>

          <div v-if="loadState === 'failed'" class="preview-overlay failure-preview">
            <CircleAlert :size="30" aria-hidden="true" />
            <h2>演示运行失败</h2>
            <p>{{ failureMessage || '演示未能正常启动，请重试或返回项目详情。' }}</p>
            <div class="failure-actions">
              <button class="primary-button" type="button" @click="retryPreview">
                <RefreshCw :size="17" aria-hidden="true" />
                重新加载
              </button>
              <a
                class="secondary-button"
                :href="projectDetailPath(project.slug)"
                data-portfolio-return="preview"
                @click="returnToProject"
              >
                返回项目详情
              </a>
            </div>
          </div>

          <div class="preview-fullscreen-controls" aria-label="全屏演示控制">
            <button
              v-if="currentSideConfig.resetSupported"
              class="fullscreen-control-button"
              type="button"
              :disabled="loadState !== 'loaded' || resetState === 'pending'"
              @click="requestReset"
            >
              <RotateCcw :size="16" aria-hidden="true" />
              {{ resetState === 'pending' ? '正在重置' : '重置数据' }}
            </button>
            <button class="fullscreen-control-button" type="button" @click="toggleFullscreen">
              <Minimize2 :size="16" aria-hidden="true" />
              退出全屏
            </button>
            <span
              v-if="resetState === 'success' || resetState === 'failure'"
              class="fullscreen-reset-feedback"
              aria-live="polite"
            >
              {{ resetAnnouncement }}
            </span>
          </div>
        </div>
      </template>
    </div>

    <p class="visually-hidden" aria-live="polite">{{ resetAnnouncement }}</p>
  </section>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft,
  CircleAlert,
  LoaderCircle,
  Maximize2,
  Minimize2,
  MonitorX,
  Play,
  RefreshCw,
  RotateCcw,
} from '@lucide/vue'
import { routerKey } from 'vue-router'

import {
  PREVIEW_MESSAGE_TYPES,
  createResetRequest,
  parsePreviewMessage,
} from '@/lib/previewMessages'
import { getProjectScreenshot } from '@/data/projectScreenshots'
import { getPreviewEntry, getPreviewPublication, isPreviewPublished } from '@/data/projects'
import { projectDetailPath } from '@/router'
import { getPortfolioNavigation } from '@/utils/portfolioNavigationCoordinator'

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  initialSide: {
    type: String,
    default: 'front',
  },
  autoStart: {
    type: Boolean,
    default: false,
  },
})
const router = inject(routerKey, null)

const sides = [
  { key: 'front', label: '用户端' },
  { key: 'admin', label: '管理端' },
]
const LOGICAL_CANVAS_WIDTH = 2560
const LOGICAL_CANVAS_HEIGHT = 1440

const currentSide = ref(props.initialSide === 'admin' ? 'admin' : 'front')
const iframeSrc = ref('')
const iframeRef = ref(null)
const previewRoot = ref(null)
const previewStage = ref(null)
const previewScale = ref(1)
const loadState = ref('idle')
const resetState = ref('idle')
const resetAnnouncement = ref('')
const activeResetRequestId = ref('')
const activePreviewRequestId = ref('')
const failureMessage = ref('')
const reloadToken = ref(0)
const isFullscreen = ref(false)
let resetTimeout
let readyTimeout
let resizeObserver

const currentSideConfig = computed(
  () =>
    getPreviewPublication(props.project, currentSide.value) ?? {
      available: false,
      entryPath: null,
      resetSupported: false,
    },
)
const projectThemeStyle = computed(() => ({
  '--project-accent': props.project.theme?.accent ?? 'var(--brand)',
  '--project-surface': props.project.theme?.surface ?? 'var(--surface)',
  '--project-ink': props.project.theme?.ink ?? 'var(--ink)',
}))
const currentSideLabel = computed(
  () => sides.find((side) => side.key === currentSide.value)?.label ?? '用户端',
)

function createPreviewRequestId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `preview-${Date.now()}-${Math.random().toString(16).slice(2)}`
  )
}

function previewUrl(requestId) {
  const entry = getPreviewEntry(props.project, currentSide.value)
  if (!entry) {
    return ''
  }

  const url = new URL(entry, window.location.origin)
  url.searchParams.set('portfolioProject', props.project.slug)
  url.searchParams.set('portfolioSide', currentSide.value)
  url.searchParams.set('previewProtocol', '1')
  url.searchParams.set('previewRequest', requestId)
  return url.pathname + url.search + url.hash
}

function clearReadyTimeout() {
  clearTimeout(readyTimeout)
  readyTimeout = undefined
}

function waitForPreviewReady() {
  clearReadyTimeout()
  readyTimeout = setTimeout(() => {
    if (loadState.value === 'loading') {
      showRuntimeFailure('演示未能报告首帧就绪，请重试或返回项目详情。')
    }
  }, 10_000)
}

function startPreview() {
  if (!isPreviewPublished(props.project, currentSide.value)) {
    iframeSrc.value = ''
    activePreviewRequestId.value = ''
    return
  }
  activePreviewRequestId.value = createPreviewRequestId()
  iframeSrc.value = previewUrl(activePreviewRequestId.value)
  loadState.value = 'loading'
  resetState.value = 'idle'
  failureMessage.value = ''
  waitForPreviewReady()
}

function stopPreview() {
  clearReadyTimeout()
  iframeSrc.value = ''
  activePreviewRequestId.value = ''
  loadState.value = 'idle'
  resetState.value = 'idle'
  resetAnnouncement.value = ''
  activeResetRequestId.value = ''
  failureMessage.value = ''
  clearTimeout(resetTimeout)
}

async function returnToProject(event) {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (typeof event.button === 'number' && event.button !== 0) ||
    event.currentTarget?.target === '_blank' ||
    event.currentTarget?.hasAttribute?.('download')
  ) {
    return
  }
  event.preventDefault()

  const navigation = getPortfolioNavigation()
  const targetRoute = { name: 'project', slug: props.project.slug }
  if (!navigation) {
    await router?.push(projectDetailPath(props.project.slug))
    return
  }
  const verified = navigation.prepareVerifiedReturn(targetRoute)
  if (verified.allowed) {
    const returned = await navigation.traverseVerifiedReturn(targetRoute)
    if (returned) {
      return
    }
  }

  const replacement = navigation.prepareNavigation(targetRoute, {
    replace: true,
    direction: 'forward',
  })
  await router?.replace({
    path: projectDetailPath(props.project.slug),
    state: replacement ? navigation.navigationState(replacement) : {},
  })
}

function selectSide(side) {
  if (side === currentSide.value) {
    return
  }

  const shouldReload = Boolean(iframeSrc.value)
  stopPreview()
  currentSide.value = side
  if (shouldReload && isPreviewPublished(props.project, side)) {
    startPreview()
  }
}

function handleIframeLoad() {
  // A transport load can precede the demonstration's initial usable frame.
}

function showRuntimeFailure(message = '') {
  failureMessage.value = message
  loadState.value = 'failed'
  resetState.value = 'failure'
}

function retryPreview() {
  reloadToken.value += 1
  startPreview()
}

function syncCanvasScale() {
  const stage = previewStage.value
  if (!stage) {
    previewScale.value = 1
    return
  }
  const { width, height } = stage.getBoundingClientRect()
  if (!width || !height) {
    return
  }
  previewScale.value = Math.min(width / LOGICAL_CANVAS_WIDTH, height / LOGICAL_CANVAS_HEIGHT)
}

function observePreviewStage(stage) {
  resizeObserver?.disconnect()
  resizeObserver = undefined
  if (!stage) {
    previewScale.value = 1
    return
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncCanvasScale)
    resizeObserver.observe(stage)
  }
  syncCanvasScale()
}

function requestReset() {
  const iframeWindow = iframeRef.value?.contentWindow
  if (!iframeWindow) {
    showRuntimeFailure('演示尚未加载完成，无法重置数据。')
    return
  }

  const requestId =
    globalThis.crypto?.randomUUID?.() ??
    `reset-${Date.now()}-${Math.random().toString(16).slice(2)}`

  try {
    activeResetRequestId.value = requestId
    iframeWindow.postMessage(
      createResetRequest({
        projectSlug: props.project.slug,
        side: currentSide.value,
        requestId,
      }),
      '*',
    )
    resetState.value = 'pending'
    resetAnnouncement.value = '已发送重置请求。'
    clearTimeout(resetTimeout)
    resetTimeout = setTimeout(() => {
      if (resetState.value === 'pending') {
        resetState.value = 'failure'
        resetAnnouncement.value = '重置请求超时，请重试。'
        activeResetRequestId.value = ''
      }
    }, 5000)
  } catch {
    resetState.value = 'failure'
    resetAnnouncement.value = '重置请求发送失败，请重试。'
  }
}

function handlePreviewMessage(event) {
  if (!iframeRef.value?.contentWindow || event.source !== iframeRef.value.contentWindow) {
    return
  }

  const message = parsePreviewMessage(event.data)
  if (
    !message ||
    message.projectSlug !== props.project.slug ||
    message.side !== currentSide.value
  ) {
    return
  }

  if (message.type === PREVIEW_MESSAGE_TYPES.RUNTIME_ERROR) {
    if (!message.requestId || message.requestId === activePreviewRequestId.value) {
      showRuntimeFailure(message.message)
    }
    return
  }

  if (message.type === PREVIEW_MESSAGE_TYPES.READY) {
    if (message.requestId !== activePreviewRequestId.value || loadState.value !== 'loading') {
      return
    }
    clearReadyTimeout()
    loadState.value = 'loaded'
    return
  }

  if (message.type !== PREVIEW_MESSAGE_TYPES.RESET_ACK) {
    return
  }

  if (message.requestId !== activeResetRequestId.value) {
    return
  }

  clearTimeout(resetTimeout)
  resetState.value = message.ok ? 'success' : 'failure'
  resetAnnouncement.value = message.ok
    ? '演示数据已重置。'
    : message.message || '演示数据重置失败，请重试。'
  activeResetRequestId.value = ''
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await previewStage.value?.requestFullscreen()
    }
  } catch {
    resetAnnouncement.value = '无法切换全屏模式。'
  }
}

function syncFullscreenState() {
  isFullscreen.value = document.fullscreenElement === previewStage.value
  globalThis.requestAnimationFrame?.(syncCanvasScale)
}

function handleKeydown(event) {
  if (
    event.key === 'Escape' &&
    previewStage.value &&
    document.fullscreenElement === previewStage.value
  ) {
    document.exitFullscreen().catch(() => {})
  }
}

watch(previewStage, observePreviewStage, { flush: 'post' })

onMounted(() => {
  window.addEventListener('message', handlePreviewMessage)
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', syncCanvasScale)
  document.addEventListener('fullscreenchange', syncFullscreenState)
})

onBeforeUnmount(() => {
  stopPreview()
  window.removeEventListener('message', handlePreviewMessage)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', syncCanvasScale)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  resizeObserver?.disconnect()
  if (previewStage.value && document.fullscreenElement === previewStage.value) {
    document.exitFullscreen().catch(() => {})
  }
})

if (props.autoStart && isPreviewPublished(props.project, currentSide.value)) {
  startPreview()
}
</script>
