<template>
  <div
    class="catalog-shell"
    :class="{ 'is-first-entry': firstEntry, 'is-profile-open': profileOpen }"
  >
    <aside class="control-rail" aria-label="项目筛选与作者信息">
      <div class="rail-topline">
        <a class="rail-brand" href="/projects" @click.prevent="goToCatalog">
          <span class="rail-brand-mark" aria-hidden="true">VCW</span>
          <span>VibeCoding WIKI</span>
        </a>
        <button
          class="mobile-filter-toggle"
          type="button"
          aria-controls="rail-search-panel"
          :aria-expanded="railExpanded"
          @click="railExpanded = !railExpanded"
        >
          <SlidersHorizontal :size="17" aria-hidden="true" />
          筛选
        </button>
      </div>

      <button
        class="author-entry"
        type="button"
        aria-haspopup="dialog"
        :aria-expanded="profileOpen"
        aria-controls="author-profile-dialog"
        @click="profileOpen = true"
      >
        <img :src="portfolioAuthor.avatar" alt="" width="42" height="42" />
        <span class="author-entry-copy">
          <strong>{{ portfolioAuthor.account }}</strong>
          <small>{{ portfolioAuthor.role }}</small>
        </span>
        <ChevronRight :size="18" aria-hidden="true" />
      </button>

      <div id="rail-search-panel" class="rail-content" :class="{ 'is-open': railExpanded }">
        <header class="rail-heading">
          <p>作品目录</p>
          <h1>找到适合你的项目界面</h1>
          <span>先看真实页面，再判断业务与实现范围。</span>
        </header>

        <form class="rail-filters" @submit.prevent>
          <label class="rail-field">
            <span>搜索项目</span>
            <span class="rail-input-shell">
              <Search :size="17" aria-hidden="true" />
              <input
                :value="search"
                type="search"
                placeholder="输入项目标题"
                autocomplete="off"
                @input="setSearch($event.target.value)"
              />
            </span>
          </label>

          <label class="rail-field">
            <span>业务类型</span>
            <select :value="businessType" @change="setBusinessType($event.target.value)">
              <option value="">全部业务</option>
              <option v-for="type in businessTypes" :key="type" :value="type">
                {{ type }}
              </option>
            </select>
          </label>

          <label class="rail-field">
            <span>技术框架</span>
            <select :value="framework" @change="setFramework($event.target.value)">
              <option value="">全部框架</option>
              <option v-for="item in frameworks" :key="item" :value="item">
                {{ item }}
              </option>
            </select>
          </label>

          <fieldset class="side-filter-field">
            <legend>预览端</legend>
            <div
              class="side-filter"
              :style="{ '--side-index': sideIndex }"
              role="group"
              aria-label="按预览端筛选"
            >
              <span class="side-filter-indicator" aria-hidden="true"></span>
              <button
                v-for="option in sideOptions"
                :key="option.value || 'all'"
                class="side-option"
                type="button"
                :aria-pressed="previewSide === option.value"
                @click="setPreviewSide(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </fieldset>

          <button
            class="rail-clear-button"
            type="button"
            :disabled="!hasFilters"
            @click="clearFilters"
          >
            <RotateCcw :size="15" aria-hidden="true" />
            清除筛选
          </button>
        </form>

        <div class="rail-note">
          <strong>展示说明</strong>
          <p>线上演示仅使用前端 mock 数据，不连接真实后端或支付服务。</p>
        </div>
      </div>
    </aside>

    <main class="waterfall-main">
      <header class="waterfall-header">
        <div>
          <h2>项目界面</h2>
          <p>真实 C 端首页作为展示样本，项目范围和演示入口放在打开后的详情中。</p>
        </div>
        <p class="result-summary" aria-live="polite">{{ resultSummary }}</p>
      </header>

      <div ref="waterfall" class="waterfall-stage">
        <TransitionGroup
          name="project-flow"
          move-class="project-layout-reset"
          tag="div"
          class="project-waterfall"
          data-motion="project-flow"
          @after-leave="scheduleProjectReflow"
          @after-enter="scheduleProjectReflow"
        >
          <article
            v-for="(project, index) in filteredProjects"
            :key="project.slug"
            class="project-sample"
            :data-project-slug="project.slug"
            :style="{ '--flow-order': index }"
            @transitionend="handleProjectTransitionEnd"
          >
            <figure class="sample-screen" data-preview-ratio="16:10">
              <img
                :src="getProjectScreenshot(project)"
                :alt="project.screenshotAlt"
                :data-project-slug="project.slug"
                data-project-visual="catalog"
                :fetchpriority="index < 3 ? 'high' : 'auto'"
                decoding="sync"
              />
            </figure>

            <div class="sample-copy">
              <h2>{{ project.title }}</h2>
              <p class="sample-summary">{{ project.cardSummary }}</p>
              <div class="sample-meta">
                <span>{{ project.frameworkSummary }}</span>
                <time :datetime="project.updatedAt"
                  >更新于 {{ formatDate(project.updatedAt) }}</time
                >
              </div>
              <a
                class="project-open"
                :href="projectDetailPath(project.slug)"
                @click="openProject($event, project)"
              >
                查看项目
                <ArrowRight :size="17" aria-hidden="true" />
              </a>
            </div>
          </article>
        </TransitionGroup>
      </div>

      <Transition name="catalog-empty">
        <div v-if="!filteredProjects.length" class="catalog-empty">
          <h2>没有匹配的项目</h2>
          <p>调整搜索或筛选条件后再试。</p>
          <button class="secondary-button" type="button" @click="clearFilters">查看全部项目</button>
        </div>
      </Transition>
    </main>

    <AuthorProfilePanel
      :open="profileOpen"
      :author="portfolioAuthor"
      @close="profileOpen = false"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import { ArrowRight, ChevronRight, RotateCcw, Search, SlidersHorizontal } from '@lucide/vue'
