<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowUpRight,
  BookOpen,
  Search,
  SlidersHorizontal,
  X,
} from '@lucide/vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { listConsumerCareArticles } from '@/api/content/care-articles'
import {
  listConsumerCategories,
  listConsumerMaterials,
} from '@/api/catalog/attributes'
import { useReveal } from '@/composables/useReveal'
import { normalizeCareArticle } from '@/lib/catalog-presenter'

const pageRoot = ref(null)
useReveal(pageRoot)

const query = ref('')
const drawerOpen = ref(false)
const draftMaterialId = ref('')
const draftCategoryId = ref('')
const activeMaterialId = ref('')
const activeCategoryId = ref('')
const materials = ref([])
const categories = ref([])
const articles = ref([])
const loading = ref(true)
const loadError = ref('')
let requestSequence = 0

const activeFilterCount = computed(
  () => Number(Boolean(activeMaterialId.value)) + Number(Boolean(activeCategoryId.value)),
)
const activeMaterialLabel = computed(
  () => materials.value.find((item) => item.id === activeMaterialId.value)?.name || '',
)
const activeCategoryLabel = computed(
  () => categories.value.find((item) => item.id === activeCategoryId.value)?.name || '',
)

function flattenLeafCategories(items) {
  return (items || []).flatMap((root) =>
    (root.children || []).map((child) => ({
      id: String(child.categoryId),
      name: child.categoryName,
    })),
  )
}

function openDrawer() {
  draftMaterialId.value = activeMaterialId.value
  draftCategoryId.value = activeCategoryId.value
  drawerOpen.value = true
}

function toggleDraft(type, value) {
  if (type === 'material') {
    draftMaterialId.value = draftMaterialId.value === value ? '' : value
  } else {
    draftCategoryId.value = draftCategoryId.value === value ? '' : value
  }
}

function applyFilters() {
  activeMaterialId.value = draftMaterialId.value
  activeCategoryId.value = draftCategoryId.value
  drawerOpen.value = false
  loadArticles()
}

function clearFilters() {
  query.value = ''
  draftMaterialId.value = ''
  draftCategoryId.value = ''
  activeMaterialId.value = ''
  activeCategoryId.value = ''
  drawerOpen.value = false
  loadArticles()
}

function removeMaterialFilter() {
  activeMaterialId.value = ''
  loadArticles()
}

function removeCategoryFilter() {
  activeCategoryId.value = ''
  loadArticles()
}

function runSearch() {
  loadArticles()
}

