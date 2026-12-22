<template>
  <div class="products-page">
    <SiteHeader />

    <main>
      <section class="products-intro" aria-labelledby="products-title">
        <div class="products-intro-meta">
          <p>WARDROBE EDIT / 2026</p>
          <span>{{ filteredProducts.length }} 件已上架商品</span>
        </div>

        <div class="products-title-row">
          <h1 id="products-title">
            <span>工作日正装</span>
            <em>按场合，做出选择。</em>
          </h1>
          <div class="products-intro-copy">
            <p>
              从每天的通勤，到需要被记住的正式会议与宴请。以场景、版型和面料逐步收窄选择，找到更适合当下的一套。
            </p>
            <div class="intro-signature" aria-hidden="true">
              <span>FORMAL</span>
              <i></i>
              <small>精准剪裁 / 稳定轮廓</small>
            </div>
          </div>
        </div>
      </section>

      <section class="catalog" aria-label="商品目录">
        <div class="catalog-toolbar">
          <label class="search-field">
            <span class="sr-only">搜索商品</span>
            <Search :size="18" :stroke-width="1.7" aria-hidden="true" />
            <input
              v-model.trim="searchQuery"
              type="search"
              placeholder="搜索商品、场景或面料"
              autocomplete="off"
              @input="currentPage = 1"
            />
            <button v-if="searchQuery" type="button" aria-label="清空搜索" @click="clearSearch">
              <X :size="16" :stroke-width="1.7" />
            </button>
          </label>

          <button class="filter-trigger" type="button" @click="openFilterDrawer">
            <SlidersHorizontal :size="17" :stroke-width="1.6" />
            <span>筛选</span>
            <i v-if="activeFilterCount">{{ activeFilterCount }}</i>
          </button>

          <div class="sort-switcher" aria-label="商品排序">
            <button
              v-for="option in sortOptions"
              :key="option.value"
              type="button"
              :class="{ active: sortMode === option.value }"
              :aria-pressed="sortMode === option.value"
              @click="changeSort(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <div v-if="hasActiveCriteria" class="active-filters">
          <span>当前条件</span>
          <button
            v-for="filter in activeFilterLabels"
            :key="filter.key"
            type="button"
            @click="removeFilter(filter.group)"
          >
            {{ filter.label }}
            <X :size="13" :stroke-width="1.8" />
          </button>
          <button class="reset-filter-link" type="button" @click="resetAllFilters">清除全部</button>
        </div>

        <div class="catalog-summary">
          <p>
            <span>{{ visibleProducts.length }}</span>
            件商品
            <template v-if="searchQuery"> · 搜索“{{ searchQuery }}”</template>
          </p>
          <p>{{ currentSortLabel }}</p>
        </div>

        <div v-if="visibleProducts.length" class="catalog-grid">
          <article
            v-for="(product, index) in visibleProducts"
            :key="product.id"
            class="catalog-product"
          >
            <div
              class="product-media"
              :class="{
                'is-loaded': loadedImages.has(product.id),
                'has-error': failedImages.has(product.id),
                'is-sold-out': product.soldOut,
              }"
            >
              <div class="image-placeholder" aria-hidden="true">
                <span></span>
                <small>正在加载</small>
              </div>
              <img
                :src="product.image"
                :alt="product.alt"
                :style="{ objectPosition: product.position }"
                :loading="index > 2 ? 'lazy' : 'eager'"
                @load="markImageLoaded(product.id)"
                @error="markImageFailed(product.id)"
              />
              <span v-if="failedImages.has(product.id)" class="image-error-text">
                图片暂不可用
              </span>
              <span v-if="product.badge" class="product-badge">{{ product.badge }}</span>
              <span v-if="product.soldOut" class="sold-out-badge">已售罄</span>
              <button
                class="view-product"
                type="button"
                :aria-label="`查看${product.name}`"
                @click="previewProduct(product)"
              >
                <ArrowUpRight :size="18" :stroke-width="1.6" />
              </button>
            </div>

            <div class="product-meta">
              <div>
                <p>{{ product.category }}</p>
                <h2>{{ product.name }}</h2>
              </div>
              <span class="product-price">{{ formatPrice(product.price) }}</span>
            </div>

            <div class="product-footer">
              <p>{{ product.note }}</p>
              <div class="color-dots" aria-label="可选颜色">
                <i
                  v-for="color in product.swatches"
                  :key="color"
                  :style="{ backgroundColor: color }"
                  aria-hidden="true"
                ></i>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <span>NO MATCH</span>
          <h2>还没有找到符合条件的正装</h2>
          <p>可以减少筛选条件，或换一个关键词再试。</p>
          <button class="empty-reset" type="button" @click="resetAllFilters">重置搜索与筛选</button>
        </div>

        <nav v-if="filteredProducts.length" class="pagination" aria-label="商品分页">
          <button
            type="button"
            aria-label="上一页"
            :disabled="currentPage === 1"
            @click="currentPage--"
          >
            <ChevronLeft :size="18" :stroke-width="1.6" />
          </button>
          <button
            v-for="page in totalPages"
            :key="page"
            type="button"
            :class="{ active: currentPage === page }"
            :aria-current="currentPage === page ? 'page' : undefined"
            @click="currentPage = page"
          >
            {{ page }}
          </button>
          <button
            type="button"
            aria-label="下一页"
            :disabled="currentPage === totalPages"
            @click="currentPage++"
          >
            <ChevronRight :size="18" :stroke-width="1.6" />
          </button>
          <span>共 {{ filteredProducts.length }} 件</span>
        </nav>
      </section>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="drawer">
        <div
          v-if="filterOpen"
          class="filter-layer"
          role="presentation"
          @keydown.esc="closeFilterDrawer(true)"
        >
          <button
            class="filter-backdrop"
            type="button"
            aria-label="关闭筛选抽屉"
            @click="closeFilterDrawer(true)"
          ></button>

          <aside
            class="filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-title"
          >
            <header class="filter-header">
              <div>
                <p>REFINE / 商品参数</p>
                <h2 id="filter-title">筛选</h2>
              </div>
              <button
                ref="filterCloseButton"
                type="button"
                aria-label="关闭筛选"
                @click="closeFilterDrawer(true)"
              >
                <X :size="21" :stroke-width="1.6" />
              </button>
            </header>

            <div class="filter-scroll">
              <section
                v-for="group in filterGroups"
                :key="group.key"
                class="filter-group"
                :aria-labelledby="`filter-${group.key}`"
              >
                <div class="filter-group-heading">
                  <h3 :id="`filter-${group.key}`">{{ group.label }}</h3>
                  <span>{{ selectedLabel(group) }}</span>
                </div>
                <div class="filter-options">
                  <button
                    v-for="option in group.options"
                    :key="option.value"
                    type="button"
                    :class="{ active: draftFilters[group.key] === option.value }"
                    :aria-pressed="draftFilters[group.key] === option.value"
                    @click="toggleDraftFilter(group.key, option.value)"
                  >
                    <i
                      v-if="option.swatch"
                      class="option-swatch"
                      :style="{ backgroundColor: option.swatch }"
                    ></i>
                    {{ option.label }}
                    <Check
                      v-if="draftFilters[group.key] === option.value"
                      :size="13"
                      :stroke-width="1.9"
                    />
                  </button>
                </div>
              </section>
            </div>

            <footer class="filter-actions">
              <button class="filter-reset" type="button" @click="resetDraftFilters">重置</button>
              <button class="filter-apply" type="button" @click="applyFilters">
                查看 {{ draftResultCount }} 件商品
              </button>
            </footer>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { getProductFilterOptions, getPublicProducts } from '@/api/catalog/products'