import { useRouter } from 'vue-router'

import AuthorProfilePanel from '@/components/AuthorProfilePanel.vue'
import { portfolioAuthor } from '@/data/author'
import { readCatalogMemory, rememberCatalogState } from '@/data/catalogMemory'
import { getProjectScreenshot } from '@/data/projectScreenshots'
import { portfolioProjects } from '@/data/projects'
import { projectDetailPath } from '@/router'
import { restoreCatalogFocus, restoreCatalogPosition } from '@/utils/catalogMotion'

const props = defineProps({
  projects: {
    type: Array,
    default: () => portfolioProjects,
  },
})

const emit = defineEmits(['filters-change', 'project-open'])
const router = useRouter()
const memory = readCatalogMemory()

const search = ref(memory.search)
const businessType = ref(memory.businessType)
const framework = ref(memory.framework)
const previewSide = ref(memory.previewSide)
const firstEntry = ref(!memory.hasEnteredCatalog)
const profileOpen = ref(false)
const railExpanded = ref(true)
const waterfall = ref(null)

let narrowViewportQuery
let catalogActive = true
let pendingProjectRects = new Map()
let reflowFrame = 0

const sideOptions = [
  { value: '', label: '全部' },
  { value: 'front', label: '用户端' },
  { value: 'admin', label: '管理端' },
  { value: 'both', label: '双端' },
]

const businessTypes = computed(() =>
  [...new Set(props.projects.flatMap((project) => project.businessTypes))].sort(),
)
const frameworks = computed(() =>
  [...new Set(props.projects.flatMap((project) => project.frameworks))].sort(),
)
const hasFilters = computed(() =>
  Boolean(search.value || businessType.value || framework.value || previewSide.value),
)
const sideIndex = computed(() =>
  Math.max(
    0,
    sideOptions.findIndex((option) => option.value === previewSide.value),
  ),
)
const filteredProjects = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase('zh-CN')

  return props.projects.filter((project) => {
    const matchesSearch = !needle || project.title.toLocaleLowerCase('zh-CN').includes(needle)
    const matchesBusiness =
      !businessType.value || project.businessTypes.includes(businessType.value)
    const matchesFramework = !framework.value || project.frameworks.includes(framework.value)
    const matchesSide =
      !previewSide.value ||
      (previewSide.value === 'both'
        ? project.front.available && project.admin.available
        : project[previewSide.value]?.available)

    return matchesSearch && matchesBusiness && matchesFramework && matchesSide
  })
})
const resultSummary = computed(() =>
  hasFilters.value
    ? `显示 ${filteredProjects.value.length} 个项目`
    : `共 ${props.projects.length} 个项目`,
)

function syncFilters() {
  rememberCatalogState({
    search: search.value,
    businessType: businessType.value,
    framework: framework.value,
    previewSide: previewSide.value,
  })
  emit('filters-change', {
    search: search.value,
    businessType: businessType.value,
    framework: framework.value,
    previewSide: previewSide.value,
  })
}

function setSearch(value) {
  captureProjectRects()
  search.value = value
  syncFilters()
}

function setBusinessType(value) {
  captureProjectRects()
  businessType.value = value
  syncFilters()
}

function setFramework(value) {
  captureProjectRects()
  framework.value = value
  syncFilters()
}

function setPreviewSide(value) {
  captureProjectRects()
  previewSide.value = value
  syncFilters()
}

function clearFilters() {
  captureProjectRects()
  search.value = ''
  businessType.value = ''
  framework.value = ''
  previewSide.value = ''
  syncFilters()
}

async function openProject(event, project) {
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (typeof event.button === 'number' && event.button !== 0)
  ) {
    return
  }

  event.preventDefault()
  const scrollY = typeof window === 'undefined' ? 0 : window.scrollY
  rememberCatalogState({
    search: search.value,
    businessType: businessType.value,
    framework: framework.value,
    previewSide: previewSide.value,
    scrollY,
    sourceSlug: project.slug,
    sourceViewport: { width: window.innerWidth, height: window.innerHeight },
    hasEnteredCatalog: true,
  })

  emit('project-open', project.slug)
  await router.push({
    path: projectDetailPath(project.slug),
    state: {
      portfolioSourceSlug: project.slug,
      portfolioReturnToCatalog: true,
    },
  })
}