async function loadArticles() {
  const requestId = ++requestSequence
  loading.value = true
  loadError.value = ''
  try {
    const result = await listConsumerCareArticles({
      pageNum: 1,
      pageSize: 50,
      keyword: query.value.trim() || undefined,
      materialId: activeMaterialId.value || undefined,
      categoryId: activeCategoryId.value || undefined,
    })
    if (requestId !== requestSequence) return
    articles.value = (result?.content || []).map(normalizeCareArticle)
  } catch (error) {
    if (requestId !== requestSequence) return
    articles.value = []
    loadError.value = error?.message || '养护文章加载失败'
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

async function loadFilterOptions() {
  const [materialResult, categoryResult] = await Promise.allSettled([
    listConsumerMaterials(),
    listConsumerCategories(),
  ])
  materials.value = materialResult.status === 'fulfilled'
    ? (materialResult.value || []).map((item) => ({
        id: String(item.itemId),
        name: item.name,
      }))
    : []
  categories.value = categoryResult.status === 'fulfilled'
    ? flattenLeafCategories(categoryResult.value)
    : []
}

onMounted(() => {
  Promise.all([loadFilterOptions(), loadArticles()])
})
</script>

<template>
  <div ref="pageRoot" class="storefront-page care-list-page">
    <SiteHeader />

    <main class="inner-main">
      <section class="inner-hero storefront-shell">
        <div class="inner-hero-grid">
          <div class="inner-hero-copy reveal">
            <p class="storefront-eyebrow">CARE JOURNAL / 养护知识</p>
            <h1 class="storefront-title">让好家具，<br />陪生活更久一点</h1>
            <p class="storefront-copy">
              从木材、织物到空间光线，理解材料在日常使用中的变化。
              养护不是把家变成展厅，而是让每一件家具更自然地参与生活。
            </p>
          </div>
          <aside class="inner-hero-aside reveal">
            <span>阅读说明</span>
            <p>全部文章公开可读。可按材质、分类和关键词组合查询，结果会即时刷新。</p>
          </aside>
        </div>
      </section>

      <section class="care-content storefront-shell">
        <div class="care-toolbar reveal">
          <form class="care-search" @submit.prevent="runSearch">
            <Search :size="18" :stroke-width="1.5" />
            <input
              v-model="query"
              type="search"
              placeholder="搜索木材、织物或空间光线"
              aria-label="搜索养护文章"
              @search="runSearch"
            />
            <button type="submit">搜索</button>
          </form>
          <button class="care-filter-button" type="button" @click="openDrawer">
            <SlidersHorizontal :size="17" :stroke-width="1.5" />
            筛选
            <small v-if="activeFilterCount">{{ activeFilterCount }}</small>
          </button>
        </div>

        <div v-if="activeFilterCount || query" class="active-filters">
          <span>当前条件</span>
          <button
            v-if="activeMaterialId"
            :key="`material-${activeMaterialId}`"
            type="button"
            @click="removeMaterialFilter"
          >
            {{ activeMaterialLabel }}
            <X :size="13" :stroke-width="1.5" />
          </button>
          <button
            v-if="activeCategoryId"
            :key="`category-${activeCategoryId}`"
            type="button"
            @click="removeCategoryFilter"
          >
            {{ activeCategoryLabel }}
            <X :size="13" :stroke-width="1.5" />
          </button>
          <button class="clear-all" type="button" @click="clearFilters">清空</button>
        </div>

        <div v-if="loading" class="care-state" aria-live="polite">
          <p class="storefront-eyebrow">LOADING</p>
          <h2>正在读取养护文章</h2>
          <p>正在按当前条件查询已发布内容。</p>
        </div>

        <div v-else-if="loadError" class="care-state" role="alert">
          <p class="storefront-eyebrow">UNAVAILABLE</p>
          <h2>养护文章暂时无法访问</h2>
          <p>{{ loadError }}</p>
          <button class="storefront-button" type="button" @click="loadArticles">重新加载</button>
        </div>

        <div v-else-if="articles.length" class="care-grid">
          <article
            v-for="(article, index) in articles"
            :key="article.id"
            class="care-card"
          >
            <RouterLink
              class="care-card-media"
              :to="`/care-guides/${article.id}`"


            >
              <img
                v-image-state
                :src="article.image"
                :srcset="`${article.imageSmall} 960w, ${article.image} 1600w`"
                sizes="(max-width: 900px) 100vw, 50vw"
                :alt="article.alt"
                width="1600"
                height="900"
                loading="lazy"
              />
              <span>0{{ index + 1 }}</span>
            </RouterLink>
            <div class="care-card-copy">
              <div>
                <span>{{ article.category }}</span>
                <span>{{ article.material }}</span>
                <span>{{ article.readingTime }}</span>
              </div>
              <h2>{{ article.title }}</h2>
              <p>{{ article.summary }}</p>
              <RouterLink
                class="storefront-text-link"
                :to="`/care-guides/${article.id}`"


              >
                阅读全文
                <ArrowUpRight :size="16" :stroke-width="1.5" />
              </RouterLink>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <BookOpen :size="36" :stroke-width="1.3" />
          <h2>没有找到符合条件的文章</h2>
          <p>可以尝试减少筛选条件，或换一个更宽泛的关键词。</p>
          <button class="storefront-button" type="button" @click="clearFilters">
            清空筛选
          </button>
        </div>
      </section>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="drawerOpen" class="drawer-backdrop" @click.self="drawerOpen = false"></div>
      </Transition>
      <Transition name="drawer">
        <aside v-if="drawerOpen" class="side-drawer" aria-label="养护知识筛选">
          <header class="drawer-header">
            <div>
              <p class="storefront-eyebrow">FILTER ARTICLES</p>
              <h2>筛选文章</h2>
            </div>
            <button class="icon-button" type="button" aria-label="关闭筛选" @click="drawerOpen = false">
              <X :size="19" :stroke-width="1.5" />
            </button>
          </header>

          <div class="drawer-body">
            <section class="filter-group">
              <h3>材质</h3>
              <div class="filter-options">
                <button
                  v-for="material in materials"
                  :key="material.id"
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': draftMaterialId === material.id }"
                  @click="toggleDraft('material', material.id)"
                >
                  {{ material.name }}
                </button>
              </div>
            </section>

            <section class="filter-group">
              <h3>内容分类</h3>
              <div class="filter-options">
                <button
                  v-for="category in categories"
                  :key="category.id"
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': draftCategoryId === category.id }"
                  @click="toggleDraft('category', category.id)"
                >
                  {{ category.name }}
                </button>
              </div>
            </section>
          </div>

          <footer class="drawer-footer">
            <div class="drawer-actions">
              <button class="text-button" type="button" @click="clearFilters">清空筛选</button>
              <button class="storefront-button" type="button" @click="applyFilters">
                应用筛选
              </button>
            </div>
          </footer>
        </aside>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.care-list-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 26%, var(--store-porcelain) 82%, var(--store-sand) 100%);
}