const searchQuery = ref('')
const sortMode = ref('recommended')
const filterOpen = ref(false)
const currentPage = ref(1)
const pageSize = 6
const filterCloseButton = ref(null)
const loadedImages = reactive(new Set())
const failedImages = reactive(new Set())
const router = useRouter()
const { showToast } = useToast()

const createEmptyFilters = () => ({
  scene: '',
  color: '',
  size: '',
  fabric: '',
  fit: '',
  price: '',
})

const appliedFilters = reactive(createEmptyFilters())
const draftFilters = reactive(createEmptyFilters())

const sortOptions = [
  { value: 'recommended', label: '综合' },
  { value: 'latest', label: '最新' },
  { value: 'sales', label: '销量' },
  { value: 'priceAsc', label: '价格' },
]

const filterGroups = ref([
  { key: 'scene', label: '穿着场景', options: [] },
  { key: 'color', label: '颜色类别', options: [] },
  { key: 'size', label: '尺码', options: [] },
  { key: 'fabric', label: '面料类别', options: [] },
  { key: 'fit', label: '版型', options: [] },
  {
    key: 'price',
    label: '价格区间',
    options: [
      { value: 'under-1000', label: '¥1,000 以下' },
      { value: '1000-2000', label: '¥1,000–2,000' },
      { value: '2000-3000', label: '¥2,000–3,000' },
      { value: 'over-3000', label: '¥3,000 以上' },
    ],
  },
])

