<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Bell,
  Check,
  ChevronLeft,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import ProductCard from '@/components/catalog/ProductCard.vue'
import {
  getCatalogFilters,
  getCatalogProduct,
  getSimilarProducts,
} from '@/api/catalog/products'
import { getProductReviews } from '@/api/catalog/reviews'
import {
  addFavorite,
  cancelFavorite,
  getFavoriteStatus,
} from '@/api/notification/favorites'
import {
  cancelStockAlert,
  getStockAlerts,
  subscribeStockAlert,
} from '@/api/notification/stock-alerts'
import { addCartItem } from '@/api/trade/cart'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/store/modules/auth'
import { formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const route = useRoute()
const router = useRouter()
const { showToast } = useToast()
const authStore = useAuthStore()

const remoteProduct = ref(null)
const remoteSimilar = ref([])
const product = computed(() => remoteProduct.value)
const loading = ref(true)
const loadError = ref('')
const selectedVariantId = ref('')
const quantity = ref(1)
const favorite = ref(false)
const favoriteBusy = ref(false)
const stockAlertBusy = ref(false)
const addBusy = ref(false)
const stockAlerts = ref([])
const reviews = ref([])
const reviewSummary = ref({
  averageRating: '0.0',
  reviewCount: 0,
  total: 0,
})
const activeTab = ref('description')

watch(
  product,
  (value) => {
    selectedVariantId.value = value?.variants[0]?.id || ''
    quantity.value = 1
    favorite.value = false
    stockAlerts.value = []
    reviews.value = []
    reviewSummary.value = { averageRating: '0.0', reviewCount: 0, total: 0 }
    activeTab.value = 'description'
  },
  { immediate: true },
)

const selectedVariant = computed(
  () =>
    product.value?.variants.find((variant) => variant.id === selectedVariantId.value) ||
    product.value?.variants[0],
)

const inStock = computed(() => (selectedVariant.value?.stock || 0) > 0)

const activeStockAlert = computed(() =>
  stockAlerts.value.find(
    (alert) =>
      String(alert.skuId) === String(selectedVariant.value?.id) &&
      Number(alert.status) === 1,
  ),
)

const stockAlert = computed(() => Boolean(activeStockAlert.value))

const similarProducts = computed(() => remoteSimilar.value)

const detailTabs = [
  { id: 'description', label: '商品说明' },
  { id: 'care', label: '清洁保养' },
  { id: 'warning', label: '安全提示' },
]

function chooseVariant(variant) {
  selectedVariantId.value = variant.id
  quantity.value = 1
}

function changeQuantity(delta) {
  if (!selectedVariant.value) return
  quantity.value = Math.max(
    1,
    Math.min(selectedVariant.value.stock || 1, quantity.value + delta),
  )
}

async function addToBag() {
  if (!requireAuthentication()) return
  if (!inStock.value) {
    await toggleStockAlert()
    return
  }
  if (addBusy.value) return
  addBusy.value = true
  try {
    await addCartItem({
      skuId: selectedVariant.value.id,
      quantity: quantity.value,
    })
    window.dispatchEvent(new CustomEvent('pet-toy-store:cart-updated'))
    showToast(`${product.value.name} · ${selectedVariant.value.label} 已加入玩具袋`, 'success')
  } catch (error) {
    showToast(error?.message || '加入玩具袋失败')
  } finally {
    addBusy.value = false
  }
}

async function buyNow() {
  if (!requireAuthentication() || !inStock.value || addBusy.value) return
  addBusy.value = true
  try {
    await addCartItem({
      skuId: selectedVariant.value.id,
      quantity: quantity.value,
    })
    window.dispatchEvent(new CustomEvent('pet-toy-store:cart-updated'))
    await router.push('/checkout')
  } catch (error) {
    showToast(error?.message || '立即购买失败')
  } finally {
    addBusy.value = false
  }
}

function requireAuthentication() {
  if (authStore.isAuthenticated) return true
  router.push({ path: '/login', query: { redirect: route.fullPath } })
  return false
}

async function toggleFavorite() {
  if (!requireAuthentication() || favoriteBusy.value) return
  favoriteBusy.value = true
  try {
    const result = favorite.value
      ? await cancelFavorite(product.value.id)
      : await addFavorite(product.value.id)
    favorite.value = Boolean(result.favorite)
    showToast(
      favorite.value ? '已收藏这件玩具' : '已取消收藏',
      favorite.value ? 'success' : 'default',
    )
  } catch {
    showToast('收藏状态更新失败，请稍后重试')
  } finally {
    favoriteBusy.value = false
  }
}

async function toggleStockAlert() {
  if (!requireAuthentication() || stockAlertBusy.value || !selectedVariant.value) return
  stockAlertBusy.value = true
  try {
    if (activeStockAlert.value) {
      await cancelStockAlert(activeStockAlert.value.id)
      stockAlerts.value = stockAlerts.value.filter(
        (alert) => alert.id !== activeStockAlert.value.id,
      )
      showToast('已取消到货提醒')
    } else {
      const alert = await subscribeStockAlert(selectedVariant.value.id)
      stockAlerts.value = [
        ...stockAlerts.value.filter((item) => item.id !== alert.id),
        alert,
      ]
      showToast('到货后会第一时间通知你', 'success')
    }
  } catch {
    showToast('到货提醒操作失败，请稍后重试')
  } finally {
    stockAlertBusy.value = false
  }
}

async function loadUserProductState() {
  if (!authStore.isAuthenticated || !product.value) {
    favorite.value = false
    stockAlerts.value = []
    return
  }
  const [favoriteResult, alertsResult] = await Promise.allSettled([
    getFavoriteStatus(product.value.id),
    getStockAlerts(),
  ])
  if (favoriteResult.status === 'fulfilled') {
    favorite.value = Boolean(favoriteResult.value.favorite)
  }
  if (alertsResult.status === 'fulfilled') {
    stockAlerts.value = alertsResult.value || []
  }
}

const petTypeLabels = { 1: '猫', 2: '狗', 3: '仓鼠', 4: '兔', 5: '鸟' }

function mapProduct(item, filters) {
  const tags = item.tagIds
    .map((id) => filters.tags.find((tag) => tag.id === id))
    .filter(Boolean)
  const variants = item.skus.map((sku) => ({
    id: sku.id,
    label: sku.specValues.map((selection) => selection.valueName).join(' / '),
    price: Number(sku.price),
    stock: sku.stock,
    image: resolveProductImage(item.productName, sku.imageUrl || item.mainImageUrl),
  }))
  return {
    id: item.id,
    name: item.productName,
    category: item.categoryName,
    description: item.subtitle || item.detailText || '',
    detailText: item.detailText || item.subtitle || '',
    detailTitle: item.subtitle || `关于${item.productName}`,
    care: item.detailText || '请根据商品材质和标签说明进行清洁，完全晾干后再交给宠物。',
    image: resolveProductImage(
      item.productName,
      item.mainImageUrl || variants[0]?.image,
    ),
    tag: tags[0]?.tagName || '本周精选',
    petTypes: item.petTypes.map((value) => petTypeLabels[value]),
    materials: tags.filter((tag) => tag.tagType === 4).map((tag) => tag.tagName),
    sizes: tags.filter((tag) => tag.tagType === 1).map((tag) => tag.tagName),
    ages: tags.filter((tag) => tag.tagType === 2).map((tag) => tag.tagName),
    interactions: tags.filter((tag) => tag.tagType === 5).map((tag) => tag.tagName),
    sales: item.netSalesCount,
    rating: null,
    reviews: 0,
    price: variants[0]?.price || 0,
    originalPrice: variants[0]?.price || 0,
    variants,
  }
}

async function loadProduct() {
  loading.value = true
  loadError.value = ''
  remoteProduct.value = null
  remoteSimilar.value = []
  try {
    const [detail, filters, similar] = await Promise.all([
      getCatalogProduct(route.params.productId),
      getCatalogFilters(),
      getSimilarProducts(route.params.productId),
    ])
    remoteProduct.value = mapProduct(detail, filters)
    remoteSimilar.value = similar.map((item) => mapProduct(item, filters))
    await loadUserProductState()
    await loadReviews()
  } catch (error) {
    remoteProduct.value = null
    remoteSimilar.value = []
    loadError.value = error?.message || ''
  } finally {
    loading.value = false
  }
}

async function loadReviews() {
  try {
    const result = await getProductReviews(route.params.productId, {
      page: 1,
      pageSize: 6,
    })
    reviews.value = result.records || []
    reviewSummary.value = {
      averageRating: Number(result.averageRating || 0).toFixed(1),
      reviewCount: Number(result.reviewCount || 0),
      total: Number(result.total || 0),
    }
  } catch {
    reviews.value = []
    reviewSummary.value = { averageRating: '0.0', reviewCount: 0, total: 0 }
  }
}

function reviewStars(rating) {
  return '★'.repeat(Number(rating || 0)) + '☆'.repeat(5 - Number(rating || 0))
}

onMounted(loadProduct)
watch(() => route.params.productId, loadProduct)
</script>

<template>
  <div class="detail-page">
    <AppHeader />

    <main v-if="loading" class="detail-loading">
      <RefreshCw :size="28" class="spinning" aria-hidden="true" />
      <p>正在打开这件玩具…</p>
    </main>

    <main v-else-if="product" class="detail-main">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/products">
          <ChevronLeft :size="16" aria-hidden="true" />
          返回发现好物
        </RouterLink>
        <span>/</span>
        <span>{{ product.category }}</span>
      </nav>

      <section class="product-hero">
        <div class="product-visual">
          <div class="product-image-frame">
            <img :src="product.image" :alt="product.name" />
            <span class="image-badge">{{ product.tag }}</span>
            <span class="image-index">01 / 01</span>
          </div>
          <div class="visual-notes">
            <span><ShieldCheck :size="17" aria-hidden="true" />安全材质说明</span>
            <span><RotateCcw :size="17" aria-hidden="true" />支持售后申请</span>
            <span><Truck :size="17" aria-hidden="true" />快递或门店自提</span>
          </div>
        </div>

        <div class="product-summary">
          <div class="summary-topline">
            <span>{{ product.category }}</span>
            <button
              type="button"
              :class="{ active: favorite }"
              :aria-pressed="favorite"
              :disabled="favoriteBusy"
              @click="toggleFavorite"
            >
              <Heart :size="17" :fill="favorite ? 'currentColor' : 'none'" aria-hidden="true" />
              {{ favoriteBusy ? '处理中' : favorite ? '已收藏' : '收藏' }}
            </button>
          </div>
          <h1>{{ product.name }}</h1>
          <p class="product-description">{{ product.description }}</p>

          <div class="tag-row">
            <span v-for="petType in product.petTypes" :key="petType">{{ petType }}适配</span>
            <span v-for="material in product.materials.slice(0, 2)" :key="material">{{ material }}</span>
          </div>

          <div class="price-line">
            <strong>{{ formatMoney(selectedVariant.price) }}</strong>
            <span v-if="product.originalPrice > product.price">
              {{ formatMoney(product.originalPrice) }}
            </span>
            <small>已售 {{ product.sales }} 件</small>
          </div>

          <div class="rating-line">
            <span>
              <Star :size="16" fill="currentColor" aria-hidden="true" />
              {{ reviewSummary.reviewCount ? reviewSummary.averageRating : '暂无评分' }}
            </span>
            <span>{{ reviewSummary.reviewCount }} 条真实评价</span>
            <span>{{ reviewSummary.reviewCount >= 10 ? '已有真实玩后反馈' : '期待你的第一条反馈' }}</span>
          </div>

          <section class="variant-section">
            <header>
              <h2>选择规格</h2>
              <span>{{ selectedVariant.label }}</span>
            </header>
            <div class="variant-options">
              <button
                v-for="variant in product.variants"
                :key="variant.id"
                type="button"
                :class="{ active: selectedVariantId === variant.id, 'sold-out': variant.stock === 0 }"
                @click="chooseVariant(variant)"
              >
                <strong>{{ variant.label }}</strong>
                <small>{{
                  variant.stock
                    ? variant.stock <= 5
                      ? `仅剩 ${variant.stock} 件`
                      : '现货'
                    : '暂时缺货'
                }}</small>
                <Check v-if="selectedVariantId === variant.id" :size="15" aria-hidden="true" />
              </button>
            </div>
          </section>

          <section class="purchase-row">
            <div class="quantity-stepper">
              <button type="button" aria-label="减少数量" :disabled="quantity <= 1" @click="changeQuantity(-1)">
                <Minus :size="16" aria-hidden="true" />
              </button>
              <span>{{ quantity }}</span>
              <button
                type="button"
                aria-label="增加数量"
                :disabled="quantity >= selectedVariant.stock"
                @click="changeQuantity(1)"
              >
                <Plus :size="16" aria-hidden="true" />
              </button>
            </div>
            <button
              class="add-button"
              type="button"
              :disabled="!inStock || addBusy"
              @click="addToBag"
            >
              <ShoppingBag :size="18" aria-hidden="true" />
              {{ addBusy ? '处理中' : inStock ? '加入玩具袋' : '暂时缺货' }}
            </button>
            <button class="buy-button" type="button" :disabled="!inStock || addBusy" @click="buyNow">
              {{ addBusy ? '处理中' : '立即购买' }}
            </button>
          </section>

          <button
            v-if="!inStock"
            class="alert-button"
            type="button"
            :class="{ active: stockAlert }"
            :aria-pressed="stockAlert"
            :disabled="stockAlertBusy"
            @click="toggleStockAlert"
          >
            <Bell :size="17" aria-hidden="true" />
            {{
              stockAlertBusy
                ? '处理中'
                : stockAlert
                  ? '已订阅补货提醒'
                  : '到货时提醒我'
            }}
          </button>

          <dl class="service-facts">
            <div>
              <dt>材质</dt>
              <dd>{{ product.materials.join(' · ') }}</dd>
            </div>
            <div>
              <dt>适合</dt>
              <dd>{{ product.sizes.join(' / ') }}体型</dd>
            </div>
            <div>
              <dt>玩法</dt>
              <dd>{{ product.interactions.join(' · ') }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="product-story">
        <div class="story-heading">
          <p class="section-kicker">WHY THIS TOY</p>
          <h2>{{ product.detailTitle }}</h2>
          <p>{{ product.detailText }}</p>
        </div>
        <div class="story-media">
          <img :src="product.image" :alt="`${product.name}材质细节`" />
          <span>STUDY IT<br />BEFORE BUYING</span>
        </div>
      </section>

      <section class="detail-tabs-section">
        <div class="tab-list" role="tablist" aria-label="商品信息">
          <button
            v-for="tab in detailTabs"
            :id="`tab-${tab.id}`"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
        <div class="tab-content">
          <template v-if="activeTab === 'description'">
            <h3>从它的习惯出发</h3>
            <p>
              {{ product.description }} 我们不建议只用外观判断玩具是否合适，体型、嘴感和日常玩法才决定它会不会被长期使用。
            </p>
            <div class="fact-grid">
              <span><b>适用宠物</b>{{ product.petTypes.join(' / ') }}</span>
              <span><b>体型等级</b>{{ product.sizes.join(' / ') }}</span>
              <span><b>年龄段</b>{{ product.ages.join(' / ') }}</span>
              <span><b>互动方式</b>{{ product.interactions.join(' / ') }}</span>
            </div>
          </template>
          <template v-else-if="activeTab === 'care'">
            <h3>清洁与保养</h3>
            <p>{{ product.care }} 清洁前请再次检查缝线、发声组件和填充状态。没有完全晾干的玩具不要交还给宠物。</p>
          </template>
          <template v-else>
            <h3>陪它玩，也要看着它玩</h3>
            <p>
              玩具不能被所有宠物以同样强度使用。出现破口、掉絮、绳结松动或零件外露时，请立即停止使用并更换。
            </p>
          </template>
        </div>
      </section>

      <section class="reviews-section">
        <header>
          <div>
            <p class="section-kicker">REAL PLAY NOTES</p>
            <h2>玩过之后，大家这样说。</h2>
          </div>
          <div class="review-score">
            <strong>{{ reviewSummary.reviewCount ? reviewSummary.averageRating : '—' }}</strong>
            <span>
              <Star :size="15" fill="currentColor" aria-hidden="true" />
              {{ reviewSummary.reviewCount }} 条评价
            </span>
          </div>
        </header>
        <div v-if="reviews.length" class="review-grid">
          <article v-for="review in reviews" :key="review.id">
            <span>{{ reviewStars(review.rating) }}</span>
            <h3>“{{ review.content }}”</h3>
            <div v-if="review.imageUrls?.length" class="review-images">
              <img
                v-for="image in review.imageUrls"
                :key="image"
                :src="image"
                alt="用户评价图片"
                loading="lazy"
              />
            </div>
            <small>{{ review.userName }} · {{ review.createdAt }}</small>
          </article>
        </div>
        <div v-else class="review-empty">
          <Star :size="24" aria-hidden="true" />
          <p>还没有体验分享。收到玩具后，欢迎回来聊聊它喜不喜欢。</p>
        </div>
      </section>

      <section v-if="similarProducts.length" class="similar-section">
        <header>
          <div>
            <p class="section-kicker">YOU MAY ALSO LIKE</p>
            <h2>同类玩具，再比较一下。</h2>
          </div>
          <RouterLink to="/products">返回全部商品 →</RouterLink>
        </header>
        <div class="similar-grid">
          <ProductCard
            v-for="item in similarProducts"
            :key="item.id"
            :product="item"
            compact
          />
        </div>
      </section>
    </main>

    <main v-else class="missing-product">
      <span>404</span>
      <h1>没有找到这件玩具</h1>
      <p>{{ loadError || '商品可能已经下架，或链接不完整。' }}</p>
      <RouterLink to="/products">返回发现好物</RouterLink>
    </main>
  </div>
</template>

<style scoped>
.detail-page {
  background: var(--canvas);
  min-height: 100vh;
}

.detail-main {
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 28px var(--page-gutter) 110px;
}

.detail-loading {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  min-height: calc(100svh - 86px);
}

.detail-loading p {
  color: var(--muted-ink);
  font-size: 13px;
  margin: 0;
}

.spinning {
  animation: detail-spin 0.9s linear infinite;
  color: var(--coral-ink);
}

@keyframes detail-spin {
  to {
    transform: rotate(360deg);
  }
}

.breadcrumb {
  align-items: center;
  color: var(--muted-ink);
  display: flex;
  font-size: 12px;
  gap: 10px;
  margin-bottom: 26px;
}

.breadcrumb a {
  align-items: center;
  color: var(--ink);
  display: inline-flex;
  font-weight: 800;
  gap: 4px;
  text-decoration: none;
}

.product-hero {
  align-items: start;
  display: grid;
  gap: clamp(46px, 6vw, 120px);
  grid-template-columns: minmax(0, 1.08fr) minmax(420px, 0.92fr);
}

.product-image-frame {
  background: #fffdf8;
  border-radius: 26px;
  height: min(59vw, 860px);
  max-height: 860px;
  min-height: 580px;
  overflow: hidden;
  position: relative;
}

.product-image-frame img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.image-badge,
.image-index {
  position: absolute;
  top: 24px;
}

.image-badge {
  background: var(--sun);
  border-radius: 7px;
  font-size: 12px;
  font-weight: 900;
  left: 24px;
  padding: 9px 13px;
}

.image-index {
  background: var(--ink);
  border-radius: 999px;
  color: #fff;
  font-size: 11px;
  font-weight: 900;
  padding: 9px 12px;
  right: 24px;
}

.visual-notes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  padding: 18px 4px 0;
}

.visual-notes span {
  align-items: center;
  color: var(--muted-ink);
  display: inline-flex;
  font-size: 12px;
  gap: 7px;
}

.product-summary {
  padding-top: clamp(10px, 3vw, 52px);
}

.summary-topline {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.summary-topline > span {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 2.4px;
}

.summary-topline button {
  align-items: center;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  gap: 7px;
  padding: 9px 13px;
}

.summary-topline button.active {
  border-color: var(--coral);
  color: var(--coral-ink);
}

.summary-topline button:disabled {
  cursor: wait;
  opacity: 0.58;
}

.product-summary h1 {
  font-size: clamp(58px, 4.7vw, 104px);
  letter-spacing: clamp(-6px, -0.32vw, -3px);
  line-height: 1.02;
  margin: 18px 0 0;
}

.product-description {
  color: var(--muted-ink);
  font-size: 16px;
  line-height: 1.8;
  margin: 22px 0 0;
  max-width: 660px;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
}

.tag-row span {
  background: #fffdf8;
  border-radius: 999px;
  color: var(--muted-ink);
  font-size: 12px;
  padding: 8px 12px;
}

.price-line {
  align-items: baseline;
  display: flex;
  gap: 12px;
  margin-top: 32px;
}

.price-line strong {
  color: var(--coral-ink);
  font-size: clamp(40px, 3vw, 58px);
  line-height: 1;
}

.price-line > span {
  color: var(--muted-ink);
  font-size: 17px;
  text-decoration: line-through;
}

.price-line small {
  color: var(--muted-ink);
  font-size: 12px;
  margin-left: auto;
}

.rating-line {
  align-items: center;
  color: #46545e;
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 16px;
  margin-top: 13px;
}

.rating-line > span {
  color: #3f4d57;
}

.rating-line span:first-child {
  align-items: center;
  color: #6f5317;
  display: inline-flex;
  font-weight: 900;
  gap: 4px;
}

.variant-section {
  border-top: 1px solid var(--line);
  margin-top: 30px;
  padding-top: 24px;
}

.variant-section header {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.variant-section h2 {
  font-size: 15px;
  margin: 0;
}

.variant-section header span {
  color: var(--muted-ink);
  font-size: 12px;
}

.variant-options {
  display: grid;
  gap: 9px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 14px;
}

.variant-options button {
  align-items: flex-start;
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  gap: 4px;
  min-height: 70px;
  padding: 12px;
  position: relative;
  text-align: left;
}

.variant-options button.active {
  border-color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink);
}

.variant-options button.sold-out {
  background: rgba(255, 253, 248, 0.55);
}

.variant-options strong {
  font-size: 13px;
}

.variant-options small {
  color: var(--muted-ink);
  font-size: 11px;
}

.variant-options svg {
  color: var(--coral-ink);
  position: absolute;
  right: 9px;
  top: 9px;
}

.purchase-row {
  display: grid;
  gap: 10px;
  grid-template-columns: auto 1fr 1fr;
  margin-top: 24px;
}

.quantity-stepper {
  align-items: center;
  background: #fffdf8;
  border-radius: 9px;
  display: grid;
  grid-template-columns: 36px 38px 36px;
  min-height: 50px;
}

.quantity-stepper button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 44px;
  justify-content: center;
}

.quantity-stepper button:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.quantity-stepper span {
  font-size: 14px;
  font-weight: 900;
  text-align: center;
}

.add-button,
.buy-button {
  align-items: center;
  border: 0;
  border-radius: 9px;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: 900;
  gap: 8px;
  justify-content: center;
  min-height: 50px;
  padding: 0 16px;
}

.add-button {
  background: var(--ink);
  color: #fff;
}

.buy-button {
  background: var(--sun);
  color: var(--ink);
}

.add-button:disabled,
.buy-button:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.alert-button {
  align-items: center;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  gap: 7px;
  margin-top: 10px;
  padding: 10px 13px;
}

.alert-button:disabled {
  cursor: default;
  opacity: 0.65;
}

.alert-button.active {
  border-color: var(--mint);
  color: #2f6f67;
}

.service-facts {
  border-top: 1px solid var(--line);
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, 1fr);
  margin: 28px 0 0;
  padding-top: 22px;
}