.care-content {
  padding-bottom: 120px;
}

.care-toolbar {
  display: flex;
  gap: 12px;
  padding-block: 18px;
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
}

.care-search {
  display: flex;
  flex: 1;
  gap: 10px;
  align-items: center;
  min-height: 48px;
  padding: 0 14px;
  background: rgb(251 248 244 / 78%);
  border: 1px solid var(--store-line);
}

.care-search input {
  flex: 1;
  min-width: 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 13px;
  outline: 0;
}

.care-search input::placeholder {
  color: #6f655b;
  opacity: 1;
}

.care-search button {
  min-height: 32px;
  padding: 0 14px;
  color: var(--store-porcelain);
  background: var(--store-ink);
  border: 0;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.care-filter-button {
  display: inline-flex;
  gap: 9px;
  align-items: center;
  justify-content: center;
  min-width: 112px;
  min-height: 48px;
  color: var(--store-ink);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition:
    color 160ms ease,
    background-color 160ms ease,
    border-color 160ms ease,
    transform 100ms ease;
}

.care-filter-button:active {
  transform: scale(0.97);
}

.care-filter-button small {
  display: grid;
  min-width: 18px;
  height: 18px;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  border-radius: 50%;
  font-size: 8px;
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding-block: 16px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.active-filters button {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  min-height: 28px;
  padding: 0 9px;
  color: var(--store-ink);
  background: rgb(122 86 61 / 8%);
  border: 0;
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.active-filters .clear-all {
  color: var(--store-ink-soft);
  background: transparent;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.care-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 64px 24px;
  padding-top: 40px;
}

.care-state {
  display: grid;
  min-height: 320px;
  align-content: center;
  justify-items: start;
  padding-block: 70px;
}

.care-state h2 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 42px;
  font-weight: 500;
}

.care-state > p:not(.storefront-eyebrow) {
  margin: 14px 0 22px;
  color: var(--store-ink-soft);
  font-size: 13px;
}

.care-card-media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #e7dfd6;
}

.care-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
}

.care-card-media:hover img {
  transform: scale(1.03);
}

.care-card-media span {
  position: absolute;
  top: 14px;
  left: 14px;
  padding: 7px 9px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 68%);
  font-size: 9px;
}

.care-card-copy {
  padding-top: 22px;
}

.care-card-copy > div {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.care-card-copy h2 {
  max-width: 650px;
  margin: 14px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  font-weight: 500;
  line-height: 1.3;
}

.care-card-copy > p {
  max-width: 620px;
  margin: 14px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.8;
}

.care-card-copy .storefront-text-link {
  margin-top: 22px;
}

.filter-group + .filter-group {
  margin-top: 34px;
}

.filter-group h3 {
  margin: 0 0 14px;
  font-size: 13px;
  font-weight: 600;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.drawer-actions {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 220ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}

@media (max-width: 900px) {
  .care-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .care-content {
    padding-bottom: 82px;
  }

  .care-toolbar {
    flex-direction: column;
  }

  .care-filter-button {
    width: 100%;
  }

  .care-search input {
    font-size: 16px;
  }

  .care-grid {
    gap: 50px;
    padding-top: 30px;
  }

  .care-card-copy h2 {
    font-size: 29px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .care-filter-button:active {
    transform: none;
  }

  .drawer-enter-active,
  .drawer-leave-active {
    transition: opacity 160ms ease;
  }

  .drawer-enter-from,
  .drawer-leave-to {
    opacity: 0;
    transform: none !important;
  }
}
</style>
