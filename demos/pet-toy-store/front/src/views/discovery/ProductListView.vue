<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown, Search, SlidersHorizontal, Sparkles, X } from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import ProductCard from '@/components/catalog/ProductCard.vue'
import FilterPanel from '@/components/catalog/FilterPanel.vue'
import {
  getCatalogFilters,
  getCatalogProducts,
} from '@/api/catalog/products'
import { useAccountStore } from '@/store/modules/account'
import { useAuthStore } from '@/store/modules/auth'
import { resolveProductImage } from '@/utils/product-image'

const route = useRoute()
const router = useRouter()
const accountStore = useAccountStore()
const authStore = useAuthStore()

const query = ref(String(route.query.q || ''))
const activeKeyword = ref(String(route.query.q || ''))
const selectedCategoryId = ref('ALL')
const tagGroupDefinitions = [
  { key: 'sizes', tagType: 1, label: '体型' },
  { key: 'ages', tagType: 2, label: '年龄段' },
  { key: 'chews', tagType: 3, label: '咀嚼强度' },
  { key: 'materials', tagType: 4, label: '材质' },
  { key: 'interactions', tagType: 5, label: '互动方式' },
]
const selectedFilterKeys = [
  'petTypes',
  ...tagGroupDefinitions.map((group) => group.key),
]
const selectedFilters = reactive(
  Object.fromEntries(selectedFilterKeys.map((key) => [key, []])),
)
const priceRange = ref('all')
const sortMode = ref('recommended')
const selectedPetId = ref('all')
const petMenuOpen = ref(false)
const petSelectElement = ref(null)
const filterOpen = ref(false)
const loading = ref(false)
const currentPage = ref(1)
const pageSize = 6
const total = ref(0)
const remoteProducts = ref([])
const catalogFilters = ref({ categories: [], tags: [] })
const initialized = ref(false)

const sortOptions = [
  { value: 'recommended', label: '为你推荐' },
  { value: 'sales', label: '热销优先' },
  { value: 'price', label: '价格从低到高' },
]

const petOptions = [
  { id: 'all', label: '全部宠物', mark: '全', subtitle: '查看全部适配商品', petType: 'all' },
  { id: '猫', label: '猫咪', mark: '喵', subtitle: '轻盈与逗趣', petType: '猫' },
  { id: '狗', label: '狗狗', mark: '汪', subtitle: '耐咬与巡回', petType: '狗' },
  { id: '仓鼠', label: '仓鼠', mark: '哈', subtitle: '小尺寸探索', petType: '仓鼠' },
  { id: '兔', label: '兔子', mark: '兔', subtitle: '磨牙与嗅闻', petType: '兔' },
  { id: '鸟', label: '小鸟', mark: '啾', subtitle: '轻巧与互动', petType: '鸟' },
]

const petTypeFilterGroup = {
  key: 'petTypes',
  label: '宠物类型',
  options: petOptions.slice(1).map((item) => ({
    value: item.petType,
    label: item.label,
  })),
}

const tagGroups = computed(() =>
  tagGroupDefinitions.map((definition) => ({
    key: definition.key,
    label: definition.label,
    options: catalogFilters.value.tags
      .filter((tag) => Number(tag.tagType) === definition.tagType)
      .map((tag) => ({
        value: tag.id,
        label: tag.tagName,
      })),
  })),
)

const filterGroups = computed(() => [petTypeFilterGroup, ...tagGroups.value])

const activeFilterCount = computed(() => {
  const groups = filterGroups.value.reduce(
    (count, group) => count + selectedFilters[group.key].length,
    0,
  )
  return (
    groups +
    Number(selectedCategoryId.value !== 'ALL') +
    Number(priceRange.value !== 'all')
  )
})

const petTypeLabels = {
  1: '猫',
  2: '狗',
  3: '仓鼠',
  4: '兔',
  5: '鸟',
}
const sizeLabels = { 1: '小型', 2: '中型', 3: '大型' }
const petChoices = computed(() => {
  if (!accountStore.pets.length) {
    return [
      {
        ...petOptions[0],
        subtitle: authStore.isAuthenticated
          ? '暂无宠物档案，使用综合热门排序'
          : '查看全部适配商品',
      },
    ]
  }
  return [
    petOptions[0],
    ...accountStore.pets.map((pet) => ({
      id: String(pet.id),
      label: pet.petName,
      mark: pet.petName.slice(0, 1),
      subtitle: `${petTypeLabels[pet.petType] || '宠物'} · ${
        sizeLabels[pet.sizeLevel] || '体型未记录'
      }`,
      petType: petTypeLabels[pet.petType] || 'all',
    })),
  ]
})
const activePetOption = computed(
  () =>
    petChoices.value.find((pet) => pet.id === selectedPetId.value) ||
    petChoices.value[0],
)
const activePetType = computed(() => activePetOption.value?.petType || 'all')

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