const products = reactive([])
const totalSize = ref(0)

const hasActiveCriteria = computed(
  () => Boolean(searchQuery.value) || Object.values(appliedFilters).some((value) => Boolean(value)),
)

const activeFilterCount = computed(
  () => Object.values(appliedFilters).filter((value) => Boolean(value)).length,
)

const activeFilterLabels = computed(() =>
  filterGroups.value.flatMap((group) => {
    const selectedValue = appliedFilters[group.key]
    if (!selectedValue) {
      return []
    }
    const option = group.options.find((item) => item.value === selectedValue)
    return option
      ? [{ key: `${group.key}-${selectedValue}`, group: group.key, label: option.label }]
      : []
  }),
)

const currentSortLabel = computed(
  () => sortOptions.find((option) => option.value === sortMode.value)?.label ?? '',
)

const filteredProducts = computed(() => products)
const draftResultCount = computed(() => totalSize.value)
const totalPages = computed(() => Math.max(1, Math.ceil(totalSize.value / pageSize)))
const visibleProducts = computed(() => products)
let requestSequence = 0

async function loadProducts() {
  const sequence = ++requestSequence
  try {
    const result = await getPublicProducts(buildProductQuery())
    if (sequence !== requestSequence) {
      return
    }
    const rows = result.content.map((product) => ({
      id: String(product.id),
      name: product.name,
      category: product.categoryName,
      price: Number(product.minPrice),
      note: `${product.fabricName} / ${product.fitName}`,
      scene: appliedFilters.scene,
      color: appliedFilters.color,
      sizes: [],
      fabric: appliedFilters.fabric,
      fit: appliedFilters.fit,
      badge: product.totalStock === 0 ? '售罄' : '',
      soldOut: product.totalStock === 0,
      image: product.mainImage,
      alt: product.name,
      position: '50% 45%',
      swatches: product.colorValues || [],
    }))
    products.splice(0, products.length, ...rows)
    totalSize.value = Number(result.totalSize)
  } catch {
    products.splice(0, products.length)
    totalSize.value = 0
  }
}

function buildProductQuery() {
  const priceRange = priceRangeValues(appliedFilters.price)
  return {
    keyword: searchQuery.value || undefined,
    sceneId: appliedFilters.scene || undefined,
    colorCategoryId: appliedFilters.color || undefined,
    sizeName: appliedFilters.size || undefined,
    fabricCategoryId: appliedFilters.fabric || undefined,
    fitId: appliedFilters.fit || undefined,
    minPrice: priceRange.min,
    maxPrice: priceRange.max,
    sort: sortMode.value,
    pageNum: currentPage.value,
    pageSize,
  }
}

function priceRangeValues(range) {
  if (range === 'under-1000') return { max: 999.99 }
  if (range === '1000-2000') return { min: 1000, max: 1999.99 }
  if (range === '2000-3000') return { min: 2000, max: 2999.99 }
  if (range === 'over-3000') return { min: 3000 }
  return {}
}

function matchesPrice(price, range) {
  if (!range) {
    return true
  }
  if (range === 'under-1000') {
    return price < 1000
  }
  if (range === '1000-2000') {
    return price >= 1000 && price < 2000
  }
  if (range === '2000-3000') {
    return price >= 2000 && price < 3000
  }
  return price >= 3000
}

function selectedLabel(group) {
  if (!draftFilters[group.key]) {
    return '不限'
  }
  return group.options.find((option) => option.value === draftFilters[group.key])?.label ?? '不限'
}

function copyFilters(source, target) {
  Object.keys(target).forEach((key) => {
    target[key] = source[key]
  })
}

function openFilterDrawer() {
  copyFilters(appliedFilters, draftFilters)
  filterOpen.value = true
}

function closeFilterDrawer(returnFocus) {
  filterOpen.value = false
  if (returnFocus) {
    nextTick(() => document.querySelector('.filter-trigger')?.focus())
  }
}

function toggleDraftFilter(group, value) {
  draftFilters[group] = draftFilters[group] === value ? '' : value
}

function resetDraftFilters() {
  Object.assign(draftFilters, createEmptyFilters())
}

