<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDownUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  SlidersHorizontal,
  X,
} from '@lucide/vue'
import {
  listConsumerMaterials,
  listConsumerStyles,
} from '@/api/catalog/attributes'
import { listConsumerProducts } from '@/api/catalog/products'
import { listConsumerScenes } from '@/api/catalog/scenes'
import {
  listFavoriteProducts,
  toggleFavoriteProduct,
} from '@/api/account/preferences'
import ProductCard from '@/components/commerce/ProductCard.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { useToast } from '@/composables/useToast'
import { getConsumerSpaceCollectionDetail } from '@/api/content/space-collections'
import {
  normalizeProduct,
  normalizeScene,
  normalizeSpaceCollection,
} from '@/lib/catalog-presenter'
import {
  loadCompareProducts,
  saveCompareProducts,
  toggleCompareProduct,
} from '@/lib/product-compare'
import { useCommerceStore } from '@/store/modules/commerce'

const route = useRoute()
const router = useRouter()
const pageRoot = ref(null)
const filterOpen = ref(false)
const compareOpen = ref(false)
const sortOpen = ref(false)
const compareProducts = ref(loadCompareProducts())
const favoritedIds = ref(new Set())
const searchInput = ref('')
const catalogProducts = ref([])
const catalogLoading = ref(false)
const catalogError = ref('')
const activeCollection = ref(null)
const { showToast } = useToast()
const commerce = useCommerceStore()

useReveal(pageRoot)

watch(
  compareProducts,
  (items) => {
    saveCompareProducts(items)
  },
  { deep: true },
)

const sortOptions = [
  { id: 'comprehensive', label: '综合推荐' },
  { id: 'newest', label: '最新上架' },
  { id: 'price-asc', label: '价格从低到高' },
  { id: 'price-desc', label: '价格从高到低' },
]
const sceneOptions = ref([])
const styleOptions = ref([])
const materialOptions = ref([])
const catalogOptions = computed(() => ({
  scenes: sceneOptions.value,
  styles: styleOptions.value,
  materials: materialOptions.value,
  priceRanges: [
    { id: 'under-5000', label: '¥5,000 以下', min: 0, max: 5000 },
    { id: '5000-10000', label: '¥5,000 - ¥10,000', min: 5000, max: 10000 },
    { id: 'over-10000', label: '¥10,000 以上', min: 10000, max: null },
  ],
  sizes: [
    { id: 'compact', label: '紧凑尺度', minWidth: 0, maxWidth: 160 },
    { id: 'standard', label: '常规尺度', minWidth: 160, maxWidth: 220 },
    { id: 'spacious', label: '宽适尺度', minWidth: 220, maxWidth: null },
  ],
}))

const applied = reactive({
  scenes: [],
  styles: [],
  materials: [],
  price: '',
  size: '',
  q: '',
  sort: 'comprehensive',
})

const draft = reactive({
  scenes: [],
  styles: [],
  materials: [],
  price: '',
  size: '',
})

const activeScene = computed(() =>
  applied.scenes.length === 1
    ? sceneOptions.value.find((scene) => String(scene.id) === String(applied.scenes[0]))
    : null,
)

const activeSortLabel = computed(
  () => sortOptions.find((option) => option.id === applied.sort)?.label ?? '综合推荐',
)

const selectedFilterCount = computed(
  () =>
    applied.scenes.length +
    applied.styles.length +
    applied.materials.length +
    (applied.price ? 1 : 0) +
    (applied.size ? 1 : 0),
)

const activeFilterChips = computed(() => {
  const chips = []
  applied.scenes.forEach((sceneId) => {
    const scene = sceneOptions.value.find((item) => String(item.id) === String(sceneId))
    chips.push({
      type: 'scenes',
      value: sceneId,
      label: scene?.label || `场景 ${sceneId}`,
    })
  })
  applied.styles.forEach((style) => chips.push({ type: 'styles', value: style, label: style }))
  applied.materials.forEach((material) =>
    chips.push({ type: 'materials', value: material, label: material }),
  )
  if (applied.price) {
    const price = catalogOptions.value.priceRanges.find((item) => item.id === applied.price)
    if (price) chips.push({ type: 'price', value: price.id, label: price.label })
  }
  if (applied.size) {
    const size = catalogOptions.value.sizes.find((item) => item.id === applied.size)
    if (size) chips.push({ type: 'size', value: size.id, label: size.label })
  }
  return chips
})