const pageNumbers = computed(() =>
  Array.from({ length: totalPages.value }, (_, index) => index + 1),
)

const selectedFilterSignature = computed(() =>
  selectedFilterKeys
    .map((key) => `${key}:${selectedFilters[key].join('|')}`)
    .join('::'),
)

function priceParams() {
  if (priceRange.value === 'under-40') return { maxPrice: 39.99 }
  if (priceRange.value === '40-60') return { minPrice: 40, maxPrice: 60 }
  if (priceRange.value === 'over-60') return { minPrice: 60.01 }
  return {}
}

async function loadProducts(resetPage = false) {
  if (resetPage) currentPage.value = 1
  loading.value = true
  try {
    const petTypeMap = { 猫: 1, 狗: 2, 仓鼠: 3, 兔: 4, 鸟: 5 }
    const tagIds = tagGroupDefinitions.flatMap(
      (group) => selectedFilters[group.key],
    )
    const result = await getCatalogProducts({
      keyword: activeKeyword.value.trim() || undefined,
      categoryId:
        selectedCategoryId.value === 'ALL' ? undefined : selectedCategoryId.value,
      petTypes: selectedFilters.petTypes.map((item) => petTypeMap[item]).filter(Boolean),
      tagIds,
      currentPetType: activePetType.value === 'all' ? undefined : petTypeMap[activePetType.value],
      ...priceParams(),
      sort: sortMode.value,
      page: currentPage.value,
      pageSize,
    })
    remoteProducts.value = result.records.map((item) => {
      const tags = item.tagIds
        .map((id) => catalogFilters.value.tags.find((tag) => tag.id === id))
        .filter(Boolean)
      const availableSku = item.skus.find((sku) => sku.status === 1 && sku.stock > 0)
      return {
        id: item.id,
        name: item.productName,
        category: item.categoryName,
        description: item.subtitle || item.detailText || '',
        meta: `${item.petTypes.map((value) => petTypeLabels[value]).join(' · ')} · ${
          tags.find((tag) => tag.tagType === 3)?.tagName || '适配玩具'
        }`,
        image: resolveProductImage(
          item.productName,
          availableSku?.imageUrl || item.mainImageUrl,
        ),
        price: Number(availableSku?.price || item.skus[0]?.price || 0),
        petTypes: item.petTypes.map((value) => petTypeLabels[value]),
        materials: tags.filter((tag) => tag.tagType === 4).map((tag) => tag.tagName),
        sizes: tags.filter((tag) => tag.tagType === 1).map((tag) => tag.tagName),
        ages: tags.filter((tag) => tag.tagType === 2).map((tag) => tag.tagName),
        chews: tags.filter((tag) => tag.tagType === 3).map((tag) => tag.tagName),
        interactions: tags.filter((tag) => tag.tagType === 5).map((tag) => tag.tagName),
        tag: tags[0]?.tagName || '本周精选',
        rating: 4.8,
        sales: item.netSalesCount,
      }
    })
    total.value = Number(result.total || 0)
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value
      await loadProducts(false)
    }
  } catch {
    remoteProducts.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

watch(
  [
    activeKeyword,
    selectedCategoryId,
    priceRange,
    sortMode,
    selectedPetId,
    selectedFilterSignature,
  ],
  () => {
    if (initialized.value) loadProducts(true)
  },
)

function submitSearch() {
  activeKeyword.value = query.value.trim()
  router.replace({
    query: {
      ...route.query,
      q: query.value.trim() || undefined,
    },
  })
}

function toggleFilter(key, value) {
  const values = selectedFilters[key]
  const index = values.indexOf(value)
  if (index >= 0) values.splice(index, 1)
  else values.push(value)
}

function clearFilters() {
  query.value = ''
  activeKeyword.value = ''
  selectedCategoryId.value = 'ALL'
  priceRange.value = 'all'
  selectedFilterKeys.forEach((key) => {
    selectedFilters[key].splice(0)
  })
  if (route.query.q) {
    router.replace({
      query: {
        ...route.query,
        q: undefined,
      },
    })
  }
}

function choosePet(petId) {
  selectedPetId.value = petId
  petMenuOpen.value = false
}

function closePetMenu() {
  petMenuOpen.value = false
}

function handlePetMenuPointerDown(event) {
  if (!petMenuOpen.value || !(event.target instanceof Node)) return
  if (petSelectElement.value?.contains(event.target)) return
  closePetMenu()
}

function changePage(page) {
  currentPage.value = Math.min(totalPages.value, Math.max(1, page))
  loadProducts(false)
  window.scrollTo({ top: document.querySelector('.catalog-results')?.offsetTop || 0, behavior: 'smooth' })
}

function applyMobileFilters() {
  filterOpen.value = false
}

onMounted(async () => {
  document.addEventListener('pointerdown', handlePetMenuPointerDown, true)
  window.addEventListener('scroll', closePetMenu, { passive: true })
  window.addEventListener('resize', closePetMenu)
  try {
    catalogFilters.value = await getCatalogFilters()
    if (authStore.isAuthenticated) {
      await accountStore.loadPets()
      if (accountStore.currentPet) {
        selectedPetId.value = String(accountStore.currentPet.id)
      }
    }
  } finally {
    initialized.value = true
    await loadProducts(true)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handlePetMenuPointerDown, true)
  window.removeEventListener('scroll', closePetMenu)
  window.removeEventListener('resize', closePetMenu)
})
</script>

<template>
  <div class="catalog-page">
    <AppHeader />

    <main class="catalog-main">
      <section class="catalog-hero">
        <div class="hero-copy">
          <p class="eyebrow">FIND A GOOD TOY</p>
          <h1>找到它的<br /><span>那一类好玩具。</span></h1>
          <p class="hero-description">
            从材质、尺寸和玩法出发，把“看起来可爱”变成“它愿意反复玩”。
          </p>
        </div>

        <div class="hero-side">
          <p class="side-label"><Sparkles :size="17" aria-hidden="true" />当前推荐宠物</p>
          <div ref="petSelectElement" class="pet-select">
            <button
              class="pet-select-trigger"
              type="button"
              :aria-expanded="petMenuOpen"
              aria-haspopup="listbox"
              @keydown.esc="closePetMenu"
              @click="petMenuOpen = !petMenuOpen"
            >
              <span class="pet-mark">{{ activePetOption.mark }}</span>
              <span>
                <strong>{{ activePetOption.label }}</strong>
                <small>{{ activePetOption.subtitle }}</small>
              </span>
              <ChevronDown :size="17" aria-hidden="true" />
            </button>
            <Transition name="menu">
              <div v-if="petMenuOpen" class="pet-menu" role="listbox">
                <button
                  v-for="pet in petChoices"
                  :key="pet.id"
                  type="button"
                  :class="{ selected: selectedPetId === pet.id }"
                  @click="choosePet(pet.id)"
                >
                  <b>{{ pet.mark }}</b>
                  <span>{{ pet.label }}<small>{{ pet.subtitle }}</small></span>
                </button>
                <RouterLink to="/account/pets">管理宠物档案 →</RouterLink>
              </div>
            </Transition>
          </div>
          <p class="pet-note">
            有当前宠物时，优先展示更合适的选择；没有档案时，按热门好物排序。
          </p>
        </div>
      </section>

      <section class="catalog-results">
        <div class="result-toolbar">
          <form class="search-box" role="search" @submit.prevent="submitSearch">
            <Search :size="19" aria-hidden="true" />
            <input
              v-model="query"
              type="search"
              placeholder="搜索商品或分类"
              aria-label="搜索商品或分类"
            />
            <button type="submit">搜索</button>
          </form>

          <div class="toolbar-actions">
            <button class="mobile-filter-button" type="button" @click="filterOpen = true">
              <SlidersHorizontal :size="17" aria-hidden="true" />
              筛选
              <b v-if="activeFilterCount">{{ activeFilterCount }}</b>
            </button>
            <div class="sort-tabs" aria-label="商品排序">
              <button
                v-for="option in sortOptions"
                :key="option.value"
                type="button"
                :class="{ active: sortMode === option.value }"
                @click="sortMode = option.value"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="results-layout">
          <FilterPanel
            class="desktop-filters"
            :categories="catalogFilters.categories"
            :tag-groups="tagGroups"
            :selected-category="selectedCategoryId"
            :selected-filters="selectedFilters"
            :price-range="priceRange"
            :result-count="total"
            :loading="loading"
            @select-category="selectedCategoryId = $event"
            @select-price="priceRange = $event"
            @toggle-filter="toggleFilter"
            @clear="clearFilters"
          />

          <div class="product-results">
            <div class="results-heading">
              <div>
                <p>{{ activePetOption.label }}的适配结果</p>
                <h2>{{ loading ? '正在筛选…' : `${total} 件商品` }}</h2>
              </div>
              <span v-if="activeFilterCount">{{ activeFilterCount }} 个筛选条件</span>
            </div>

            <div v-if="loading" class="product-grid" aria-label="正在加载商品">
              <div v-for="index in 6" :key="index" class="skeleton-card">
                <span></span>
                <i></i>
                <i></i>
              </div>
            </div>

            <div v-else-if="remoteProducts.length" class="product-grid">
              <ProductCard
                v-for="product in remoteProducts"
                :key="product.id"
                :product="product"
              />
            </div>

            <div v-else class="empty-state">
              <div class="empty-mark">?</div>
              <h3>没有找到完全合适的商品</h3>
              <p>换一个关键词，或缩短筛选条件后再试。</p>
              <button type="button" @click="clearFilters">清空全部筛选</button>
            </div>

            <nav v-if="!loading && total" class="pagination" aria-label="分页">
              <button type="button" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
                上一页
              </button>
              <button
                v-for="page in pageNumbers"
                :key="page"
                type="button"
                :class="{ active: currentPage === page }"
                @click="changePage(page)"
              >
                {{ page }}
              </button>
              <button
                type="button"
                :disabled="currentPage === totalPages"
                @click="changePage(currentPage + 1)"
              >
                下一页
              </button>
            </nav>
          </div>
        </div>
      </section>
    </main>

    <Transition name="drawer">
      <div v-if="filterOpen" class="filter-drawer-layer">
        <button class="drawer-backdrop" type="button" aria-label="关闭筛选" @click="filterOpen = false"></button>
        <aside class="filter-drawer">
          <header>
            <div>
              <p>FILTERS</p>
              <h2>筛选商品</h2>
            </div>
            <button type="button" aria-label="关闭筛选" @click="filterOpen = false">
              <X :size="21" aria-hidden="true" />
            </button>
          </header>
          <div class="drawer-body">
            <FilterPanel
              :categories="catalogFilters.categories"
              :tag-groups="tagGroups"
              :selected-category="selectedCategoryId"
              :selected-filters="selectedFilters"
              :price-range="priceRange"
              :result-count="total"
              :loading="loading"
              @select-category="selectedCategoryId = $event"
              @select-price="priceRange = $event"
              @toggle-filter="toggleFilter"
              @clear="clearFilters"
            />
          </div>
          <footer>
            <button type="button" class="clear-action" @click="clearFilters">清空筛选</button>
            <button type="button" class="apply-action" @click="applyMobileFilters">
              查看 {{ total }} 件商品
            </button>
          </footer>
        </aside>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.catalog-page {
  background: var(--canvas);
  min-height: 100vh;
}

.catalog-main {
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 0 var(--page-gutter) 100px;
}

.catalog-hero {
  align-items: end;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: clamp(44px, 6vw, 120px);
  grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.58fr);
  padding: clamp(60px, 6vw, 108px) 0 42px;
}