function goToCatalog() {
  if (router.currentRoute.value.name !== 'projects') {
    router.push({ name: 'projects' })
  }
}

function handleViewportChange(event) {
  railExpanded.value = !event.matches
}

onMounted(() => {
  rememberCatalogState({ hasEnteredCatalog: true })
  narrowViewportQuery = window.matchMedia?.('(max-width: 900px)')
  if (narrowViewportQuery) {
    railExpanded.value = !narrowViewportQuery.matches
    narrowViewportQuery.addEventListener?.('change', handleViewportChange)
  }

  nextTick()
    .then(
      () =>
        new Promise((resolve) => {
          globalThis.requestAnimationFrame?.(resolve) ?? setTimeout(resolve, 16)
        }),
    )
    .then(() => {
      releaseFirstEntryMotion()
      const snapshot = readCatalogMemory()
      if (!snapshot.sourceSlug) {
        return
      }
      restoreCatalogPosition(snapshot.sourceSlug, snapshot.scrollY)
      restoreCatalogFocus(snapshot.sourceSlug)
    })
})

onUpdated(scheduleProjectReflow)

onBeforeUnmount(() => {
  catalogActive = false
  cancelAnimationFrame(reflowFrame)
  narrowViewportQuery?.removeEventListener?.('change', handleViewportChange)
})

function releaseFirstEntryMotion() {
  if (!firstEntry.value) {
    return
  }

  const animatedElements = document.querySelectorAll(
    '.is-first-entry .control-rail, .is-first-entry .project-sample',
  )
  const animations = Array.from(animatedElements).flatMap(
    (element) => element.getAnimations?.() ?? [],
  )

  if (!animations.length) {
    firstEntry.value = false
    return
  }

  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (catalogActive) {
      firstEntry.value = false
    }
  })
}

function captureProjectRects() {
  const root = waterfall.value
  if (!root) {
    return
  }

  cancelAnimationFrame(reflowFrame)
  pendingProjectRects = new Map(
    Array.from(root.querySelectorAll('.project-sample')).map((card) => [
      card.dataset.projectSlug,
      card.getBoundingClientRect(),
    ]),
  )
}

function scheduleProjectReflow() {
  cancelAnimationFrame(reflowFrame)
  reflowFrame = requestAnimationFrame(() => {
    const root = waterfall.value
    if (!root || !pendingProjectRects.size) {
      pendingProjectRects.clear()
      return
    }

    if (root.querySelector('.project-flow-leave-active, .project-flow-enter-active')) {
      return
    }

    animateProjectReflow(root)
  })
}

function animateProjectReflow(root) {
  const cards = Array.from(
    root.querySelectorAll(
      '.project-sample:not(.project-flow-leave-active):not(.project-flow-enter-active)',
    ),
  )

  for (const card of cards) {
    card.classList.remove('project-flow-reflow')
    card.style.removeProperty('transform')
    card.style.removeProperty('transition')
    card.style.removeProperty('opacity')
  }

  const finalRects = new Map(
    cards.map((card) => [card.dataset.projectSlug, card.getBoundingClientRect()]),
  )
  const movingCards = []
  const lateralCards = []
  for (const card of cards) {
    const previous = pendingProjectRects.get(card.dataset.projectSlug)
    const next = finalRects.get(card.dataset.projectSlug)
    if (!previous || !next) {
      continue
    }

    const offsetX = previous.left - next.left
    const offsetY = previous.top - next.top
    if (Math.abs(offsetX) > 0.5) {
      lateralCards.push(card)
      card.style.transition = 'none'
      card.style.opacity = '0'
      card.style.transform = 'translate3d(0, 4px, 0)'
      continue
    }

    if (Math.abs(offsetY) <= 0.5) {
      continue
    }

    movingCards.push(card)
    card.style.transition = 'none'
    card.style.transform = `translate3d(0, ${offsetY}px, 0)`
  }

  pendingProjectRects = new Map()
  if (!movingCards.length && !lateralCards.length) {
    return
  }

  void root.offsetWidth
  for (const card of movingCards) {
    card.classList.add('project-flow-reflow')
    card.style.removeProperty('transition')
    card.style.transform = ''
  }
  for (const card of lateralCards) {
    card.classList.add('project-flow-reflow', 'project-flow-reflow--lateral')
    card.style.removeProperty('transition')
    card.style.removeProperty('opacity')
    card.style.transform = ''
  }
}

function handleProjectTransitionEnd(event) {
  if (
    event.target !== event.currentTarget ||
    event.propertyName !== 'transform' ||
    !event.currentTarget.classList.contains('project-flow-reflow')
  ) {
    return
  }

  event.currentTarget.classList.remove('project-flow-reflow')
  event.currentTarget.classList.remove('project-flow-reflow--lateral')
}

function formatDate(value) {
  return value.replaceAll('-', '.')
}
</script>
