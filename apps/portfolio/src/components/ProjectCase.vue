<template>
  <article class="case-page" :style="projectThemeStyle" aria-labelledby="case-title">
    <div class="case-theme-mark" aria-hidden="true"></div>
    <RouterLink class="back-link" to="/projects">
      <ArrowLeft :size="18" aria-hidden="true" />
      返回项目目录
    </RouterLink>

    <header class="case-heading">
      <div>
        <p class="eyebrow">PROJECT CASE</p>
        <h1 id="case-title">{{ project.title }}</h1>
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
          <dd>{{ project.businessTypes.join(' / ') }}</dd>
        </div>
      </dl>
    </header>

    <section class="case-section" aria-labelledby="technology-title">
      <div class="section-label">
        <span>01</span>
        <h2 id="technology-title">技术框架</h2>
      </div>
      <ul class="technology-list">
        <li v-for="item in project.frameworks" :key="item">{{ item }}</li>
      </ul>
    </section>

    <section class="case-section" aria-labelledby="entry-title">
      <div class="section-label">
        <span>02</span>
        <h2 id="entry-title">演示入口</h2>
      </div>
      <div class="entry-list">
        <div v-for="side in sides" :key="side.key" class="entry-row">
          <div class="entry-copy">
            <p class="entry-name">{{ side.label }}</p>
            <p>{{ side.description }}</p>
          </div>
          <RouterLink
            v-if="project[side.key].available"
            class="primary-button"
            :to="previewPath(project.slug, side.key)"
          >
            打开{{ side.label }}
            <ArrowUpRight :size="18" aria-hidden="true" />
          </RouterLink>
          <span v-else class="unavailable-entry">
            暂未开放
            <span class="visually-hidden">，该演示入口当前不可用</span>
          </span>
        </div>
      </div>
    </section>

    <aside class="case-notice">
      <strong>演示边界</strong>
      <p>{{ project.mockNotice }}</p>
    </aside>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowLeft, ArrowUpRight } from '@lucide/vue'
import { RouterLink } from 'vue-router'

import { previewPath } from '@/router'

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
})

const projectThemeStyle = computed(() => ({
  '--project-accent': props.project.theme?.accent ?? 'var(--brand)',
  '--project-surface': props.project.theme?.surface ?? 'var(--surface)',
  '--project-ink': props.project.theme?.ink ?? 'var(--ink)',
}))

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

function formatDate(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`))
}
</script>