function applyFilters() {
  copyFilters(draftFilters, appliedFilters)
  currentPage.value = 1
  filterOpen.value = false
  showToast('筛选条件已更新')
}

function removeFilter(group) {
  appliedFilters[group] = ''
  currentPage.value = 1
}

function resetAllFilters() {
  Object.assign(appliedFilters, createEmptyFilters())
  Object.assign(draftFilters, createEmptyFilters())
  searchQuery.value = ''
  sortMode.value = 'recommended'
  currentPage.value = 1
}

function clearSearch() {
  searchQuery.value = ''
  currentPage.value = 1
}

function changeSort(value) {
  sortMode.value = value
  currentPage.value = 1
}

function formatPrice(price) {
  return `¥${price.toLocaleString('zh-CN')}`
}

function markImageLoaded(id) {
  failedImages.delete(id)
  loadedImages.add(id)
}

function markImageFailed(id) {
  loadedImages.delete(id)
  failedImages.add(id)
}

function previewProduct(product) {
  router.push(`/products/${product.id}`)
}

function handleEscape(event) {
  if (event.key === 'Escape' && filterOpen.value) {
    closeFilterDrawer(true)
  }
}

watch(filterOpen, async (isOpen) => {
  document.body.style.overflow = isOpen ? 'hidden' : ''
  if (isOpen) {
    await nextTick()
    filterCloseButton.value?.focus()
  }
})

watch(totalPages, (pages) => {
  if (currentPage.value > pages) {
    currentPage.value = pages
  }
})

watch([searchQuery, sortMode, currentPage, appliedFilters], () => loadProducts(), { deep: true })

window.addEventListener('keydown', handleEscape)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleEscape)
  document.body.style.overflow = ''
})

onMounted(async () => {
  await Promise.all([loadFilterOptions(), loadProducts()])
})

async function loadFilterOptions() {
  try {
    const options = await getProductFilterOptions()
    const dictionaryOptions = (items) =>
      items.map((item) => ({
        value: String(item.id),
        label: item.label,
        swatch: item.extraText || undefined,
      }))
    filterGroups.value = filterGroups.value.map((group) => {
      if (group.key === 'scene') {
        return { ...group, options: dictionaryOptions(options.scenes) }
      }
      if (group.key === 'color') {
        return { ...group, options: dictionaryOptions(options.colors) }
      }
      if (group.key === 'fabric') {
        return { ...group, options: dictionaryOptions(options.fabrics) }
      }
      if (group.key === 'fit') {
        return { ...group, options: dictionaryOptions(options.fits) }
      }
      if (group.key === 'size') {
        return {
          ...group,
          options: options.sizes.map((size) => ({ value: size, label: size })),
        }
      }
      return group
    })
  } catch {
    showToast('筛选条件加载失败，请稍后重试', 'error')
  }
}
</script>

<style scoped>
.products-page {
  --ink: #02173e;
  --ink-soft: #0a234d;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --electric: #01249b;
  --orange: #f99418;
  --muted: #69717d;
  --line: rgba(2, 23, 62, 0.14);
  min-height: 100vh;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.products-page * {
  box-sizing: border-box;
}

.products-page button,
.products-page input {
  font: inherit;
}

.products-page button {
  cursor: pointer;
}

.products-page button:focus-visible,
.products-page input:focus-visible {
  outline: 2px solid var(--orange);
  outline-offset: 3px;
}

.products-intro {
  padding: clamp(142px, 10.2vw, 210px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2))
    clamp(54px, 4.4vw, 90px);
  background:
    linear-gradient(
      90deg,
      transparent calc(50% - 0.5px),
      rgba(2, 23, 62, 0.09) 50%,
      transparent calc(50% + 0.5px)
    ),
    linear-gradient(180deg, #f8f6f1, #f3f0e9);
}

.products-intro-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 21px;
  border-bottom: 1px solid var(--line);
}

.products-intro-meta p,
.products-intro-meta span {
  margin: 0;
  color: rgba(2, 23, 62, 0.55);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
}

.products-intro-meta span {
  color: var(--ink);
}

.products-title-row {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(300px, 0.5fr);
  gap: clamp(54px, 8vw, 150px);
  align-items: end;
  padding-top: clamp(34px, 3.5vw, 64px);
}