const filteredProducts = computed(() => catalogProducts.value)

const listTitle = computed(() => {
  if (activeCollection.value) return activeCollection.value.name
  if (activeScene.value) return `${activeScene.value.label}家具`
  return '全部家具'
})

function readListQuery(query) {
  const readArray = (value) => (Array.isArray(value) ? value : value ? [value] : [])
  applied.scenes = readArray(query.scene)
  applied.styles = readArray(query.style)
  applied.materials = readArray(query.material)
  applied.price = typeof query.price === 'string' ? query.price : ''
  applied.size = typeof query.size === 'string' ? query.size : ''
  applied.q = typeof query.q === 'string' ? query.q : ''
  applied.sort = typeof query.sort === 'string' ? query.sort : 'comprehensive'
  searchInput.value = applied.q
  Object.assign(draft, {
    scenes: [...applied.scenes],
    styles: [...applied.styles],
    materials: [...applied.materials],
    price: applied.price,
    size: applied.size,
  })
}

async function loadCatalogOptions() {
  if (sceneOptions.value.length || styleOptions.value.length || materialOptions.value.length) {
    return
  }
  const [sceneResult, styleResult, materialResult] = await Promise.allSettled([
    listConsumerScenes(),
    listConsumerStyles(),
    listConsumerMaterials(),
  ])
  if (sceneResult.status === 'fulfilled') {
    sceneOptions.value = sceneResult.value.map((scene) => {
      const normalized = normalizeScene(scene)
      return { id: normalized.id, label: normalized.name }
    })
  }
  if (styleResult.status === 'fulfilled') {
    styleOptions.value = styleResult.value.map((style) => ({
      id: String(style.itemId),
      label: style.name,
    }))
  }
  if (materialResult.status === 'fulfilled') {
    materialOptions.value = materialResult.value.map((material) => ({
      id: String(material.itemId),
      label: material.name,
    }))
  }
}

async function loadProducts() {
  catalogLoading.value = true
  catalogError.value = ''
  try {
    await loadCatalogOptions()
    let collectionProductIds = null
    if (route.query.collection) {
      const collection = normalizeSpaceCollection(
        await getConsumerSpaceCollectionDetail(route.query.collection),
      )
      activeCollection.value = collection
      collectionProductIds = new Set(
        collection.products.map((product) => String(product.id)),
      )
    } else {
      activeCollection.value = null
    }
    const priceRange = catalogOptions.value.priceRanges.find(
      (item) => item.id === applied.price,
    )
    const sizeRange = catalogOptions.value.sizes.find(
      (item) => item.id === applied.size,
    )
    const result = await listConsumerProducts({
      pageNum: 1,
      pageSize: 100,
      keyword: applied.q.trim() || undefined,
      sceneIds: applied.scenes.length ? applied.scenes : undefined,
      styleIds: applied.styles.length
        ? styleOptions.value
            .filter((option) => applied.styles.includes(option.label))
            .map((option) => option.id)
        : undefined,
      materialIds: applied.materials.length
        ? materialOptions.value
            .filter((option) => applied.materials.includes(option.label))
            .map((option) => option.id)
        : undefined,
      minPrice: priceRange?.min,
      maxPrice: priceRange?.max,
      minWidth: sizeRange?.minWidth || undefined,
      maxWidth: sizeRange?.maxWidth || undefined,
      sortBy:
        applied.sort === 'price-asc'
          ? 'priceAsc'
          : applied.sort === 'price-desc'
            ? 'priceDesc'
            : applied.sort,
    })
    let rows = (result.content || []).map(normalizeProduct)
    if (collectionProductIds) {
      rows = rows.filter((product) => collectionProductIds.has(String(product.id)))
    }
    catalogProducts.value = rows
  } catch (error) {
    catalogProducts.value = []
    activeCollection.value = null
    catalogError.value = error?.message || '家具列表加载失败'
  } finally {
    catalogLoading.value = false
  }
}