.eyebrow {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 4px;
  margin: 0 0 16px;
}

.hero-copy h1 {
  font-size: clamp(62px, 5.4vw, 126px);
  letter-spacing: clamp(-7px, -0.36vw, -3px);
  line-height: 1.12;
  margin: 0;
}

.hero-copy h1 span {
  color: var(--coral-ink);
}

.hero-description {
  color: var(--muted-ink);
  font-size: clamp(15px, 0.9vw, 18px);
  line-height: 1.85;
  margin: 24px 0 0;
  max-width: 660px;
}

.hero-side {
  padding-bottom: 8px;
}

.side-label {
  align-items: center;
  color: var(--coral-ink);
  display: flex;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  letter-spacing: 1.4px;
  margin: 0 0 12px;
}

.pet-select {
  position: relative;
  z-index: 8;
}

.pet-select-trigger {
  align-items: center;
  background: #fffdf8;
  border: 0;
  border-radius: 14px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  gap: 12px;
  grid-template-columns: auto 1fr auto;
  padding: 14px 16px;
  text-align: left;
  width: 100%;
}

.pet-mark {
  align-items: center;
  background: var(--surface-highlight, #f7e2aa);
  border-radius: 50%;
  display: flex;
  font-size: 14px;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.pet-select-trigger strong,
.pet-select-trigger small {
  display: block;
}

.pet-select-trigger strong {
  font-size: 15px;
}

.pet-select-trigger small {
  color: var(--muted-ink);
  font-size: 12px;
  margin-top: 3px;
}

.pet-menu {
  background: #fffdf8;
  border-radius: 14px;
  box-shadow: 0 18px 50px rgba(37, 54, 69, 0.18);
  left: 0;
  padding: 8px;
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
}

.pet-menu button {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 9px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  gap: 10px;
  padding: 9px 10px;
  text-align: left;
  width: 100%;
}

.pet-menu button:hover,
.pet-menu button.selected {
  background: var(--canvas);
}

.pet-menu b {
  align-items: center;
  background: #f5e9cf;
  border-radius: 50%;
  display: flex;
  height: 30px;
  justify-content: center;
  width: 30px;
}

.pet-menu span,
.pet-menu small {
  display: block;
}

.pet-menu span {
  font-size: 13px;
  font-weight: 800;
}

.pet-menu small {
  color: var(--muted-ink);
  font-size: 11px;
  font-weight: 500;
  margin-top: 2px;
}

.pet-menu > a {
  border-top: 1px solid var(--line);
  color: var(--coral-ink);
  display: block;
  font-size: 12px;
  font-weight: 900;
  margin-top: 7px;
  padding: 13px 10px 8px;
  text-decoration: none;
}

.pet-note {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.7;
  margin: 12px 0 0;
}

.catalog-results {
  padding-top: 34px;
}

.result-toolbar {
  align-items: center;
  display: flex;
  gap: 24px;
  justify-content: space-between;
}

.search-box {
  align-items: center;
  background: #fffdf8;
  border-radius: 12px;
  display: flex;
  flex: 1;
  gap: 10px;
  max-width: 720px;
  padding: 0 7px 0 15px;
}

.search-box svg {
  color: var(--muted-ink);
  flex-shrink: 0;
}

.search-box input {
  background: transparent;
  border: 0;
  color: var(--ink);
  flex: 1;
  font: inherit;
  font-size: 16px;
  min-height: 50px;
  min-width: 0;
  outline: 0;
}

.search-box input::placeholder {
  color: var(--muted-ink);
}

.search-box button {
  background: var(--ink);
  border: 0;
  border-radius: 9px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 900;
  padding: 11px 17px;
}

.toolbar-actions {
  align-items: center;
  display: flex;
  gap: 10px;
}

.sort-tabs {
  align-items: center;
  background: #fffdf8;
  border-radius: 999px;
  display: inline-flex;
  padding: 4px;
}

.sort-tabs button {
  background: transparent;
  border: 0;
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  padding: 9px 13px;
  white-space: nowrap;
}

.sort-tabs button.active {
  background: var(--ink);
  color: #fff;
}

.mobile-filter-button {
  align-items: center;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--ink);
  cursor: pointer;
  display: none;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  gap: 7px;
  padding: 10px 13px;
}

.mobile-filter-button b {
  align-items: center;
  background: var(--coral);
  border-radius: 50%;
  color: var(--ink);
  display: flex;
  font-size: 10px;
  height: 19px;
  justify-content: center;
  width: 19px;
}

.results-layout {
  align-items: start;
  display: grid;
  gap: 26px;
  grid-template-columns: 242px minmax(0, 1fr);
  margin-top: 24px;
}

.product-results {
  min-width: 0;
}

.results-heading {
  align-items: end;
  display: flex;
  justify-content: space-between;
  margin-bottom: 18px;
}

.results-heading p {
  color: var(--muted-ink);
  font-size: 12px;
  margin: 0 0 5px;
}

.results-heading h2 {
  font-size: 25px;
  letter-spacing: -0.7px;
  margin: 0;
}

.results-heading > span {
  color: var(--muted-ink);
  font-size: 12px;
}

.product-grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.skeleton-card {
  background: #fffdf8;
  border-radius: 18px;
  overflow: hidden;
  padding: 11px;
}

.skeleton-card span,
.skeleton-card i {
  animation: shimmer 1.1s linear infinite alternate;
  background: #eae4d8;
  border-radius: 10px;
  display: block;
}

.skeleton-card span {
  aspect-ratio: 4 / 3;
  width: 100%;
}

.skeleton-card i {
  height: 13px;
  margin-top: 12px;
  width: 68%;
}

.skeleton-card i:last-child {
  margin-top: 8px;
  width: 46%;
}

@keyframes shimmer {
  to {
    opacity: 0.48;
  }
}

.empty-state {
  align-items: center;
  background: #fffdf8;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  min-height: 400px;
  padding: 60px 24px;
  text-align: center;
}

.empty-mark {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  font-size: 42px;
  font-weight: 900;
  height: 88px;
  justify-content: center;
  transform: rotate(-8deg);
  width: 88px;
}

.empty-state h3 {
  font-size: 24px;
  margin: 25px 0 8px;
}

.empty-state p {
  color: var(--muted-ink);
  font-size: 14px;
  margin: 0;
}

.empty-state button {
  background: var(--ink);
  border: 0;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 900;
  margin-top: 24px;
  padding: 13px 18px;
}

.pagination {
  align-items: center;
  display: flex;
  gap: 6px;
  justify-content: center;
  margin-top: 34px;
}

.pagination button {
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  min-width: 36px;
  padding: 9px 12px;
}

.pagination button.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.pagination button:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.filter-drawer-layer {
  inset: 0;
  position: fixed;
  z-index: 100;
}

.drawer-backdrop {
  background: rgba(24, 37, 46, 0.42);
  border: 0;
  inset: 0;
  position: absolute;
  width: 100%;
}

.filter-drawer {
  background: var(--canvas);
  box-shadow: -20px 0 60px rgba(37, 54, 69, 0.2);
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 420px;
  position: absolute;
  right: 0;
  top: 0;
  width: min(92vw, 420px);
}

.filter-drawer > header {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding: 22px 22px 18px;
}

.filter-drawer > header p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0 0 6px;
}