.products-title-row h1 {
  display: flex;
  flex-direction: column;
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif SC', serif;
  font-size: clamp(62px, 5.1vw, 105px);
  font-weight: 600;
  line-height: 0.96;
  letter-spacing: -0.07em;
}

.products-title-row h1 span {
  display: block;
}

.products-title-row h1 em {
  display: block;
  margin: 14px 0 0 clamp(28px, 3vw, 64px);
  color: transparent;
  font-style: normal;
  white-space: nowrap;
  -webkit-text-stroke: 1px rgba(2, 23, 62, 0.76);
}

.products-intro-copy {
  max-width: 460px;
  padding-bottom: 8px;
}

.products-intro-copy > p {
  margin: 0;
  color: var(--muted);
  font-size: clamp(14px, 0.9vw, 16px);
  line-height: 1.9;
}

.intro-signature {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 30px;
  color: rgba(2, 23, 62, 0.48);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.11em;
}

.intro-signature i {
  width: 46px;
  height: 1px;
  background: var(--orange);
}

.intro-signature small {
  font-size: 10px;
}

.catalog {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding-bottom: clamp(108px, 8vw, 150px);
}

.catalog-toolbar {
  position: sticky;
  z-index: 12;
  top: 18px;
  display: grid;
  grid-template-columns: minmax(270px, 0.72fr) auto minmax(410px, 1fr);
  gap: 14px;
  align-items: center;
  padding: 12px;
  background: rgba(248, 246, 241, 0.9);
  border: 1px solid rgba(2, 23, 62, 0.12);
  box-shadow: 0 14px 44px rgba(2, 23, 62, 0.08);
  backdrop-filter: blur(18px);
}

.search-field {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 48px;
  padding: 0 14px;
  background: #fff;
  border: 1px solid rgba(2, 23, 62, 0.11);
}

.search-field:focus-within {
  border-color: rgba(2, 23, 62, 0.42);
}

.search-field input {
  width: 100%;
  min-width: 0;
  padding: 0;
  background: transparent;
  border: 0;
  outline: 0;
  font-size: 13px;
}

.search-field input::placeholder {
  color: rgba(2, 23, 62, 0.42);
}

.search-field input::-webkit-search-cancel-button {
  display: none;
}

.search-field > button {
  display: grid;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 50%;
  place-items: center;
}

.filter-trigger {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 48px;
  padding: 0 18px;
  color: #fff;
  background: var(--ink);
  border: 0;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.filter-trigger:active {
  transform: scale(0.97);
}

.filter-trigger i {
  display: grid;
  width: 20px;
  height: 20px;
  color: var(--ink);
  background: var(--orange);
  border-radius: 50%;
  font-size: 10px;
  font-style: normal;
  place-items: center;
}

.sort-switcher {
  display: grid;
  grid-template-columns: repeat(4, minmax(72px, 1fr));
  min-height: 48px;
  border: 1px solid rgba(2, 23, 62, 0.11);
}

.sort-switcher button {
  padding: 0 12px;
  color: rgba(2, 23, 62, 0.58);
  background: #fff;
  border: 0;
  border-left: 1px solid rgba(2, 23, 62, 0.09);
  font-size: 12px;
  transition:
    color 180ms ease,
    background-color 180ms ease;
}

.sort-switcher button:first-child {
  border-left: 0;
}

.sort-switcher button:hover,
.sort-switcher button.active {
  color: var(--ink);
  background: #ece9e1;
}

.sort-switcher button.active {
  font-weight: 700;
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  align-items: center;
  padding: 18px 0 0;
}

.active-filters > span {
  margin-right: 5px;
  color: rgba(2, 23, 62, 0.45);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.active-filters button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 30px;
  padding: 0 10px;
  color: var(--ink);
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.17);
  font-size: 11px;
}

.active-filters .reset-filter-link {
  border-color: transparent;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.catalog-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 46px;
  padding-bottom: 17px;
  border-bottom: 1px solid var(--line);
}

.catalog-summary p {
  margin: 0;
  color: rgba(2, 23, 62, 0.52);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.07em;
}

.catalog-summary p:first-child span {
  color: var(--ink);
  font-size: 14px;
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(42px, 4.3vw, 78px) clamp(24px, 2.5vw, 44px);
  margin-top: 34px;
}

.catalog-product {
  min-width: 0;
}

.product-media {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  background: #ddd9d0;
}

.product-media img {
  position: absolute;
  z-index: 2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition:
    opacity 320ms ease,
    transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
}

.product-media.is-loaded img {
  opacity: 1;
}

