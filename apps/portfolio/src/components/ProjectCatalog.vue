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

          <fieldset class="existence-filter-field">
            <legend>
              {{ catalogRailCopy.presenceLabel }}
              <span>{{ catalogRailCopy.presenceAllHint }}</span>
            </legend>
            <div class="existence-filter" role="group" :aria-label="catalogRailCopy.presenceLabel">
              <button
                v-for="option in presenceOptions"
                :key="option.id"
                class="existence-option"
                type="button"
                :aria-pressed="presence.includes(option.id)"
                :data-presence-option="option.id"
                @click="togglePresence(option.id)"
              >
                <Check
                  v-if="presence.includes(option.id)"
                  class="existence-check"
                  :size="14"
                  aria-hidden="true"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </fieldset>

          <label class="rail-field">
            <span>{{ catalogRailCopy.businessCategoryLabel }}</span>
            <span class="rail-select-shell">
              <select
                id="catalog-business-category"
                :value="businessCategoryId"
                @change="setBusinessCategoryId($event.target.value)"
              >
                <option value="">{{ catalogRailCopy.allBusinessCategoryLabel }}</option>
                <option
                  v-for="option in businessCategoryOptions"
                  :key="option.id"
                  :value="option.id"
                >
                  {{ option.label }}
                </option>
              </select>
              <ChevronDown class="rail-select-arrow" :size="16" aria-hidden="true" />
            </span>
          </label>

          <label class="rail-field">
            <span>{{ catalogRailCopy.businessSubcategoryLabel }}</span>
            <span class="rail-select-shell">
              <select
                id="catalog-business-subcategory"
                :value="businessSubcategoryId"
                @change="setBusinessSubcategoryId($event.target.value)"
              >
                <option value="">{{ catalogRailCopy.allBusinessSubcategoryLabel }}</option>
                <option
                  v-for="option in businessSubcategoryOptions"
                  :key="option.id"
                  :value="option.id"
                >
                  {{ option.label }}
                </option>
              </select>
              <ChevronDown class="rail-select-arrow" :size="16" aria-hidden="true" />
            </span>
          </label>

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
      <div class="waterfall-stage">
        <div class="project-waterfall" data-catalog-results="immediate">
          <article
            v-for="(project, index) in filteredProjects"
            :key="project.slug"
            class="project-sample"
            :class="{ 'is-entry-card': shouldAnimateEntryCard(project.slug) }"
            :data-project-slug="project.slug"
            :style="{ '--flow-order': index }"
            @animationend="finishEntryCardAnimation"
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
                <ul
                  v-if="getProjectSupportedSides(project).length"
                  class="supported-sides"
                  :aria-label="`${project.title} 支持端`"
                >
                  <li
                    v-for="side in getProjectSupportedSides(project)"
                    :key="side.id"
                    class="supported-side-tag"
                  >
                    {{ side.label }}
                  </li>
                </ul>
                <div class="sample-meta">
                  <span>{{ getProjectFrameworkSummary(project) }}</span>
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
        </div>
      </div>

      <div v-if="!filteredProjects.length" class="catalog-empty">
        <h2>没有匹配的项目</h2>
        <p>调整搜索或筛选条件后再试。</p>
        <button class="secondary-button" type="button" @click="clearFilters">查看全部项目</button>
      </div>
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowRight,
  Check,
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
  clearCatalogFilterState,
  createCatalogFilterState,
  filterCatalogProjects,
  getCatalogBusinessCategoryOptions,
  getCatalogBusinessSubcategoryOptions,
  getCatalogPresenceOptions,
  getCatalogResultSummary,
  hasCatalogFilters,
} from '@/data/catalogOptions'
import { rememberCatalogState } from '@/data/catalogMemory'
import {
  cloneCatalogSnapshot,
  createCatalogSnapshot,
  readPortfolioEntry,
} from '@/data/portfolioNavigation'
import { getProjectScreenshot } from '@/data/projectScreenshots'
import {
  getProjectFrameworkSummary,
  getProjectSupportedSides,
  portfolioProjects,
} from '@/data/projects'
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
const presence = ref([...memory.presence])
const businessCategoryId = ref(memory.businessCategoryId)
const businessSubcategoryId = ref(memory.businessSubcategoryId)
const profileOpen = ref(false)
const inquiryKind = ref(null)
const railExpanded = ref(true)

let narrowViewportQuery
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

const presenceOptions = getCatalogPresenceOptions()
const businessCategoryOptions = computed(() => getCatalogBusinessCategoryOptions(props.projects))
const businessSubcategoryOptions = computed(() =>
  getCatalogBusinessSubcategoryOptions(props.projects),
)
const filterState = computed(() =>
  createCatalogFilterState({
    search: search.value,
    presence: presence.value,
    businessCategoryId: businessCategoryId.value,
    businessSubcategoryId: businessSubcategoryId.value,
  }),
)
const hasFilters = computed(() => hasCatalogFilters(filterState.value))
const filteredProjects = computed(() => filterCatalogProjects(props.projects, filterState.value))
const resultSummary = computed(() =>
  getCatalogResultSummary(props.projects.length, filteredProjects.value.length, filterState.value),
)

function syncFilters() {
  entryCardSlugs.value = new Set()
  const catalogSnapshot = rememberCatalogState({
    search: search.value,
    presence: [...presence.value],
    businessCategoryId: businessCategoryId.value,
    businessSubcategoryId: businessSubcategoryId.value,
  })
  syncCurrentEntry({
    scrollY: window.scrollY,
    catalog: catalogSnapshot,
  })
  emit('filters-change', {
    search: search.value,
    presence: [...presence.value],
    businessCategoryId: businessCategoryId.value,
    businessSubcategoryId: businessSubcategoryId.value,
  })
}

function setSearch(value) {
  search.value = value
  syncFilters()
}

function togglePresence(id) {
  const next = new Set(presence.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  presence.value = [...next]
  syncFilters()
}

function setBusinessCategoryId(value) {
  businessCategoryId.value = value
  syncFilters()
}

function setBusinessSubcategoryId(value) {
  businessSubcategoryId.value = value
  syncFilters()
}

function clearFilters() {
  const empty = clearCatalogFilterState()
  search.value = empty.search
  presence.value = empty.presence
  businessCategoryId.value = empty.businessCategoryId
  businessSubcategoryId.value = empty.businessSubcategoryId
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
    presence: [...presence.value],
    businessCategoryId: businessCategoryId.value,
    businessSubcategoryId: businessSubcategoryId.value,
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

onBeforeUnmount(() => {
  cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', handleCatalogScroll)
  narrowViewportQuery?.removeEventListener?.('change', handleViewportChange)
})

function formatDate(value) {
  return value.replaceAll('-', '.')
}
</script>