.service-facts div {
  min-width: 0;
}

.service-facts dt {
  color: var(--muted-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
  margin-bottom: 6px;
}

.service-facts dd {
  font-size: 12px;
  line-height: 1.55;
  margin: 0;
}

.product-story {
  align-items: center;
  display: grid;
  gap: clamp(50px, 7vw, 140px);
  grid-template-columns: 0.85fr 1.15fr;
  padding: clamp(100px, 9vw, 170px) 0 40px;
}

.section-kicker {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 15px;
}

.story-heading h2 {
  font-size: clamp(42px, 3.5vw, 74px);
  letter-spacing: -3px;
  line-height: 1.18;
  margin: 0;
}

.story-heading > p:last-child {
  color: var(--muted-ink);
  font-size: 16px;
  line-height: 1.85;
  margin: 24px 0 0;
}

.story-media {
  border-radius: 24px;
  height: 560px;
  overflow: hidden;
  position: relative;
}

.story-media img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.story-media span {
  background: var(--sun);
  bottom: 26px;
  font-size: 15px;
  font-weight: 900;
  left: 26px;
  line-height: 1.35;
  padding: 13px 17px;
  position: absolute;
  transform: rotate(-3deg);
}

.detail-tabs-section {
  background: #fffdf8;
  border-radius: 20px;
  margin-top: 70px;
  padding: clamp(26px, 3vw, 52px);
}

.tab-list {
  border-bottom: 1px solid var(--line);
  display: flex;
  gap: 28px;
}

.tab-list button {
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  font-weight: 900;
  padding: 0 0 14px;
  position: relative;
}

.tab-list button.active {
  color: var(--ink);
}

.tab-list button.active::after {
  background: var(--coral);
  bottom: -1px;
  content: "";
  height: 3px;
  left: 0;
  position: absolute;
  right: 0;
}

.tab-content {
  max-width: 920px;
  padding-top: 28px;
}

.tab-content h3 {
  font-size: 22px;
  margin: 0 0 12px;
}

.tab-content p {
  color: var(--muted-ink);
  font-size: 14px;
  line-height: 1.85;
  margin: 0;
}

.fact-grid {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 30px;
}

.fact-grid span {
  background: var(--canvas);
  min-height: 92px;
  padding: 17px;
}

.fact-grid b {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  letter-spacing: 1px;
  margin-bottom: 9px;
}

.reviews-section,
.similar-section {
  padding-top: clamp(88px, 8vw, 140px);
}

.reviews-section > header,
.similar-section > header {
  align-items: end;
  display: flex;
  justify-content: space-between;
}

.reviews-section h2,
.similar-section h2 {
  font-size: clamp(38px, 3vw, 64px);
  letter-spacing: -2.5px;
  line-height: 1.15;
  margin: 0;
}

.review-score {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
}

.review-score strong {
  color: var(--coral-ink);
  font-size: 58px;
  line-height: 0.9;
}

.review-score span {
  align-items: center;
  color: #6f5317;
  display: inline-flex;
  font-size: 12px;
  gap: 4px;
  margin-top: 8px;
}

.review-grid {
  display: grid;
  gap: 20px;
  grid-template-columns: 1fr 1fr;
  margin-top: 32px;
}

.review-grid article {
  background: #fffdf8;
  border-radius: 18px;
  padding: 28px;
}

.review-grid article > span {
  color: #735000;
  letter-spacing: 4px;
}

.review-grid h3 {
  font-size: 24px;
  margin: 18px 0 10px;
}

.review-grid p {
  color: var(--muted-ink);
  font-size: 14px;
  line-height: 1.8;
  margin: 0;
}

.review-grid small {
  color: #46545e;
  display: block;
  font-size: 11px;
  margin-top: 22px;
}

.review-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.review-images img {
  aspect-ratio: 1;
  border-radius: 9px;
  height: 76px;
  object-fit: cover;
  width: 76px;
}

.review-empty {
  align-items: center;
  background: #fffdf8;
  border-radius: 18px;
  color: var(--muted-ink);
  display: flex;
  gap: 12px;
  margin-top: 32px;
  padding: 24px;
}

.review-empty svg {
  color: #8a6a20;
  flex-shrink: 0;
}

.review-empty p {
  font-size: 13px;
  line-height: 1.7;
  margin: 0;
}

.similar-section > header > a {
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  font-size: 13px;
  font-weight: 900;
  padding-bottom: 4px;
  text-decoration: none;
}

.similar-grid {
  display: grid;
  gap: 22px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 32px;
}

.missing-product {
  align-items: center;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 86px);
  padding: 100px 24px;
  text-align: center;
}