.product-media:hover img {
  transform: scale(1.025);
}

.product-media.has-error img {
  opacity: 0;
}

.image-placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  color: rgba(2, 23, 62, 0.42);
  background: #ddd9d0;
  place-content: center;
  place-items: center;
}

.image-placeholder span {
  width: 24px;
  height: 24px;
  border: 1px solid rgba(2, 23, 62, 0.25);
  border-top-color: var(--orange);
  border-radius: 50%;
  animation: image-spin 0.8s linear infinite;
}

.image-placeholder small {
  margin-top: 9px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.08em;
}

.product-media.is-loaded .image-placeholder,
.product-media.has-error .image-placeholder span {
  display: none;
}

.product-media.has-error .image-placeholder small {
  font-size: 0;
}

.image-error-text {
  position: absolute;
  z-index: 3;
  inset: 0;
  display: grid;
  color: rgba(2, 23, 62, 0.48);
  font-size: 12px;
  place-items: center;
}

.product-badge,
.sold-out-badge {
  position: absolute;
  z-index: 4;
  top: 18px;
  left: 18px;
  min-height: 28px;
  padding: 7px 10px;
  color: var(--ink);
  background: rgba(248, 246, 241, 0.92);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.sold-out-badge {
  top: auto;
  bottom: 18px;
  left: 18px;
  background: rgba(2, 23, 62, 0.86);
  color: #fff;
}

.product-media.is-sold-out::after {
  position: absolute;
  z-index: 3;
  inset: 0;
  content: '';
  background: rgba(248, 246, 241, 0.28);
  pointer-events: none;
}

.view-product {
  position: absolute;
  z-index: 5;
  right: 16px;
  bottom: 16px;
  display: grid;
  width: 46px;
  height: 46px;
  padding: 0;
  color: #fff;
  background: rgba(2, 23, 62, 0.88);
  border: 0;
  border-radius: 50%;
  opacity: 0;
  transform: translateY(8px);
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms ease;
  place-items: center;
}

.product-media:hover .view-product,
.view-product:focus-visible {
  opacity: 1;
  transform: translateY(0);
}

.view-product:hover {
  background: var(--orange);
  color: var(--ink);
}

.product-meta {
  display: flex;
  justify-content: space-between;
  gap: 22px;
  padding: 19px 0 13px;
  border-bottom: 1px solid var(--line);
}

.product-meta p {
  margin: 0 0 7px;
  color: var(--orange);
  font-size: 10px;
  letter-spacing: 0.12em;
}

.product-meta h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(20px, 1.3vw, 25px);
  font-weight: 600;
  line-height: 1.3;
}

.product-price {
  padding-top: 21px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 13px;
  white-space: nowrap;
}

.product-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding-top: 12px;
}

.product-footer p {
  margin: 0;
  overflow: hidden;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.03em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.color-dots {
  display: flex;
  flex: 0 0 auto;
  gap: 6px;
}

.color-dots i {
  width: 9px;
  height: 9px;
  border: 1px solid rgba(2, 23, 62, 0.14);
  border-radius: 50%;
}

.empty-state {
  display: grid;
  min-height: 440px;
  padding: 80px 24px;
  text-align: center;
  border-bottom: 1px solid var(--line);
  place-content: center;
  place-items: center;
}

.empty-state > span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.16em;
}

.empty-state h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(32px, 3vw, 48px);
  font-weight: 600;
}

.empty-state p {
  margin: 15px 0 0;
  color: var(--muted);
  font-size: 14px;
}

.empty-reset {
  min-height: 44px;
  margin-top: 28px;
  padding: 0 20px;
  color: #fff;
  background: var(--ink);
  border: 0;
  font-size: 12px;
  font-weight: 600;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 76px;
}

.pagination button {
  display: grid;
  width: 42px;
  height: 42px;
  padding: 0;
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.17);
  font-size: 12px;
  place-items: center;
}

.pagination button:hover:not(:disabled),
.pagination button.active {
  color: #fff;
  background: var(--ink);
  border-color: var(--ink);
}

.pagination button:disabled {
  cursor: not-allowed;
  opacity: 0.34;
}

.pagination > span {
  margin-left: 12px;
  color: rgba(2, 23, 62, 0.48);
  font-size: 11px;
}

