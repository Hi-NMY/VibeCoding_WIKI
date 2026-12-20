<template>
  <div
    class="catalog-shell"
    :class="{ 'is-first-entry': firstEntry, 'is-profile-open': profileOpen }"
  >
    <aside class="control-rail" aria-label="项目筛选与作者信息">
      <div class="rail-topline">
        <a class="rail-brand" href="/projects" @click.prevent="goToCatalog">
          <span class="rail-brand-mark" aria-hidden="true">{{ catalogRailCopy.brandMark }}</span>
          <span>{{ catalogRailCopy.brandName }}</span>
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
        <form class="rail-filters" @submit.prevent>
          <div class="rail-field rail-search-field">
            <div class="rail-search-heading">
              <label for="catalog-project-search">{{ catalogRailCopy.searchLabel }}</label>
              <span class="result-summary" role="status" aria-live="polite" aria-atomic="true">{{
                resultSummary
              }}</span>
            </div>
            <span class="rail-input-shell">
              <Search :size="17" aria-hidden="true" />
              <input
                id="catalog-project-search"
                :value="search"
                type="search"
                :placeholder="catalogRailCopy.searchPlaceholder"
                autocomplete="off"
                @input="setSearch($event.target.value)"
              />
            </span>
          </div>

          <label class="rail-field">
            <span>{{ catalogRailCopy.businessLabel }}</span>
            <span class="rail-select-shell">
              <select :value="businessType" @change="setBusinessType($event.target.value)">
                <option value="">{{ catalogRailCopy.allBusinessLabel }}</option>
                <option v-for="type in businessTypes" :key="type" :value="type">
                  {{ type }}
                </option>
              </select>
              <ChevronDown class="rail-select-arrow" :size="16" aria-hidden="true" />
            </span>
          </label>

          <label class="rail-field">
            <span>{{ catalogRailCopy.frameworkLabel }}</span>
            <span class="rail-select-shell">
              <select :value="framework" @change="setFramework($event.target.value)">
                <option value="">{{ catalogRailCopy.allFrameworkLabel }}</option>
                <option v-for="item in frameworks" :key="item" :value="item">
                  {{ item }}
                </option>
              </select>
              <ChevronDown class="rail-select-arrow" :size="16" aria-hidden="true" />
            </span>
          </label>

          <fieldset class="side-filter-field">
            <legend>{{ catalogRailCopy.previewSideLabel }}</legend>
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
            {{ catalogRailCopy.clearLabel }}
          </button>
        </form>

        <div class="rail-note">
          <strong>{{ catalogRailCopy.noteTitle }}</strong>
          <p>{{ catalogRailCopy.note }}</p>
        </div>
      </div>

      <CatalogActionDock @inquiry="inquiryKind = $event" />
    </aside>

    <main class="waterfall-main">
      <div ref="waterfall" class="waterfall-stage">
        <TransitionGroup
          name="project-flow"
          move-class="project-layout-reset"
          tag="div"
          class="project-waterfall"
          data-motion="project-flow"
          @after-leave="scheduleProjectReflow"
          @after-enter="scheduleProjectReflow"
          @before-leave="finishEntryCardAnimation"
        >
          <article
            v-for="(project, index) in filteredProjects"
            :key="project.slug"
            class="project-sample"
            :class="{ 'is-entry-card': shouldAnimateEntryCard(project.slug) }"
            :data-project-slug="project.slug"
            :style="{ '--flow-order': index }"
            @animationend="finishEntryCardAnimation"
            @transitionend="handleProjectTransitionEnd"
          >
            <a
              class="project-card-link"
              :href="projectDetailPath(project.slug)"
              :aria-labelledby="`catalog-project-title-${project.slug}`"
              @pointerenter="prepareProjectCard(project.slug, $event)"
              @focus="prepareProjectCard(project.slug, $event)"
              @click="openProject($event, project)"
            >
              <figure class="sample-screen" data-preview-ratio="16:10">
                <img
                  :src="getProjectScreenshot(project)"
                  :alt="project.screenshotAlt"
                  :data-project-slug="project.slug"
                  data-project-visual="catalog"
                  :fetchpriority="index < 3 ? 'high' : 'auto'"
                  decoding="sync"
                  @load="prepareProjectImage(project.slug, $event.currentTarget)"
                />
              </figure>

              <div class="sample-copy">
                <h2 :id="`catalog-project-title-${project.slug}`">{{ project.title }}</h2>
                <p class="sample-summary">{{ project.cardSummary }}</p>
                <div class="sample-meta">
                  <span>{{ project.frameworkSummary }}</span>
                  <time :datetime="project.updatedAt"
                    >更新于 {{ formatDate(project.updatedAt) }}</time
                  >
                </div>
                <span class="project-open">
                  查看项目
                  <ArrowRight :size="17" aria-hidden="true" />
                </span>
              </div>
            </a>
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
    <PortfolioInquiryDialog
      :open="Boolean(inquiryKind)"
      :kind="inquiryKind || 'demand'"
      @close="inquiryKind = null"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from '@lucide/vue'