.missing-product > span {
  color: var(--sun);
  font-size: 110px;
  font-weight: 950;
  letter-spacing: -8px;
}

.missing-product h1 {
  font-size: 45px;
  margin: 0;
}

.missing-product p {
  color: var(--muted-ink);
  margin: 12px 0 24px;
}

.missing-product a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-weight: 900;
  padding: 14px 20px;
  text-decoration: none;
}

@media (max-width: 1100px) {
  .product-hero {
    gap: 42px;
    grid-template-columns: 1fr;
  }

  .product-image-frame {
    height: 680px;
  }

  .product-summary {
    padding-top: 0;
  }

  .product-story {
    grid-template-columns: 1fr;
  }

  .story-media {
    height: 480px;
  }

  .similar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .detail-main {
    padding: 20px 18px 72px;
  }

  .product-image-frame {
    border-radius: 20px;
    height: 420px;
    min-height: 0;
  }

  .image-badge {
    left: 15px;
    top: 15px;
  }

  .image-index {
    right: 15px;
    top: 15px;
  }

  .visual-notes {
    gap: 9px 16px;
  }

  .product-summary h1 {
    font-size: 54px;
    letter-spacing: -4px;
  }

  .variant-options {
    grid-template-columns: 1fr;
  }

  .purchase-row {
    grid-template-columns: auto 1fr;
  }

  .buy-button {
    grid-column: 1 / -1;
  }

  .service-facts {
    grid-template-columns: 1fr;
  }

  .product-story {
    padding-top: 84px;
  }

  .story-heading h2 {
    font-size: 42px;
    letter-spacing: -2px;
  }

  .story-media {
    height: 380px;
  }

  .detail-tabs-section {
    margin-top: 50px;
    padding: 22px 18px;
  }

  .tab-list {
    gap: 20px;
    overflow-x: auto;
  }

  .fact-grid,
  .review-grid,
  .similar-grid {
    grid-template-columns: 1fr;
  }

  .reviews-section > header,
  .similar-section > header {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .review-grid h3 {
    font-size: 21px;
  }
}
</style>