.filter-layer {
  position: fixed;
  z-index: 50;
  inset: 0;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.filter-layer * {
  box-sizing: border-box;
}

.filter-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  background: rgba(2, 12, 32, 0.58);
  border: 0;
  cursor: default;
  backdrop-filter: blur(5px);
}

.filter-drawer {
  --ink: #02173e;
  --paper: #f8f6f1;
  --orange: #f99418;
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(500px, calc(100% - 32px));
  color: var(--ink);
  background: var(--paper);
  box-shadow: -30px 0 80px rgba(2, 12, 32, 0.18);
}

.filter-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 34px 34px 27px;
  border-bottom: 1px solid rgba(2, 23, 62, 0.14);
}

.filter-header p {
  margin: 0 0 9px;
  color: rgba(2, 23, 62, 0.48);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.filter-header h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 42px;
  font-weight: 600;
  letter-spacing: -0.04em;
}

.filter-header button {
  display: grid;
  width: 42px;
  height: 42px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.18);
  border-radius: 50%;
  place-items: center;
}

.filter-scroll {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 34px;
}

.filter-group {
  padding: 28px 0 30px;
  border-bottom: 1px solid rgba(2, 23, 62, 0.12);
}

.filter-group-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
}

.filter-group-heading h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
}

.filter-group-heading span {
  color: rgba(2, 23, 62, 0.42);
  font-size: 10px;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.filter-options button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 12px;
  color: rgba(2, 23, 62, 0.66);
  background: #fff;
  border: 1px solid rgba(2, 23, 62, 0.13);
  font-size: 11px;
  transition:
    color 160ms ease,
    border-color 160ms ease,
    background-color 160ms ease;
}

.filter-options button:hover {
  border-color: rgba(2, 23, 62, 0.4);
}

.filter-options button.active {
  color: #fff;
  background: var(--ink);
  border-color: var(--ink);
}

.option-swatch {
  width: 11px;
  height: 11px;
  border: 1px solid rgba(2, 23, 62, 0.15);
  border-radius: 50%;
}

.filter-actions {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr;
  gap: 10px;
  padding: 18px 34px 26px;
  background: var(--paper);
  border-top: 1px solid rgba(2, 23, 62, 0.13);
}

.filter-actions button {
  min-height: 50px;
  font-size: 12px;
  font-weight: 650;
}

.filter-reset {
  color: inherit;
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.18);
}