async function loadFavorites() {
  if (!commerce.isLoggedIn) return
  try {
    const items = await listFavoriteProducts()
    favoritedIds.value = new Set(items.map((item) => String(item.productId)))
    commerce.replaceFavoriteIds([...favoritedIds.value])
  } catch {
    favoritedIds.value = new Set(commerce.favoriteIds.map(String))
  }
}

watch(
  () => route.query,
  async (query) => {
    readListQuery(query)
    await loadProducts()
  },
  { deep: true },
)
watch(
  () => [filterOpen.value, compareOpen.value],
  ([filtersOpen, compareIsOpen]) => {
    document.body.style.overflow = filtersOpen || compareIsOpen ? 'hidden' : ''
  },
)

function buildQuery() {
  const query = {}
  if (route.query.collection) query.collection = route.query.collection
  if (applied.scenes.length) query.scene = applied.scenes
  if (applied.styles.length) query.style = applied.styles
  if (applied.materials.length) query.material = applied.materials
  if (applied.price) query.price = applied.price
  if (applied.size) query.size = applied.size
  if (applied.q.trim()) query.q = applied.q.trim()
  if (applied.sort !== 'comprehensive') query.sort = applied.sort
  return query
}

function applyRouteState() {
  router.replace({ path: '/products', query: buildQuery() })
}

function openFilters() {
  Object.assign(draft, {
    scenes: [...applied.scenes],
    styles: [...applied.styles],
    materials: [...applied.materials],
    price: applied.price,
    size: applied.size,
  })
  filterOpen.value = true
}

function toggleDraftValue(field, value) {
  const values = draft[field]
  draft[field] = values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value]
}

function applyFilters() {
  applied.scenes = [...draft.scenes]
  applied.styles = [...draft.styles]
  applied.materials = [...draft.materials]
  applied.price = draft.price
  applied.size = draft.size
  filterOpen.value = false
  applyRouteState()
}

function clearFilters() {
  Object.assign(draft, {
    scenes: [],
    styles: [],
    materials: [],
    price: '',
    size: '',
  })
  Object.assign(applied, {
    scenes: [],
    styles: [],
    materials: [],
    price: '',
    size: '',
    q: '',
    sort: 'comprehensive',
  })
  searchInput.value = ''
  filterOpen.value = false
  applyRouteState()
}

function removeFilterChip(chip) {
  if (chip.type === 'price' || chip.type === 'size') applied[chip.type] = ''
  else applied[chip.type] = applied[chip.type].filter((value) => value !== chip.value)
  applyRouteState()
}

function submitSearch() {
  applied.q = searchInput.value.trim()
  applyRouteState()
}

function selectSort(sortId) {
  applied.sort = sortId
  sortOpen.value = false
  applyRouteState()
}

async function handleFavorite(product) {
  if (!commerce.isLoggedIn) {
    showToast(`登录后可将「${product.name}」加入收藏`)
    return
  }
  try {
    const result = await toggleFavoriteProduct(product.id)
    favoritedIds.value = new Set(
      result.favorited
        ? [product.id, ...favoritedIds.value]
        : [...favoritedIds.value].filter((id) => id !== product.id),
    )
    commerce.setFavoriteState(product.id, result.favorited)
    showToast(result.favorited ? '已加入收藏' : '已取消收藏')
  } catch (error) {
    showToast(error?.message || '收藏操作失败')
  }
}

function handleCompare(product) {
  try {
    const result = toggleCompareProduct(product, compareProducts.value)
    compareProducts.value = result.items
  } catch (error) {
    showToast(error?.message || '对比操作失败')
  }
}

function removeCompareProduct(productId) {
  compareProducts.value = compareProducts.value.filter((product) => product.id !== productId)
}

function isCompared(productId) {
  return compareProducts.value.some((product) => product.id === productId)
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return
  filterOpen.value = false
  compareOpen.value = false
  sortOpen.value = false
}

