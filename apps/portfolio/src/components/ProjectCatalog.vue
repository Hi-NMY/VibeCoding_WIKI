<template>
  <section class="catalog-page" aria-labelledby="catalog-title">
    <div class="page-heading">
      <div>
        <p class="eyebrow">PORTFOLIO INDEX</p>
        <h1 id="catalog-title">项目作品</h1>
        <p class="page-lead">
          浏览已完成的项目案例，查看业务范围、技术框架和可用的用户端或管理端演示。
        </p>
      </div>
      <p class="result-count" aria-live="polite">{{ filteredProjects.length }} 个项目</p>
    </div>

    <div class="mock-notice">
      <strong>在线演示说明</strong>
      <span>{{ PORTFOLIO_MOCK_NOTICE }}</span>
    </div>

    <div class="catalog-filter-bar">
      <button
        class="filter-toggle"
        type="button"
        aria-controls="project-filters"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        <SlidersHorizontal :size="17" aria-hidden="true" />
        筛选
        <span v-if="activeFilterCount">{{ activeFilterCount }}</span>
      </button>
      <p aria-live="polite">
        {{ hasFilters ? `当前显示 ${filteredProjects.length} 个项目` : '全部确认项目' }}
      </p>
    </div>

    <form id="project-filters" v-show="filtersOpen" class="filter-panel" @submit.prevent>
      <label class="search-field">
        <span>搜索项目</span>
        <span class="input-shell">
          <Search :size="18" aria-hidden="true" />
          <input v-model="search" type="search" placeholder="输入项目标题" autocomplete="off" />
        </span>
      </label>

      <label>
        <span>业务类型</span>
        <select v-model="businessType">
          <option value="">全部业务</option>
          <option v-for="type in businessTypes" :key="type" :value="type">{{ type }}</option>
        </select>
      </label>

      <label>
        <span>技术框架</span>
        <select v-model="framework">
          <option value="">全部框架</option>
          <option v-for="item in frameworks" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>

      <label>
        <span>预览端</span>
        <select v-model="previewSide">
          <option value="">全部端</option>
          <option value="front">用户端</option>
          <option value="admin">管理端</option>
          <option value="both">双端</option>
        </select>
      </label>

      <button class="clear-button" type="button" :disabled="!hasFilters" @click="clearFilters">
        <RotateCcw :size="17" aria-hidden="true" />
        清除筛选
      </button>
    </form>

    <div v-if="filteredProjects.length" class="catalog-grid">
      <article
        v-for="(project, index) in filteredProjects"
        :key="project.slug"
        class="project-card"
        :data-project-slug="project.slug"
        :style="projectThemeStyle(project)"
      >
        <span class="project-accent" aria-hidden="true"></span>
        <div class="project-card-main">
          <div class="card-heading">
            <p class="card-index">
              CASE {{ String(index + 1).padStart(2, '0') }} / {{ project.updatedAt.slice(0, 4) }}
            </p>
            <h2>
              <RouterLink :to="projectDetailPath(project.slug)">{{ project.title }}</RouterLink>
            </h2>
          </div>

          <p class="card-summary">{{ project.summary }}</p>

          <ul class="tag-list" aria-label="业务类型">
            <li v-for="type in project.businessTypes" :key="type">{{ type }}</li>
          </ul>

          <div class="technology-row">
            <span>技术栈</span>
            <p>{{ project.frameworks.join(' · ') }}</p>
          </div>
        </div>

        <div class="project-card-footer">
          <div class="availability-group">
            <SideAvailability label="用户端" :side="project.front" />
            <SideAvailability label="管理端" :side="project.admin" />
          </div>
          <div class="card-meta">
            <time :datetime="project.updatedAt">更新于 {{ formatDate(project.updatedAt) }}</time>
            <RouterLink class="text-link" :to="projectDetailPath(project.slug)">
              查看案例
              <ArrowRight :size="17" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty-state">
      <Search :size="28" aria-hidden="true" />
      <h2>没有匹配的项目</h2>
      <p>调整搜索或筛选条件后重试。</p>
      <button class="secondary-button" type="button" @click="clearFilters">查看全部项目</button>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, RotateCcw, Search, SlidersHorizontal } from '@lucide/vue'
import { RouterLink } from 'vue-router'

import SideAvailability from '@/components/SideAvailability.vue'
import { PORTFOLIO_MOCK_NOTICE, portfolioProjects } from '@/data/projects'
import { projectDetailPath } from '@/router'

const props = defineProps({
  projects: {
    type: Array,
    default: () => portfolioProjects,
  },
})

const search = ref('')
const businessType = ref('')
const framework = ref('')
const previewSide = ref('')
const filtersOpen = ref(true)
let narrowViewportQuery

const businessTypes = computed(() =>
  [...new Set(props.projects.flatMap((project) => project.businessTypes))].sort(),
)
const frameworks = computed(() =>
  [...new Set(props.projects.flatMap((project) => project.frameworks))].sort(),
)
const hasFilters = computed(
  () => Boolean(search.value || businessType.value || framework.value || previewSide.value),
)
const activeFilterCount = computed(
  () =>
    [search.value, businessType.value, framework.value, previewSide.value].filter(Boolean)
      .length,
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

function clearFilters() {
  search.value = ''
  businessType.value = ''
  framework.value = ''
  previewSide.value = ''
}

function projectThemeStyle(project) {
  return {
    '--project-accent': project.theme?.accent ?? 'var(--brand)',
    '--project-surface': project.theme?.surface ?? 'var(--surface)',
    '--project-ink': project.theme?.ink ?? 'var(--ink)',
  }
}

function handleViewportChange(event) {
  filtersOpen.value = !event.matches
}

onMounted(() => {
  narrowViewportQuery = window.matchMedia?.('(max-width: 620px)')
  if (narrowViewportQuery) {
    filtersOpen.value = !narrowViewportQuery.matches
    narrowViewportQuery.addEventListener?.('change', handleViewportChange)
  }
})

onBeforeUnmount(() => {
  narrowViewportQuery?.removeEventListener?.('change', handleViewportChange)
})

function formatDate(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(`${value}T00:00:00Z`))
}
</script>