.filter-apply {
  color: #fff;
  background: var(--ink);
  border: 1px solid var(--ink);
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.filter-apply:active {
  transform: scale(0.98);
}

.catalog-toast {
  position: fixed;
  z-index: 70;
  right: 32px;
  bottom: 32px;
  max-width: min(360px, calc(100% - 40px));
  padding: 14px 18px;
  color: #fff;
  background: #02173e;
  border-left: 3px solid #f99418;
  box-shadow: 0 16px 42px rgba(2, 12, 32, 0.18);
  font-size: 12px;
  line-height: 1.6;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 220ms ease;
}

.drawer-enter-active .filter-drawer,
.drawer-leave-active .filter-drawer {
  transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .filter-drawer,
.drawer-leave-to .filter-drawer {
  transform: translateX(100%);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes image-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1180px) {
  .catalog-toolbar {
    grid-template-columns: minmax(240px, 1fr) auto;
  }

  .sort-switcher {
    grid-column: 1 / -1;
  }
}

@media (max-width: 900px) {
  .products-intro {
    padding: 126px 20px 58px;
    background: linear-gradient(180deg, #f8f6f1, #f3f0e9);
  }

  .products-intro-meta {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .products-title-row {
    grid-template-columns: 1fr;
    gap: 34px;
  }

  .products-title-row h1 {
    font-size: clamp(48px, 14vw, 76px);
    line-height: 1.03;
  }

  .products-title-row h1 em {
    margin-left: 18px;
    white-space: normal;
  }

  .products-intro-copy {
    max-width: 540px;
  }

  .catalog {
    width: calc(100% - 40px);
  }

  .catalog-toolbar {
    top: 10px;
    grid-template-columns: 1fr auto;
    gap: 8px;
    padding: 8px;
  }

  .filter-trigger {
    padding-inline: 15px;
  }

  .filter-trigger > span {
    display: none;
  }

  .sort-switcher {
    grid-column: 1 / -1;
    grid-template-columns: repeat(4, 1fr);
  }

  .catalog-summary {
    margin-top: 34px;
  }

  .catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 46px 16px;
  }

  .product-meta {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .product-price {
    padding-top: 0;
  }

  .view-product {
    width: 40px;
    height: 40px;
    opacity: 1;
    transform: none;
  }

  .filter-drawer {
    width: 100%;
  }

  .filter-header {
    padding: 24px 20px 20px;
  }

  .filter-scroll {
    padding-inline: 20px;
  }

  .filter-actions {
    padding: 14px 20px 20px;
  }
}

@media (max-width: 560px) {
  .catalog-grid {
    grid-template-columns: 1fr;
    gap: 52px;
  }

  .product-media {
    aspect-ratio: 4 / 4.9;
  }

  .product-meta {
    flex-direction: row;
  }

  .product-price {
    padding-top: 21px;
  }

  .product-badge,
  .sold-out-badge {
    top: 14px;
    left: 14px;
  }

  .sold-out-badge {
    top: auto;
    bottom: 14px;
  }

  .product-footer p {
    max-width: 250px;
  }

  .pagination {
    margin-top: 56px;
  }

  .pagination > span {
    display: none;
  }

  .catalog-toast {
    right: 20px;
    bottom: 20px;
    left: 20px;
  }

  .filter-group-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 7px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .image-placeholder span {
    animation: none;
  }

  .product-media img,
  .view-product,
  .toast-enter-active,
  .toast-leave-active {
    transform: none;
  }

  .product-media img {
    transition: opacity 160ms ease;
  }

  .view-product {
    transition:
      opacity 160ms ease,
      background-color 160ms ease,
      color 160ms ease;
  }

  .drawer-enter-active,
  .drawer-leave-active,
  .toast-enter-active,
  .toast-leave-active {
    transition: opacity 160ms ease;
  }

  .drawer-enter-from .filter-drawer,
  .drawer-leave-to .filter-drawer,
  .drawer-enter-active .filter-drawer,
  .drawer-leave-active .filter-drawer,
  .toast-enter-from,
  .toast-leave-to {
    transform: none;
    transition: none;
  }

  .filter-trigger,
  .filter-trigger:active,
  .filter-apply,
  .filter-apply:active {
    transform: none;
    transition: none;
  }
}

/* Typography and contrast normalization */
.products-page {
  --muted: var(--text-secondary);
}

.products-title-row h1 {
  font-size: clamp(58px, 4.4vw, 88px);
  line-height: 1.03;
}

.products-intro-meta p,
.products-intro-meta span,
.intro-signature,
.intro-signature small,
.active-filters > span,
.active-filters button,
.catalog-summary p,
.image-placeholder small,
.product-badge,
.sold-out-badge,
.empty-state > span,
.pagination > span {
  font-size: var(--type-caption);
}

.products-intro-meta p,
.products-intro-meta span,
.intro-signature,
.catalog-summary p,
.active-filters > span,
.filter-group-heading span,
.filter-header p,
.pagination > span {
  color: var(--text-secondary);
}

.image-placeholder,
.filter-trigger,
.active-filters button,
.pagination button {
  color: var(--text-secondary);
}

.image-placeholder {
  color: var(--text-secondary-strong);
}

.filter-trigger {
  color: #fff;
}

.products-intro-copy > p {
  color: var(--text-secondary);
  font-size: var(--type-body);
  line-height: 1.8;
}

.search-field input,
.filter-trigger {
  font-size: 14px;
}

.search-field input::placeholder {
  color: #667080;
}

.sort-switcher button {
  color: var(--text-secondary);
  font-size: var(--type-compact);
}

.sort-switcher button:hover,
.sort-switcher button.active {
  color: var(--ink);
}

.product-meta p {
  color: var(--text-accent-readable);
  font-size: var(--type-caption);
}

.product-meta h2 {
  font-size: clamp(20px, 1.25vw, 24px);
}

.product-price {
  font-size: 14px;
}

.product-footer p,
.filter-group-heading h3,
.filter-options button,
.empty-state p,
.pagination button {
  font-size: var(--type-compact);
}

.product-footer p,
.empty-state p {
  color: var(--text-secondary);
}

.empty-state > span {
  color: var(--text-accent-readable);
}

.empty-reset,
.filter-actions button {
  font-size: 14px;
}

.filter-group-heading h3 {
  font-size: 15px;
}

.filter-options button {
  min-height: 40px;
  font-size: var(--type-caption);
}

@media (max-width: 900px) {
  .products-title-row h1 {
    font-size: clamp(46px, 12.5vw, 68px);
  }
}
</style>