onMounted(async () => {
  document.addEventListener('keydown', handleKeydown)
  await loadCatalogOptions()
  readListQuery(route.query)
  await Promise.all([loadProducts(), loadFavorites()])
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <div
    ref="pageRoot"
    class="storefront-page product-list-page"
    :class="{ 'has-compare-bar': compareProducts.length }"
  >
    <SiteHeader />

    <main class="storefront-main">
      <section class="list-hero storefront-shell">
        <div class="list-breadcrumb reveal">
          <RouterLink to="/">首页</RouterLink>
          <span>/</span>
          <span>{{ listTitle }}</span>
        </div>

        <div class="list-heading reveal">
          <div>
            <p class="storefront-eyebrow">
              {{ activeCollection ? 'COLLECTION / 搭配家具' : 'CATALOG / 家具目录' }}
            </p>
            <h1 class="storefront-title">{{ listTitle }}</h1>
          </div>
          <p class="storefront-copy">
            {{ activeCollection?.description || activeScene?.story || '从材质、尺度与使用方式出发，找到真正适合日常的家具。' }}
          </p>
        </div>

        <form class="catalog-search reveal" role="search" @submit.prevent="submitSearch">
          <label for="catalog-search-input">搜索家具、材质或空间</label>
          <div>
            <input
              id="catalog-search-input"
              v-model="searchInput"
              type="search"
              placeholder="例如：胡桃木 餐桌"
              autocomplete="off"
            />
            <button type="submit">搜索</button>
          </div>
        </form>
      </section>

      <section class="catalog-content storefront-shell">
        <div class="catalog-toolbar reveal">
          <div class="catalog-toolbar-left">
            <button class="filter-trigger" type="button" @click="openFilters">
              <SlidersHorizontal :size="17" :stroke-width="1.5" />
              筛选
              <span v-if="selectedFilterCount">{{ selectedFilterCount }}</span>
            </button>
            <span class="catalog-count">共 {{ filteredProducts.length }} 件家具</span>
          </div>

          <div class="sort-control">
            <button
              type="button"
              :aria-expanded="sortOpen"
              @click="sortOpen = !sortOpen"
            >
              <ArrowDownUp :size="16" :stroke-width="1.5" />
              {{ activeSortLabel }}
              <ChevronDown :size="15" :stroke-width="1.5" />
            </button>
            <Transition name="sort-menu">
              <div v-if="sortOpen" class="sort-menu">
                <button
                  v-for="option in sortOptions"
                  :key="option.id"
                  type="button"
                  :class="{ 'is-active': applied.sort === option.id }"
                  @click="selectSort(option.id)"
                >
                  <span>{{ option.label }}</span>
                  <Check v-if="applied.sort === option.id" :size="15" :stroke-width="1.6" />
                </button>
              </div>
            </Transition>
          </div>
        </div>

        <div v-if="activeFilterChips.length" class="active-filters reveal">
          <button
            v-for="chip in activeFilterChips"
            :key="`${chip.type}-${chip.value}`"
            type="button"
            @click="removeFilterChip(chip)"
          >
            {{ chip.label }}
            <X :size="13" :stroke-width="1.6" />
          </button>
          <button class="clear-all" type="button" @click="clearFilters">清空全部</button>
        </div>

        <div v-if="catalogLoading" class="catalog-empty reveal" aria-live="polite">
          <p class="storefront-eyebrow">LOADING</p>
          <h2>正在整理家具目录</h2>
          <p>正在读取当前可购买的家具与款式。</p>
        </div>

        <div v-else-if="catalogError" class="catalog-empty reveal" role="alert">
          <p class="storefront-eyebrow">ERROR</p>
          <h2>家具目录暂时无法加载</h2>
          <p>{{ catalogError }}</p>
          <button class="storefront-button" type="button" @click="loadProducts">重新加载</button>
        </div>

        <div v-else-if="filteredProducts.length" class="catalog-grid">
          <ProductCard
            v-for="product in filteredProducts"
            :key="product.id"
            :product="product"
            :favorited="favoritedIds.has(product.id)"
            :compared="isCompared(product.id)"
            @favorite="handleFavorite"
            @compare="handleCompare"
          />
        </div>

        <div v-else class="catalog-empty reveal">
          <p class="storefront-eyebrow">NO RESULT</p>
          <h2>没有找到符合条件的家具</h2>
          <p>尝试减少筛选条件，或换一个关键词重新搜索。</p>
          <button class="storefront-button" type="button" @click="clearFilters">清空筛选</button>
        </div>
      </section>

      <Transition name="compare-bar">
        <div v-if="compareProducts.length" class="compare-bar">
          <div>
            <span>商品对比 · {{ compareProducts.length }}/4</span>
            <p>{{ compareProducts.map((product) => product.name).join(' / ') }}</p>
          </div>
          <button type="button" @click="compareOpen = true">
            查看对比
            <ArrowUpRight :size="16" :stroke-width="1.5" />
          </button>
        </div>
      </Transition>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="filterOpen" class="drawer-layer" @click.self="filterOpen = false">
          <aside class="filter-drawer" role="dialog" aria-modal="true" aria-labelledby="filter-title">
            <header>
              <div>
                <p class="storefront-eyebrow">FILTERS</p>
                <h2 id="filter-title">筛选家具</h2>
              </div>
              <button type="button" aria-label="关闭筛选" @click="filterOpen = false">
                <X :size="22" :stroke-width="1.5" />
              </button>
            </header>

            <div class="filter-scroll">
              <fieldset>
                <legend>空间场景</legend>
                <label v-for="option in catalogOptions.scenes" :key="option.id">
                  <input
                    type="checkbox"
                    :checked="draft.scenes.includes(option.id)"
                    @change="toggleDraftValue('scenes', option.id)"
                  />
                  <span>{{ option.label }}</span>
                </label>
              </fieldset>

              <fieldset>
                <legend>风格</legend>
                <label v-for="option in catalogOptions.styles" :key="option.id">
                  <input
                    type="checkbox"
                    :checked="draft.styles.includes(option.id)"
                    @change="toggleDraftValue('styles', option.id)"
                  />
                  <span>{{ option.label }}</span>
                </label>
              </fieldset>

              <fieldset>
                <legend>材质</legend>
                <label v-for="option in catalogOptions.materials" :key="option.id">
                  <input
                    type="checkbox"
                    :checked="draft.materials.includes(option.id)"
                    @change="toggleDraftValue('materials', option.id)"
                  />
                  <span>{{ option.label }}</span>
                </label>
              </fieldset>

              <fieldset>
                <legend>价格</legend>
                <label v-for="option in catalogOptions.priceRanges" :key="option.id">
                  <input v-model="draft.price" type="radio" :value="option.id" />
                  <span>{{ option.label }}</span>
                </label>
              </fieldset>

              <fieldset>
                <legend>家具尺度</legend>
                <label v-for="option in catalogOptions.sizes" :key="option.id">
                  <input v-model="draft.size" type="radio" :value="option.id" />
                  <span>{{ option.label }}</span>
                </label>
              </fieldset>
            </div>

            <footer>
              <button type="button" @click="clearFilters">清空</button>
              <button class="storefront-button" type="button" @click="applyFilters">
                应用筛选
              </button>
            </footer>
          </aside>
        </div>
      </Transition>

      <Transition name="drawer">
        <div v-if="compareOpen" class="drawer-layer" @click.self="compareOpen = false">
          <aside class="compare-drawer" role="dialog" aria-modal="true" aria-labelledby="compare-title">
            <header>
              <div>
                <p class="storefront-eyebrow">COMPARE</p>
                <h2 id="compare-title">商品对比</h2>
              </div>
              <button type="button" aria-label="关闭对比" @click="compareOpen = false">
                <X :size="22" :stroke-width="1.5" />
              </button>
            </header>

            <div v-if="compareProducts.length" class="compare-list">
              <article v-for="product in compareProducts" :key="product.id">
                <img
                  v-image-state
                  :src="product.imageSmall"
                  :alt="product.alt"
                  loading="lazy"
                />
                <div>
                  <h3>{{ product.name }}</h3>
                  <p>{{ product.subtitle }}</p>
                  <dl>
                    <div><dt>空间</dt><dd>{{ product.sceneName }}</dd></div>
                    <div><dt>材质</dt><dd>{{ product.materials.join('、') }}</dd></div>
                    <div><dt>尺寸</dt><dd>{{ product.dimensions.width }} × {{ product.dimensions.depth }} × {{ product.dimensions.height }} cm</dd></div>
                  </dl>
                  <RouterLink :to="`/products/${product.id}`">
                    查看详情
                    <ArrowUpRight :size="16" :stroke-width="1.5" />
                  </RouterLink>
                </div>
                <button type="button" @click="removeCompareProduct(product.id)">移除</button>
              </article>
            </div>

            <div v-else class="compare-empty">
              <p>还没有加入对比的商品。</p>
              <button class="storefront-button" type="button" @click="compareOpen = false">
                继续浏览
              </button>
            </div>

            <footer v-if="compareProducts.length">
              <button type="button" @click="compareProducts = []">清空对比</button>
            </footer>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.product-list-page {
  background: var(--store-sand);
}

.list-hero {
  padding-block: 54px 48px;
}

.list-breadcrumb {
  display: flex;
  gap: 10px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.list-breadcrumb a {
  color: inherit;
  text-decoration: none;
}

.list-heading {
  display: grid;
  grid-template-columns: minmax(480px, 1fr) minmax(300px, 0.42fr);
  gap: 80px;
  align-items: end;
  margin-top: 54px;
}

.list-heading .storefront-title {
  margin-top: 22px;
}

.list-heading > .storefront-copy {
  max-width: 450px;
  margin: 0 0 5px;
}

.catalog-search {
  display: grid;
  grid-template-columns: minmax(240px, 0.45fr) minmax(480px, 1fr);
  gap: 50px;
  align-items: center;
  margin-top: 54px;
  padding-top: 24px;
  border-top: 1px solid var(--store-line);
}

.catalog-search > label {
  color: var(--store-ink-soft);
  font-size: 12px;
}

.catalog-search > div {
  display: grid;
  grid-template-columns: 1fr auto;
  border-bottom: 1px solid var(--store-ink);
}

.catalog-search input {
  min-height: 46px;
  padding: 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 16px;
  outline: 0;
}

.catalog-search input::placeholder {
  color: #66594d;
  opacity: 1;
}

.catalog-search button {
  padding: 0 8px;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.catalog-content {
  padding-bottom: 130px;
}

.product-list-page.has-compare-bar .catalog-content {
  padding-bottom: 220px;
}

.catalog-toolbar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-block: 18px;
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
}

.catalog-toolbar-left {
  display: flex;
  align-items: center;
  gap: 22px;
}

.filter-trigger,
.sort-control > button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.filter-trigger > span {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  border-radius: 50%;
  font-size: 10px;
}

.catalog-count {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.sort-control {
  position: relative;
}

.sort-menu {
  position: absolute;
  z-index: 20;
  top: calc(100% + 10px);
  right: 0;
  width: 210px;
  padding: 8px;
  background: var(--store-porcelain);
  border: 1px solid var(--store-line);
  box-shadow: 0 18px 42px rgb(45 35 24 / 10%);
}

.sort-menu button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 11px 12px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.sort-menu button:hover,
.sort-menu button.is-active {
  color: var(--store-ink);
  background: rgb(122 86 61 / 7%);
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 18px;
}

.active-filters button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 32px;
  padding: 0 11px;
  color: var(--store-ink);
  background: rgb(251 248 244 / 82%);
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.active-filters button.clear-all {
  color: var(--store-walnut);
  background: transparent;
  border-color: transparent;
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 56px 18px;
  padding-top: 42px;
}

.catalog-empty {
  display: grid;
  justify-items: center;
  max-width: 620px;
  margin: 100px auto 0;
  text-align: center;
}

.catalog-empty h2 {
  margin: 20px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 48px;
  font-weight: 500;
}

.catalog-empty > p:not(.storefront-eyebrow) {
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
}

.catalog-empty .storefront-button {
  margin-top: 30px;
}

.compare-bar {
  position: fixed;
  z-index: 40;
  right: 28px;
  bottom: 24px;
  left: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  padding: 14px 18px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 94%);
  backdrop-filter: blur(14px);
  pointer-events: none;
}

.compare-bar span {
  color: rgb(251 248 244 / 64%);
  font-size: 10px;
  letter-spacing: 0.1em;
}

.compare-bar p {
  max-width: 900px;
  overflow: hidden;
  margin: 4px 0 0;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.compare-bar > button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  color: var(--store-porcelain);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  pointer-events: auto;
}

.drawer-layer {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  background: rgb(45 35 24 / 34%);
}

.filter-drawer,
.compare-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(520px, 100vw);
  max-width: 100vw;
  height: 100dvh;
  color: var(--store-ink);
  background: var(--store-porcelain);
}

.compare-drawer {
  width: min(720px, 100vw);
}

.filter-drawer > header,
.compare-drawer > header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 28px 30px 22px;
  border-bottom: 1px solid var(--store-line);
}

.filter-drawer h2,
.compare-drawer h2 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  font-weight: 500;
}

