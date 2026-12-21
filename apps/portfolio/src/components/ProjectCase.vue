<template>
  <article class="case-page" aria-labelledby="case-title">
    <a class="back-link" href="/projects" data-portfolio-return="detail" @click="returnToCatalog">
      <ArrowLeft :size="18" aria-hidden="true" />
      返回项目目录
    </a>

    <div class="case-lead">
      <figure class="case-screenshot">
        <img
          :src="getProjectScreenshot(project)"
          :alt="project.screenshotAlt"
          :data-project-slug="project.slug"
          data-project-visual="detail"
        />
      </figure>

      <header class="case-heading">
        <div>
          <h1 id="case-title" tabindex="-1">{{ project.title }}</h1>
          <p class="page-lead">{{ project.summary }}</p>
        </div>
        <dl class="case-facts">
          <div>
            <dt>最近更新</dt>
            <dd>
              <time :datetime="project.updatedAt">{{ formatDate(project.updatedAt) }}</time>
            </dd>
          </div>
          <div>
            <dt>业务类型</dt>
            <dd>{{ getProjectBusinessLabels(project).join(' / ') }}</dd>
          </div>
          <div>
            <dt>支持端</dt>
            <dd>
              <ul
                v-if="getProjectSupportedSides(project).length"
                class="supported-sides supported-sides--detail"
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
            </dd>
          </div>
        </dl>
      </header>
    </div>

    <section class="case-section" aria-labelledby="technology-title">
      <div class="section-label">
        <h2 id="technology-title">技术框架</h2>
      </div>
      <ul class="technology-list">
        <li v-for="item in project.frameworks" :key="item">{{ item }}</li>
      </ul>
    </section>

    <section class="case-section" aria-labelledby="features-title">
      <div class="section-label">
        <h2 id="features-title">特色功能</h2>
      </div>
      <ul class="feature-list">
        <li v-for="item in project.features" :key="item">
          <Check :size="16" aria-hidden="true" />
          <span>{{ item }}</span>
        </li>
      </ul>
    </section>

    <section class="case-section" aria-labelledby="entry-title">
      <div class="section-label">
        <h2 id="entry-title">演示入口</h2>
      </div>
      <div class="entry-list">
        <div v-for="side in sides" :key="side.key" class="entry-row">
          <div class="entry-copy">
            <p class="entry-name">{{ side.label }}</p>
            <p>{{ side.description }}</p>
          </div>
          <a
            v-if="isPreviewAvailable(project, side.key)"
            class="primary-button"
            :href="previewPath(project.slug, side.key)"
            :data-preview-side="side.key"
            @click="openPreview($event, side.key)"
          >
            打开{{ side.label }}
            <ArrowUpRight :size="18" aria-hidden="true" />
          </a>
          <span v-else class="unavailable-entry">
            暂未开放
            <span class="visually-hidden">，该演示入口当前不可用</span>
          </span>
        </div>
      </div>
    </section>
  </article>
</template>

<script setup>
import { nextTick, onMounted } from 'vue'
import { ArrowLeft, ArrowUpRight, Check } from '@lucide/vue'
import { useRouter } from 'vue-router'

import { getProjectScreenshot } from '@/data/projectScreenshots'
import {
  getProjectBusinessLabels,
  getProjectSupportedSides,
  isPreviewPublished as isPreviewAvailable,
} from '@/data/projects'
import { previewPath } from '@/router'
import { getInitialLoadController, scheduleInitialFocus } from '@/utils/initialLoad'
import { getPortfolioNavigation } from '@/utils/portfolioNavigationCoordinator'
import { navigateWithProjectMask } from '@/utils/projectVisualMotion'

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
})

const router = useRouter()

const sides = [
  {
    key: 'front',
    label: '用户端',
    description: '面向最终用户的商品浏览、咨询与业务流程。',
  },
  {
    key: 'admin',
    label: '管理端',
    description: '面向运营人员的数据、内容与业务流程管理。',
  },
]

async function returnToCatalog(event) {
  if (isModifiedActivation(event)) {
    return
  }

  event.preventDefault()
  const navigation = getPortfolioNavigation()
  if (!navigation) {
    await router.push({ name: 'projects' })
    return
  }

  const verified = navigation.prepareVerifiedReturn({ name: 'projects' })
  if (!verified.allowed) {
    const replacement = navigation.prepareNavigation(
      { name: 'projects' },
      { replace: true, direction: 'forward' },
    )
    await router.replace({
      name: 'projects',
      state: replacement ? navigation.navigationState(replacement) : {},
    })
    return
  }

  await navigateWithProjectMask({
    slug: props.project.slug,
    direction: 'back',
    navigate: () => navigation.traverseVerifiedReturn({ name: 'projects' }),
  })
}

async function openPreview(event, side) {
  if (isModifiedActivation(event)) {
    return
  }
  event.preventDefault()
  const path = previewPath(props.project.slug, side)
  const navigation = getPortfolioNavigation()
  const intent = navigation?.prepareNavigation(
    { name: 'preview', slug: props.project.slug, side },
    {
      direction: 'forward',
      focus: { type: 'detail-preview', side },
    },
  )
  await router.push({
    path,
    state: intent ? navigation.navigationState(intent) : {},
  })
}

function isModifiedActivation(event) {
  return Boolean(
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (typeof event.button === 'number' && event.button !== 0) ||
    event.currentTarget?.target === '_blank' ||
    event.currentTarget?.hasAttribute?.('download'),
  )
}

function formatDate(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`))
}

onMounted(() => {
  if (!getInitialLoadController()?.isActive?.()) {
    return
  }
  nextTick(() => {
    scheduleInitialFocus(() => {
      document.querySelector('#case-title')?.focus?.({ preventScroll: true })
    })
  })
})
</script>