.filter-drawer > header h2 {
  font-size: 25px;
  margin: 0;
}

.filter-drawer > header > button {
  align-items: center;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 40px;
  justify-content: center;
  width: 40px;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px;
}

.drawer-body :deep(.filter-panel) {
  border-radius: 14px;
}

.filter-drawer > footer {
  background: #fffdf8;
  display: grid;
  gap: 10px;
  grid-template-columns: 0.7fr 1.3fr;
  padding: 16px 18px 20px;
}

.filter-drawer > footer button {
  border: 0;
  border-radius: 9px;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 900;
  min-height: 48px;
}

.clear-action {
  background: var(--canvas);
  color: var(--ink);
}

.apply-action {
  background: var(--ink);
  color: #fff;
}

.menu-enter-active,
.menu-leave-active,
.drawer-enter-active,
.drawer-leave-active {
  transition:
    opacity 190ms ease,
    transform 190ms ease;
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .filter-drawer,
.drawer-leave-to .filter-drawer {
  transform: translateX(40px);
}

@media (max-width: 1280px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .catalog-main {
    padding-bottom: 70px;
  }

  .catalog-hero {
    grid-template-columns: 1fr;
    gap: 30px;
    padding-top: 46px;
  }

  .hero-copy h1 {
    font-size: 64px;
    letter-spacing: -4px;
  }

  .desktop-filters {
    display: none;
  }

  .mobile-filter-button {
    display: inline-flex;
  }

  .results-layout {
    grid-template-columns: 1fr;
  }

  .result-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .search-box {
    max-width: none;
  }

  .toolbar-actions {
    justify-content: space-between;
  }

  .sort-tabs {
    max-width: 100%;
    overflow-x: auto;
  }
}

@media (max-width: 640px) {
  .catalog-main {
    padding-inline: 18px;
  }

  .catalog-hero {
    gap: 18px;
    padding: 30px 0 24px;
  }

  .hero-copy h1 {
    font-size: 48px;
    letter-spacing: -3px;
  }

  .hero-description {
    display: none;
  }

  .pet-note {
    display: none;
  }

  .catalog-results {
    padding-top: 20px;
  }

  .product-grid {
    grid-template-columns: 1fr;
  }

  .toolbar-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .sort-tabs {
    width: 100%;
  }

  .sort-tabs button {
    flex: 1;
  }

  .results-heading {
    align-items: flex-start;
  }
}
</style>