.filter-drawer header > button,
.compare-drawer header > button {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.filter-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 10px 30px 30px;
}

.filter-scroll fieldset {
  margin: 0;
  padding: 26px 0;
  border: 0;
  border-bottom: 1px solid var(--store-line);
}

.filter-scroll legend {
  margin-bottom: 16px;
  font-size: 13px;
  font-weight: 600;
}

.filter-scroll label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  cursor: pointer;
}

.filter-scroll input {
  width: 16px;
  height: 16px;
  accent-color: var(--store-walnut);
}

.filter-drawer > footer {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 18px;
  padding: 18px 30px calc(18px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--store-line);
}

.filter-drawer > footer > button:first-child {
  padding: 0 12px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.compare-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 30px 30px;
}

.compare-list article {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr) auto;
  gap: 20px;
  padding: 22px 0;
  border-bottom: 1px solid var(--store-line);
}

.compare-list img {
  width: 130px;
  height: 150px;
  object-fit: cover;
}

.compare-list h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 24px;
  font-weight: 500;
}

.compare-list p {
  margin: 7px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.compare-list dl {
  display: grid;
  gap: 8px;
  margin: 18px 0 0;
}

.compare-list dl div {
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: 8px;
  font-size: 11px;
}

.compare-list dt {
  color: var(--store-ink-soft);
}

.compare-list dd {
  margin: 0;
}

.compare-list a {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 16px;
  color: var(--store-ink);
  font-size: 11px;
  text-decoration: none;
}

.compare-list article > button {
  align-self: start;
  padding: 0;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.compare-empty {
  display: grid;
  flex: 1;
  place-items: center;
  align-content: center;
  gap: 22px;
  color: var(--store-ink-soft);
  font-size: 13px;
}

.compare-drawer > footer {
  padding: 18px 30px;
  border-top: 1px solid var(--store-line);
}

.compare-drawer > footer button {
  padding: 0;
  color: var(--store-walnut);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.sort-menu-enter-active,
.sort-menu-leave-active {
  transition:
    opacity 160ms ease,
    transform 180ms ease;
}

.sort-menu-enter-from,
.sort-menu-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 240ms ease;
}

.drawer-enter-active .filter-drawer,
.drawer-enter-active .compare-drawer,
.drawer-leave-active .filter-drawer,
.drawer-leave-active .compare-drawer {
  transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .filter-drawer,
.drawer-enter-from .compare-drawer,
.drawer-leave-to .filter-drawer,
.drawer-leave-to .compare-drawer {
  transform: translateX(100%);
}

.compare-bar-enter-active,
.compare-bar-leave-active {
  transition:
    opacity 200ms ease,
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.compare-bar-enter-from,
.compare-bar-leave-to {
  opacity: 0;
  transform: translateY(16px);
}

@media (max-width: 1180px) {
  .list-heading {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .catalog-search {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .list-hero {
    padding-block: 36px 34px;
  }

  .list-heading {
    margin-top: 38px;
  }

  .catalog-search {
    margin-top: 38px;
  }

  .catalog-toolbar {
    align-items: flex-start;
  }

  .catalog-toolbar-left {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .catalog-grid {
    grid-template-columns: 1fr;
    gap: 46px;
    padding-top: 32px;
  }

  .compare-bar {
    right: 12px;
    bottom: 12px;
    left: 12px;
  }

  .compare-bar p {
    max-width: 210px;
  }

  .filter-drawer > header,
  .compare-drawer > header {
    padding: 22px 20px 18px;
  }

  .filter-scroll,
  .compare-list {
    padding-inline: 20px;
  }

  .filter-drawer > footer {
    padding-inline: 20px;
  }

  .compare-list article {
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 14px;
  }

  .compare-list img {
    width: 96px;
    height: 120px;
  }

  .compare-list article > button {
    grid-column: 2;
  }
}
</style>