import { useRouter } from 'vue-router'

import AuthorProfilePanel from '@/components/AuthorProfilePanel.vue'
import CatalogActionDock from '@/components/CatalogActionDock.vue'
import PortfolioInquiryDialog from '@/components/PortfolioInquiryDialog.vue'
import { portfolioAuthor } from '@/data/author'
import {
  catalogRailCopy,
  catalogSideOptions,
  getCatalogBusinessTypes,
  getCatalogFrameworks,
  getCatalogResultSummary,
} from '@/data/catalogOptions'
import { rememberCatalogState } from '@/data/catalogMemory'
import {
  cloneCatalogSnapshot,
  createCatalogSnapshot,
  readPortfolioEntry,
} from '@/data/portfolioNavigation'
import { getProjectScreenshot } from '@/data/projectScreenshots'
import { portfolioProjects } from '@/data/projects'
import { projectDetailPath } from '@/router'
import { claimCatalogFirstPresentation } from '@/utils/catalogMotion'
import { getPortfolioNavigation } from '@/utils/portfolioNavigationCoordinator'
import { navigateWithProjectMask, prepareProjectImage } from '@/utils/projectVisualMotion'
import { deferInitialReveal, reportInitialLoadStage } from '@/utils/initialLoad'

const props = defineProps({
  projects: {
    type: Array,
    default: () => portfolioProjects,
  },
})

const emit = defineEmits(['filters-change', 'project-open'])
const router = useRouter()
const navigation = getPortfolioNavigation()
const historyEntry = readPortfolioEntry(globalThis.history?.state)
const freshestEntry = historyEntry ? navigation?.ledger.get(historyEntry.entryId) : null
const activeEntry =
  freshestEntry ??
  historyEntry ??
  (navigation?.ledger.current()?.route?.name === 'projects' ? navigation.ledger.current() : null)
const memory = activeEntry?.catalog
  ? cloneCatalogSnapshot(activeEntry.catalog)
  : createCatalogSnapshot()
const restoredHistorySnapshot = Boolean(
  historyEntry?.catalog &&
    (!navigation || historyEntry.documentId !== navigation.ledger.documentId),
)
if (restoredHistorySnapshot) {
  reportInitialLoadStage('catalog')
}
const firstEntryClaimed = claimCatalogFirstPresentation()
const firstEntry = ref(firstEntryClaimed)
const entryCardSlugs = ref(
  new Set(firstEntryClaimed ? props.projects.map((project) => project.slug) : []),
)
const firstEntryDeferred =
  firstEntryClaimed &&
  deferInitialReveal(async (mode) => {
    if (mode === 'loader-reduced') {
      return
    }
    firstEntry.value = true
    entryCardSlugs.value = new Set(props.projects.map((project) => project.slug))
    await nextTick()
  })
if (firstEntryDeferred) {
  firstEntry.value = false
  entryCardSlugs.value = new Set()
}

const search = ref(memory.search)
const businessType = ref(memory.businessType)
const framework = ref(memory.framework)
const previewSide = ref(memory.previewSide)
const profileOpen = ref(false)
const inquiryKind = ref(null)
const railExpanded = ref(true)
const waterfall = ref(null)

let narrowViewportQuery
let pendingProjectRects = new Map()
let reflowFrame = 0
let scrollFrame = 0

function shouldAnimateEntryCard(slug) {
  return entryCardSlugs.value.has(slug)
}

function prepareProjectCard(slug, event) {
  prepareProjectImage(slug, event.currentTarget.querySelector('.sample-screen img'))
}

function finishEntryCardAnimation(source) {
  const card = source?.currentTarget?.dataset?.projectSlug ? source.currentTarget : source
  const slug = card?.dataset?.projectSlug
  if (!slug || !entryCardSlugs.value.has(slug)) {
    return
  }
  const remaining = new Set(entryCardSlugs.value)
  remaining.delete(slug)
  entryCardSlugs.value = remaining
}

const sideOptions = catalogSideOptions

const businessTypes = computed(() => getCatalogBusinessTypes(props.projects))
const frameworks = computed(() => getCatalogFrameworks(props.projects))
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
  getCatalogResultSummary(props.projects.length, hasFilters.value, filteredProjects.value.length),
)

function syncFilters() {
  const catalogSnapshot = rememberCatalogState({
    search: search.value,
    businessType: businessType.value,
    framework: framework.value,
    previewSide: previewSide.value,
  })
  syncCurrentEntry({
    scrollY: window.scrollY,
    catalog: catalogSnapshot,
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
  const link = event.currentTarget
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.defaultPrevented ||
    (typeof event.button === 'number' && event.button !== 0) ||
    link?.target === '_blank' ||
    link?.hasAttribute('download')
  ) {
    return
  }

  event.preventDefault()
  const scrollY = typeof window === 'undefined' ? 0 : window.scrollY
  const catalogSnapshot = rememberCatalogState({
    search: search.value,
    businessType: businessType.value,
    framework: framework.value,
    previewSide: previewSide.value,
    scrollY,
    sourceSlug: project.slug,
    sourceViewport: { width: window.innerWidth, height: window.innerHeight },
    hasEnteredCatalog: true,
  })
  syncCurrentEntry({
    scrollY,
    focus: { type: 'catalog-project', slug: project.slug },
    catalog: catalogSnapshot,
  })

  emit('project-open', project.slug)
  const navigationIntent = navigation?.prepareNavigation(
    { name: 'project', slug: project.slug },
    { direction: 'forward' },
  )
  await navigateWithProjectMask({
    slug: project.slug,
    direction: 'forward',
    sourceElement: link.querySelector('.sample-screen img'),
    navigate: () =>
      router.push({
        path: projectDetailPath(project.slug),
        state: navigationIntent ? navigation.navigationState(navigationIntent) : {},
      }),
  })
}

function syncCurrentEntry(patch) {
  const currentNavigation = getPortfolioNavigation()
  if (currentNavigation?.ledger?.current?.()?.route?.name === 'projects') {
    currentNavigation.ledger.updateCurrent(patch)
  }
}

function handleCatalogScroll() {
  cancelAnimationFrame(scrollFrame)
  scrollFrame = requestAnimationFrame(() => {
    if (typeof window === 'undefined') {
      return
    }
    rememberCatalogState({ scrollY: window.scrollY })
    syncCurrentEntry({ scrollY: window.scrollY })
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
  document
    .querySelectorAll('.project-sample[data-project-slug] [data-project-visual="catalog"]')
    .forEach((image) => {
      prepareProjectImage(image.closest('.project-sample')?.dataset.projectSlug, image)
    })
  narrowViewportQuery = window.matchMedia?.('(max-width: 900px)')
  if (narrowViewportQuery) {
    railExpanded.value = !narrowViewportQuery.matches
    narrowViewportQuery.addEventListener?.('change', handleViewportChange)
  }
  window.addEventListener('scroll', handleCatalogScroll, { passive: true })
})

onUpdated(scheduleProjectReflow)

onBeforeUnmount(() => {
  cancelAnimationFrame(reflowFrame)
  cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', handleCatalogScroll)
  narrowViewportQuery?.removeEventListener?.('change', handleViewportChange)
})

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
