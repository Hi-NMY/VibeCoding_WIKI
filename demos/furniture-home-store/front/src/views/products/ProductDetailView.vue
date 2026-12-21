<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Columns3,
  Heart,
  Image,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Star,
  X,
} from '@lucide/vue'
import ProductCard from '@/components/commerce/ProductCard.vue'
import {
  listFavoriteProducts,
  toggleFavoriteProduct,
  visitProduct,
} from '@/api/account/preferences'
import { getConsumerProductDetail, listConsumerProducts } from '@/api/catalog/products'
import { getProductReviewSummary, listProductReviews } from '@/api/commerce/reviews'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/store/modules/commerce'
import { formatPrice } from '@/data/catalog'
import {
  normalizeProduct,
  normalizeProductDetail,
  resolveMediaUrl,
} from '@/lib/catalog-presenter'
import { toggleCompareProduct } from '@/lib/product-compare'

const route = useRoute()
const router = useRouter()
const pageRoot = ref(null)
const selectedImageIndex = ref(0)
const selectedSpecValues = reactive({})
const quantity = ref(1)
const galleryLoaded = ref(false)
const previewOpen = ref(false)
const sizeOpen = ref(false)
const previewCloseButton = ref(null)
const sizeCloseButton = ref(null)
const reviewFilter = ref('all')
const reviews = ref([])
const reviewSummary = ref(null)
const reviewPageNum = ref(1)
const reviewPageSize = 5
const reviewTotal = ref(0)
const reviewLoading = ref(false)
const reviewError = ref('')
const sizeResult = ref(null)
const loading = ref(true)
const loadError = ref('')
const addingToCart = ref(false)
const recommendations = ref([])
const { showToast } = useToast()
const commerce = useCommerceStore()

useReveal(pageRoot)

const emptyProduct = () => ({
  id: '',
  name: '正在加载',
  subtitle: '',
  summary: '',
  story: '',
  categoryId: '',
  categoryName: '',
  style: '',
  sceneId: '',
  sceneName: '',
  sceneNames: [],
  materials: [],
  price: 0,
  stock: 0,
  sales: 0,
  rating: 0,
  reviewCount: 0,
  dimensions: { width: 0, depth: 0, height: 0 },
  gallery: [],
  specs: [],
  skus: [],
  careArticles: [],
  image: '',
  imageSmall: '',
  alt: '',
})
const product = ref(emptyProduct())
const gallery = computed(() =>
  product.value.gallery?.length
    ? product.value.gallery
    : [{ src: product.value.image, small: product.value.imageSmall, alt: product.value.alt }],
)
const currentImage = computed(() => gallery.value[selectedImageIndex.value] || gallery.value[0])

const selectedSku = computed(() => {
  if (!product.value.skus.length) return null
  if (!product.value.specs.length) return product.value.skus[0]
  return product.value.skus.find((sku) =>
    product.value.specs.every((spec) => {
      const selectedValue = selectedSpecValues[spec.id]
      if (!selectedValue) return false
      return sku.specValues.some(
        (value) =>
          String(value.specId) === String(spec.id) &&
          String(value.specValueId) === String(selectedValue),
      )
    }),
  )
})
const displayPrice = computed(() => selectedSku.value?.price ?? product.value.price)
const currentStock = computed(() => selectedSku.value?.stock ?? product.value.stock)
const currentDimensions = computed(() => ({
  width: selectedSku.value?.width || product.value.dimensions.width,
  depth: selectedSku.value?.length || product.value.dimensions.depth,
  height: selectedSku.value?.height || product.value.dimensions.height,
}))

const averageRating = computed(() => Number(reviewSummary.value?.averageRating || 0))

function reviewRequestParams(pageNum) {
  const params = {
    productId: product.value.id,
    pageNum,
    pageSize: reviewPageSize,
    sortBy: 'latest',
  }
  if (reviewFilter.value === 'five') params.rating = 5
  if (reviewFilter.value === 'four') params.rating = 4
  if (reviewFilter.value === 'images') params.hasImages = true
  return params
}

async function loadReviewSummary() {
  reviewSummary.value = await getProductReviewSummary(product.value.id)
}

async function loadProductReviews({ reset = false } = {}) {
  if (reviewLoading.value || !product.value.id) return
  if (reset) {
    reviewPageNum.value = 1
    reviews.value = []
  }
  reviewLoading.value = true
  reviewError.value = ''
  try {
    const result = await listProductReviews(reviewRequestParams(reviewPageNum.value))
    const content = (result.content || []).map((review) => ({
      ...review,
      imageUrls: (review.imageUrls || []).map((imageUrl) => resolveMediaUrl(imageUrl)),
    }))
    reviews.value = reset ? content : [...reviews.value, ...content]
    reviewTotal.value = Number(result.totalSize || 0)
  } catch (error) {
    reviewError.value = error?.message || '评价加载失败'
  } finally {
    reviewLoading.value = false
  }
}

function changeReviewFilter(filter) {
  if (reviewFilter.value === filter) return
  reviewFilter.value = filter
  loadProductReviews({ reset: true })
}

function loadMoreReviews() {
  if (reviews.value.length >= reviewTotal.value) return
  reviewPageNum.value += 1
  loadProductReviews()
}

function formatReviewDate(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

const sizeForm = reactive({
  roomLength: '',
  roomWidth: '',
  doorWidth: '',
  doorHeight: '',
  elevatorWidth: '',
  elevatorDepth: '',
})

const sizeErrors = reactive({
  roomLength: '',
  roomWidth: '',
  doorWidth: '',
  doorHeight: '',
  elevatorWidth: '',
  elevatorDepth: '',
})

async function loadProduct(productId) {
  loading.value = true
  loadError.value = ''
  try {
    const detail = await getConsumerProductDetail(productId)
    product.value = normalizeProductDetail(detail)
    selectedImageIndex.value = 0
    Object.keys(selectedSpecValues).forEach((key) => delete selectedSpecValues[key])
    product.value.specs.forEach((spec) => {
      selectedSpecValues[spec.id] = spec.values[0]?.id || ''
    })
    quantity.value = 1
    galleryLoaded.value = false
    sizeResult.value = null

    reviewFilter.value = 'all'
    reviewSummary.value = null
    reviewTotal.value = 0
    reviews.value = []
    const [recommendationResult, favoriteResult, summaryResult, reviewResult] =
      await Promise.allSettled([
      listConsumerProducts({
        pageNum: 1,
        pageSize: 20,
        categoryId: product.value.categoryId,
        sortBy: 'default',
      }),
      commerce.isLoggedIn ? listFavoriteProducts() : Promise.resolve([]),
      loadReviewSummary(),
      loadProductReviews({ reset: true }),
    ])
    if (recommendationResult.status === 'fulfilled') {
      recommendations.value = (recommendationResult.value.content || [])
        .map(normalizeProduct)
        .filter((item) => item.id !== product.value.id)
        .slice(0, 3)
    }
    if (favoriteResult.status === 'fulfilled') {
      const ids = (favoriteResult.value || []).map((item) => String(item.productId))
      commerce.replaceFavoriteIds(ids)
    }
    if (summaryResult.status === 'rejected' && !reviewError.value) {
      reviewError.value = summaryResult.reason?.message || '评价汇总加载失败'
    }
    if (reviewResult.status === 'rejected' && !reviewError.value) {
      reviewError.value = reviewResult.reason?.message || '评价加载失败'
    }
    if (commerce.isLoggedIn) {
      visitProduct(product.value.id).catch(() => {})
    }
  } catch (error) {
    loadError.value = error?.message || '商品详情加载失败'
  } finally {
    loading.value = false
  }
}

watch(() => route.params.productId, loadProduct, { immediate: true })

watch(
  () => [previewOpen.value, sizeOpen.value],
  ([previewIsOpen, sizeIsOpen]) => {
    document.body.style.overflow = previewIsOpen || sizeIsOpen ? 'hidden' : ''
    if (previewIsOpen) nextTick(() => previewCloseButton.value?.focus())
    if (sizeIsOpen) nextTick(() => sizeCloseButton.value?.focus())
  },
)

function changeQuantity(delta) {
  quantity.value = Math.max(1, Math.min(currentStock.value || 1, quantity.value + delta))
}

async function handleAddToCart() {
  if (!selectedSku.value || currentStock.value <= 0) {
    showToast('当前款式暂不可购买')
    return
  }
  if (!commerce.isLoggedIn) {
    router.push({
      path: '/login',
      query: { redirect: route.fullPath },
    })
    return
  }
  if (addingToCart.value) return
  addingToCart.value = true
  try {
    await commerce.addToCart({
      skuId: selectedSku.value.id,
      quantity: quantity.value,
    })
    showToast(`已加入购物袋：${product.value.name}`)
  } catch (error) {
    showToast(error?.message || '加入购物袋失败')
  } finally {
    addingToCart.value = false
  }
}

async function handleFavorite() {
  if (!commerce.isLoggedIn) {
    showToast('请先登录后再收藏商品')
    return
  }
  try {
    const result = await toggleFavoriteProduct(product.value.id)
    commerce.setFavoriteState(product.value.id, result.favorited)
    showToast(result.favorited ? '已加入收藏' : '已取消收藏')
  } catch (error) {
    showToast(error?.message || '收藏操作失败')
  }
}

function handleCompare(target = product.value) {
  const item = target && target.id ? target : product.value
  try {
    const result = toggleCompareProduct(item)
    showToast(result.added ? `已加入对比：${item.name}` : `已移出对比：${item.name}`)
  } catch (error) {
    showToast(error?.message || '对比操作失败')
  }
}

function openPreview(index = selectedImageIndex.value) {
  selectedImageIndex.value = index
  previewOpen.value = true
}

function selectGalleryImage(index) {
  selectedImageIndex.value = index
  galleryLoaded.value = false
}

function movePreview(direction) {
  const next = selectedImageIndex.value + direction
  if (next < 0) selectedImageIndex.value = gallery.value.length - 1
  else if (next >= gallery.value.length) selectedImageIndex.value = 0
  else selectedImageIndex.value = next
  galleryLoaded.value = false
}

function openSizeCheck() {
  sizeOpen.value = true
  sizeResult.value = null
}

function validateSizeForm() {
  Object.keys(sizeErrors).forEach((key) => {
    sizeErrors[key] = ''
  })
  const requiredFields = [
    ['roomLength', '请输入摆放空间长度'],
    ['roomWidth', '请输入摆放空间宽度'],
  ]
  requiredFields.forEach(([field, message]) => {
    if (!Number(sizeForm[field]) || Number(sizeForm[field]) <= 0) sizeErrors[field] = message
  })
  const optionalPairs = [
    ['doorWidth', 'doorHeight', '门洞尺寸需同时填写'],
    ['elevatorWidth', 'elevatorDepth', '电梯尺寸需同时填写'],
  ]
  optionalPairs.forEach(([first, second, message]) => {
    const hasFirst = Boolean(sizeForm[first])
    const hasSecond = Boolean(sizeForm[second])
    if (hasFirst !== hasSecond) {
      if (hasFirst) sizeErrors[second] = message
      else sizeErrors[first] = message
    }
    if (
      (hasFirst && Number(sizeForm[first]) <= 0) ||
      (hasSecond && Number(sizeForm[second]) <= 0)
    ) {
      sizeErrors[first] = '尺寸必须大于 0'
    }
  })
  return Object.values(sizeErrors).every((message) => !message)
}

function runSizeCheck() {
  if (!validateSizeForm()) return

  const roomLength = Number(sizeForm.roomLength)
  const roomWidth = Number(sizeForm.roomWidth)
  const furnitureWidth = currentDimensions.value.width
  const furnitureDepth = currentDimensions.value.depth
  const furnitureHeight = currentDimensions.value.height

  const fitsRoom =
    (furnitureWidth <= roomLength && furnitureDepth <= roomWidth) ||
    (furnitureWidth <= roomWidth && furnitureDepth <= roomLength)
  const rotated = furnitureWidth > roomLength || furnitureDepth > roomWidth
  const reasons = []

  if (!fitsRoom) reasons.push('当前款式的平面尺寸超出摆放空间。')

  if (sizeForm.doorWidth && sizeForm.doorHeight) {
    const doorWidth = Number(sizeForm.doorWidth)
    const doorHeight = Number(sizeForm.doorHeight)
    const fitsDoor =
      Math.min(furnitureWidth, furnitureDepth) <= doorWidth && furnitureHeight <= doorHeight
    if (!fitsDoor) reasons.push('门洞宽度或高度可能不足以搬入，请现场复核。')
  }

  if (sizeForm.elevatorWidth && sizeForm.elevatorDepth) {
    const elevatorWidth = Number(sizeForm.elevatorWidth)
    const elevatorDepth = Number(sizeForm.elevatorDepth)
    const fitsElevator =
      (furnitureWidth <= elevatorWidth && furnitureDepth <= elevatorDepth) ||
      (furnitureWidth <= elevatorDepth && furnitureDepth <= elevatorWidth)
    if (!fitsElevator) reasons.push('电梯轿厢尺寸可能不足，建议提前与送装团队确认。')
  }

  sizeResult.value = {
    fits: fitsRoom && !reasons.length,
    rotated,
    reasons: reasons.length ? reasons : ['当前输入尺寸下，商品可能适配摆放空间。'],
  }
}

function closeOverlays() {
  previewOpen.value = false
  sizeOpen.value = false
}

function handleKeydown(event) {
  if (event.key === 'Escape') closeOverlays()
  if (!previewOpen.value) return
  if (event.key === 'ArrowLeft') movePreview(-1)
  if (event.key === 'ArrowRight') movePreview(1)
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <div ref="pageRoot" class="storefront-page product-detail-page">
    <SiteHeader />

    <main class="storefront-main">
      <section v-if="loading" class="detail-state storefront-shell" aria-live="polite">
        <p class="storefront-eyebrow">LOADING</p>
        <h1>正在加载家具详情</h1>
        <p>正在读取款式、价格与当前库存。</p>
      </section>
      <section v-else-if="loadError" class="detail-state storefront-shell" role="alert">
        <p class="storefront-eyebrow">UNAVAILABLE</p>
        <h1>家具详情暂时无法访问</h1>
        <p>{{ loadError }}</p>
        <RouterLink class="storefront-button" to="/products">返回家具目录</RouterLink>
      </section>
      <template v-else>
        <div class="detail-breadcrumb storefront-shell reveal">
          <RouterLink to="/products">全部家具</RouterLink>
          <span>/</span>
          <RouterLink :to="`/products?scene=${product.sceneId}`">{{
            product.sceneName
          }}</RouterLink>
          <span>/</span>
          <span>{{ product.name }}</span>
        </div>

        <section class="product-overview storefront-shell">
          <div class="product-gallery reveal">
            <button
              class="gallery-main"
              type="button"
              :aria-label="`查看${product.name}大图`"
              @click="openPreview(selectedImageIndex)"
            >
              <img
                v-image-state
                :class="{ 'is-loaded': galleryLoaded }"
                :src="currentImage.src"
                :srcset="
                  currentImage.small && currentImage.small !== currentImage.src
                    ? `${currentImage.small} 960w, ${currentImage.src} 1600w`
                    : undefined
                "
                sizes="(max-width: 1080px) 100vw, 58vw"
                :alt="currentImage.alt"
                width="1600"
                height="900"
                fetchpriority="high"
                loading="eager"
                @load="galleryLoaded = true"
              />
              <span class="gallery-hint">
                <Image :size="17" :stroke-width="1.5" />
                查看大图
              </span>
            </button>
            <div v-if="gallery.length > 1" class="gallery-thumbs" aria-label="商品图片">
              <button
                v-for="(image, index) in gallery"
                :key="`${image.small}-${index}`"
                type="button"
                :class="{ 'is-active': selectedImageIndex === index }"
                :aria-label="`查看第 ${index + 1} 张图片`"
                @click="selectGalleryImage(index)"
              >
                <img
                  v-image-state
                  :src="image.small"
                  :alt="image.alt"
                  loading="lazy"
                />
              </button>
            </div>
          </div>

          <div class="product-purchase reveal">
            <p class="storefront-eyebrow">{{ product.sceneName }} / {{ product.categoryName }}</p>
            <h1>{{ product.name }}</h1>
            <p class="product-subtitle">{{ product.subtitle }}</p>
            <div class="product-rating">
              <span v-if="averageRating">
                <Star :size="15" fill="currentColor" :stroke-width="1.2" />
                {{ averageRating.toFixed(1) }}
              </span>
              <span v-else>暂无公开评分</span>
              <a href="#reviews">{{ reviewSummary?.totalCount || 0 }} 条评价</a>
              <span>累计售出 {{ product.sales }}</span>
            </div>
            <p class="product-price">{{ formatPrice(displayPrice) }}</p>
            <p class="product-summary">{{ product.summary }}</p>

            <div v-for="spec in product.specs" :key="spec.id" class="sku-group">
              <div class="sku-heading">
                <span>{{ spec.name }}</span>
                <small>
                  {{
                    spec.values.find(
                      (value) => String(value.id) === String(selectedSpecValues[spec.id]),
                    )?.name
                  }}
                </small>
              </div>
              <div class="sku-options">
                <button
                  v-for="value in spec.values"
                  :key="value.id"
                  type="button"
                  :class="{
                    'is-active': String(selectedSpecValues[spec.id]) === String(value.id),
                  }"
                  @click="selectedSpecValues[spec.id] = value.id"
                >
                  {{ value.name }}
                </button>
              </div>
            </div>

            <button class="size-check-entry" type="button" @click="openSizeCheck">
              <Ruler :size="17" :stroke-width="1.5" />
              尺寸适配判断
              <ArrowUpRight :size="16" :stroke-width="1.5" />
            </button>

            <div class="purchase-row">
              <div class="quantity-stepper" aria-label="购买数量">
                <button type="button" aria-label="减少数量" @click="changeQuantity(-1)">
                  <Minus :size="16" />
                </button>
                <span>{{ quantity }}</span>
                <button type="button" aria-label="增加数量" @click="changeQuantity(1)">
                  <Plus :size="16" />
                </button>
              </div>
              <button
                class="storefront-button add-cart"
                type="button"
                :disabled="!selectedSku || currentStock <= 0 || addingToCart"
                @click="handleAddToCart"
              >
                <ShoppingBag :size="17" :stroke-width="1.5" />
                {{ addingToCart ? '正在加入…' : '加入购物袋' }}
              </button>
            </div>

            <div class="secondary-actions">
              <button
                type="button"
                :class="{ 'is-active': commerce.favoriteIds.includes(product.id) }"
                @click="handleFavorite"
              >
                <Heart
                  :size="17"
                  :stroke-width="1.5"
                  :fill="commerce.favoriteIds.includes(product.id) ? 'currentColor' : 'none'"
                />
                {{ commerce.favoriteIds.includes(product.id) ? '已收藏' : '收藏' }}
              </button>
              <button type="button" @click="handleCompare(product)">
                <Columns3 :size="17" :stroke-width="1.5" />
                加入对比
              </button>
            </div>

            <div class="product-notes">
              <div>
                <span>当前库存</span>
                <p>{{ currentStock }} 件可售</p>
              </div>
              <div>
                <span>材质</span>
                <p>{{ product.materials.join('、') }}</p>
              </div>
              <div>
                <span>尺寸</span>
                <p>
                  {{ currentDimensions.width }} × {{ currentDimensions.depth }} ×
                  {{ currentDimensions.height }} cm
                </p>
              </div>
              <div>
                <span>配送</span>
                <p>普通配送 / 送装一体，可在结算时选择</p>
              </div>
            </div>
          </div>
        </section>

        <section class="product-story storefront-shell reveal">
          <div>
            <p class="storefront-eyebrow">MATERIAL &amp; FORM</p>
            <h2>让材质保留自己的纹理，<br />也让身体找到恰当的支撑。</h2>
          </div>
          <div>
            <p>{{ product.story }}</p>
            <dl>
              <div>
                <dt>主风格</dt>
                <dd>{{ product.style }}</dd>
              </div>
              <div>
                <dt>适用场景</dt>
                <dd>{{ product.sceneName }}</dd>
              </div>
              <div>
                <dt>养护建议</dt>
                <dd>避免长时间暴晒，使用柔软干布清洁表面。</dd>
              </div>
            </dl>
          </div>
        </section>

        <section v-if="product.careArticles.length" class="care-links storefront-shell reveal">
          <div class="care-links-heading">
            <p class="storefront-eyebrow">CARE / 关联养护</p>
            <h2>理解材质，才能长久使用</h2>
          </div>
          <div class="care-link-list">
            <RouterLink
              v-for="article in product.careArticles"
              :key="article.id"
              :to="`/care-guides/${article.id}`"


            >
              <span>{{ article.category }}</span>
              <h3>{{ article.title }}</h3>
              <small>{{ article.readingTime }}</small>
              <ArrowUpRight :size="18" :stroke-width="1.4" />
            </RouterLink>
          </div>
        </section>

        <section v-if="recommendations.length" class="recommendations storefront-shell">
          <div class="section-row-heading reveal">
            <div>
              <p class="storefront-eyebrow">YOU MAY ALSO LIKE</p>
              <h2>同类家具推荐</h2>
            </div>
            <RouterLink class="storefront-text-link" :to="`/products?scene=${product.sceneId}`">
              查看全部
              <ArrowRight :size="17" :stroke-width="1.5" />
            </RouterLink>
          </div>
          <div class="recommendation-grid">
            <ProductCard
              v-for="item in recommendations"
              :key="item.id"
              :product="item"
              compact
              @favorite="handleFavorite"
              @compare="handleCompare"
            />
          </div>
        </section>

        <section id="reviews" class="review-section storefront-shell">
          <div class="review-summary reveal">
            <p class="storefront-eyebrow">REVIEWS / 公开评价</p>
            <h2>{{ averageRating.toFixed(1) }}</h2>
            <div class="review-stars" aria-label="平均评分">
              <Star
                v-for="star in 5"
                :key="star"
                :size="18"
                :fill="star <= Math.round(averageRating) ? 'currentColor' : 'none'"
                :stroke-width="1.2"
              />
            </div>
            <p>基于 {{ reviewSummary?.totalCount || 0 }} 条公开评价</p>
          </div>

          <div class="review-content reveal">
            <div class="review-filters">
              <button
                v-for="option in [
                  { id: 'all', label: '全部' },
                  { id: 'five', label: '5 星' },
                  { id: 'four', label: '4 星' },
                  { id: 'images', label: '有图' },
                ]"
                :key="option.id"
                type="button"
                :class="{ 'is-active': reviewFilter === option.id }"
                @click="changeReviewFilter(option.id)"
              >
                {{ option.label }}
              </button>
            </div>
            <p v-if="reviewError" class="review-empty" role="alert">{{ reviewError }}</p>
            <article
              v-for="review in reviews"
              :key="review.reviewId"
              class="review-item"
            >
              <div>
                <strong>{{ review.displayName || '已购用户' }}</strong>
                <span>{{ formatReviewDate(review.createdAt) }}</span>
              </div>
              <div class="review-stars">
                <Star
                  v-for="star in 5"
                  :key="star"
                  :size="14"
                  :fill="star <= review.rating ? 'currentColor' : 'none'"
                  :stroke-width="1.2"
                />
              </div>
              <p>{{ review.content }}</p>
              <div v-if="review.imageUrls?.length" class="review-images">
                <img
                  v-for="(imageUrl, imageIndex) in review.imageUrls"
                  v-image-state
                  :key="`${review.reviewId}-${imageIndex}`"
                  :src="imageUrl"
                  :alt="`评价图片 ${imageIndex + 1}`"
                  loading="lazy"
                />
              </div>
            </article>
            <p v-if="reviewLoading" class="review-empty">正在加载评价…</p>
            <p v-else-if="!reviews.length && !reviewError" class="review-empty">
              当前筛选下没有评价。
            </p>
            <button
              v-if="reviews.length < reviewTotal && !reviewLoading"
              class="review-load-more"
              type="button"
              @click="loadMoreReviews"
            >
              加载更多评价
            </button>
          </div>
        </section>
      </template>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="previewOpen" class="modal-layer preview-layer" @click.self="previewOpen = false">
          <div class="preview-dialog" role="dialog" aria-modal="true" aria-label="商品图片预览">
            <button
              ref="previewCloseButton"
              class="modal-close"
              type="button"
              aria-label="关闭图片预览"
              @click="previewOpen = false"
            >
              <X :size="24" :stroke-width="1.4" />
            </button>
            <button
              class="preview-nav prev"
              type="button"
              aria-label="上一张"
              @click="movePreview(-1)"
            >
              <ArrowLeft :size="24" :stroke-width="1.4" />
            </button>
            <img
              v-image-state
              :class="{ 'is-loaded': galleryLoaded }"
              :src="currentImage.src"
              :alt="currentImage.alt"
              @load="galleryLoaded = true"
            />
            <button
              class="preview-nav next"
              type="button"
              aria-label="下一张"
              @click="movePreview(1)"
            >
              <ArrowRight :size="24" :stroke-width="1.4" />
            </button>
            <p>{{ selectedImageIndex + 1 }} / {{ gallery.length }}</p>
          </div>
        </div>
      </Transition>

      <Transition name="modal-fade">
        <div v-if="sizeOpen" class="modal-layer" @click.self="sizeOpen = false">
          <div
            class="size-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-dialog-title"
          >
            <header>
              <div>
                <p class="storefront-eyebrow">FIT CHECK</p>
                <h2 id="size-dialog-title">尺寸适配判断</h2>
              </div>
              <button
                ref="sizeCloseButton"
                type="button"
                aria-label="关闭尺寸适配"
                @click="sizeOpen = false"
              >
                <X :size="22" :stroke-width="1.4" />
              </button>
            </header>

            <form @submit.prevent="runSizeCheck">
              <div class="size-form-grid">
                <label>
                  <span>摆放空间长度（cm）</span>
                  <input v-model="sizeForm.roomLength" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.roomLength">{{ sizeErrors.roomLength }}</small>
                </label>
                <label>
                  <span>摆放空间宽度（cm）</span>
                  <input v-model="sizeForm.roomWidth" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.roomWidth">{{ sizeErrors.roomWidth }}</small>
                </label>
                <label>
                  <span>门洞宽度（选填）</span>
                  <input v-model="sizeForm.doorWidth" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.doorWidth">{{ sizeErrors.doorWidth }}</small>
                </label>
                <label>
                  <span>门洞高度（选填）</span>
                  <input v-model="sizeForm.doorHeight" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.doorHeight">{{ sizeErrors.doorHeight }}</small>
                </label>
                <label>
                  <span>电梯宽度（选填）</span>
                  <input v-model="sizeForm.elevatorWidth" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.elevatorWidth">{{ sizeErrors.elevatorWidth }}</small>
                </label>
                <label>
                  <span>电梯深度（选填）</span>
                  <input v-model="sizeForm.elevatorDepth" type="number" inputmode="decimal" />
                  <small v-if="sizeErrors.elevatorDepth">{{ sizeErrors.elevatorDepth }}</small>
                </label>
              </div>

              <div class="size-form-actions">
                <p>
                  当前款式：{{ currentDimensions.width }} × {{ currentDimensions.depth }} ×
                  {{ currentDimensions.height }} cm
                </p>
                <button class="storefront-button" type="submit">开始判断</button>
              </div>
            </form>

            <div v-if="sizeResult" class="size-result" :class="{ 'is-fit': sizeResult.fits }">
              <p>
                <Check v-if="sizeResult.fits" :size="18" :stroke-width="1.6" />
                <X v-else :size="18" :stroke-width="1.6" />
                {{ sizeResult.fits ? '可能适配' : '需要现场确认' }}
              </p>
              <ul>
                <li v-for="reason in sizeResult.reasons" :key="reason">{{ reason }}</li>
                <li v-if="sizeResult.rotated">判断时已尝试长宽旋转换算。</li>
              </ul>
            </div>

            <p class="size-disclaimer">
              结果仅供参考，不替代现场测量。楼梯转角、搬运路径和地面条件也可能影响安装。
            </p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.product-detail-page {
  background: linear-gradient(
    180deg,
    var(--store-sand) 0%,
    var(--store-porcelain) 54%,
    var(--store-sand) 100%
  );
}

.detail-state {
  display: grid;
  min-height: 58vh;
  align-content: center;
  justify-items: start;
  padding-block: 90px;
}

.detail-state h1 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(38px, 5vw, 68px);
  font-weight: 500;
}

.detail-state > p:not(.storefront-eyebrow) {
  margin: 16px 0 24px;
  color: var(--store-ink-soft);
  font-size: 14px;
}

.detail-breadcrumb {
  display: flex;
  gap: 10px;
  padding-block: 36px 24px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.detail-breadcrumb a {
  color: inherit;
  text-decoration: none;
}

.product-overview {
  display: grid;
  grid-template-columns: minmax(620px, 1.28fr) minmax(380px, 0.72fr);
  gap: 72px;
  align-items: start;
  padding-bottom: 110px;
}

.product-gallery {
  position: sticky;
  top: 106px;
}

.gallery-main {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1.32 / 1;
  padding: 0;
  overflow: hidden;
  background: #e7dfd6;
  border: 0;
  cursor: zoom-in;
}

.gallery-main img,
.preview-dialog img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 300ms ease;
}

.gallery-main img.is-loaded,
.preview-dialog img.is-loaded {
  opacity: 1;
}

.gallery-hint {
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 10px;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 66%);
  font-size: 10px;
  letter-spacing: 0.06em;
  backdrop-filter: blur(8px);
}

.gallery-thumbs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 10px;
}

.gallery-thumbs button {
  aspect-ratio: 4 / 3;
  padding: 0;
  overflow: hidden;
  background: #e7dfd6;
  border: 1px solid transparent;
  cursor: pointer;
  opacity: 0.62;
  transition:
    opacity 180ms ease,
    border-color 180ms ease;
}

.gallery-thumbs button.is-active,
.gallery-thumbs button:hover {
  opacity: 1;
  border-color: var(--store-walnut);
}

.gallery-thumbs img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-purchase {
  padding-top: 12px;
}

.product-purchase h1 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 60px;
  font-weight: 500;
  line-height: 1.08;
}

.product-subtitle {
  margin: 14px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
}

.product-rating {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-top: 22px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.product-rating span,
.product-rating a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: inherit;
  text-decoration: none;
}

.product-rating span:first-child {
  color: var(--store-walnut);
}

.product-price {
  margin: 28px 0 0;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.03em;
}

.product-summary {
  margin: 22px 0 0;
  color: var(--store-ink-soft);
  font-size: 14px;
  line-height: 1.8;
}

.sku-group {
  margin-top: 28px;
}

.sku-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--store-line);
}

.sku-heading span {
  font-size: 12px;
  font-weight: 600;
}

.sku-heading small {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.sku-options {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 14px;
}

.sku-options button {
  min-height: 38px;
  padding: 0 14px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.sku-options button.is-active {
  color: var(--store-porcelain);
  background: var(--store-ink);
  border-color: var(--store-ink);
}

.size-check-entry {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 22px;
  padding: 0 0 7px;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--store-ink);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.purchase-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  margin-top: 30px;
}

.quantity-stepper {
  display: grid;
  grid-template-columns: 38px 42px 38px;
  align-items: center;
  min-height: 48px;
  border: 1px solid var(--store-line);
}

.quantity-stepper button {
  display: grid;
  place-items: center;
  height: 100%;
  padding: 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  cursor: pointer;
}

.quantity-stepper span {
  text-align: center;
  font-size: 13px;
}

.add-cart {
  min-height: 48px;
}

.secondary-actions {
  display: flex;
  gap: 24px;
  margin-top: 16px;
}

.secondary-actions button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.product-notes {
  margin-top: 32px;
  border-top: 1px solid var(--store-line);
}

.product-notes > div {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  gap: 16px;
  padding: 15px 0;
  border-bottom: 1px solid var(--store-line);
  font-size: 11px;
}

.product-notes span {
  color: var(--store-ink-soft);
}

.product-notes p {
  margin: 0;
}

.product-story {
  display: grid;
  grid-template-columns: minmax(420px, 1fr) minmax(380px, 0.82fr);
  gap: 90px;
  padding-block: 110px;
  border-top: 1px solid var(--store-line);
}

.product-story h2 {
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 54px;
  font-weight: 500;
  line-height: 1.15;
}

.product-story > div:last-child > p {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 15px;
  line-height: 1.9;
}

.product-story dl {
  margin: 38px 0 0;
  border-top: 1px solid var(--store-line);
}

.product-story dl > div {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 20px;
  padding: 16px 0;
  border-bottom: 1px solid var(--store-line);
  font-size: 12px;
}

.product-story dt {
  color: var(--store-ink-soft);
}

.product-story dd {
  margin: 0;
}

.care-links {
  display: grid;
  grid-template-columns: minmax(320px, 0.72fr) minmax(480px, 1.28fr);
  gap: 90px;
  padding-block: 96px;
  background: linear-gradient(180deg, transparent 0%, rgb(251 248 244 / 72%) 18%, transparent 100%);
}

.care-links-heading h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 42px;
  font-weight: 500;
}

.care-link-list {
  border-top: 1px solid var(--store-line);
}

.care-link-list a {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) auto auto;
  gap: 16px;
  align-items: center;
  padding: 22px 0;
  color: var(--store-ink);
  border-bottom: 1px solid var(--store-line);
  text-decoration: none;
}

.care-link-list span,
.care-link-list small {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.care-link-list h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 22px;
  font-weight: 500;
}

.recommendations {
  padding-block: 100px;
}

.section-row-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 30px;
}

.section-row-heading h2 {
  margin: 16px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 46px;
  font-weight: 500;
}

.recommendation-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-top: 44px;
}

.review-section {
  display: grid;
  grid-template-columns: minmax(260px, 0.52fr) minmax(520px, 1.48fr);
  gap: 90px;
  padding-block: 100px 130px;
  border-top: 1px solid var(--store-line);
}

.review-summary h2 {
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 78px;
  font-weight: 500;
  line-height: 1;
}

.review-stars {
  display: flex;
  gap: 3px;
  margin-top: 12px;
  color: var(--store-walnut);
}

.review-summary > p:last-child {
  margin: 12px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.review-filters {
  display: flex;
  gap: 8px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--store-line);
}

.review-filters button {
  min-height: 32px;
  padding: 0 12px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.review-filters button.is-active {
  color: var(--store-porcelain);
  background: var(--store-ink);
  border-color: var(--store-ink);
}

.review-item {
  padding: 24px 0;
  border-bottom: 1px solid var(--store-line);
}

.review-item > div:first-child {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.review-item strong {
  font-size: 13px;
}

.review-item > div:first-child span {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.review-item p {
  margin: 12px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.8;
}

.review-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.review-images img {
  width: 72px;
  height: 72px;
  object-fit: cover;
  background: var(--store-sand);
}

.review-load-more {
  margin-top: 24px;
  padding: 10px 0;
  color: var(--store-ink);
  background: transparent;
  border: 0;
  border-bottom: 1px solid currentColor;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.review-empty {
  padding: 30px 0;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.modal-layer {
  position: fixed;
  z-index: 110;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(45 35 24 / 58%);
  backdrop-filter: blur(8px);
}

.preview-layer {
  padding: 0;
  background: rgb(20 16 12 / 92%);
}

.preview-dialog {
  position: relative;
  width: min(1500px, calc(100vw - 120px));
  height: min(88vh, 1000px);
}

.preview-dialog img {
  object-fit: contain;
}

.preview-dialog > p {
  position: absolute;
  bottom: 18px;
  left: 50%;
  margin: 0;
  color: rgb(251 248 244 / 76%);
  font-size: 11px;
  transform: translateX(-50%);
}

.modal-close,
.preview-nav {
  position: absolute;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  padding: 0;
  color: var(--store-porcelain);
  background: rgb(45 35 24 / 48%);
  border: 0;
  cursor: pointer;
}

.modal-close {
  top: 0;
  right: -60px;
}

.preview-nav {
  top: 50%;
  transform: translateY(-50%);
}

.preview-nav.prev {
  left: -60px;
}

.preview-nav.next {
  right: -60px;
}

.size-dialog {
  width: min(760px, 100%);
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  color: var(--store-ink);
  background: var(--store-porcelain);
}

.size-dialog > header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 26px 30px 20px;
  border-bottom: 1px solid var(--store-line);
}

.size-dialog h2 {
  margin: 10px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 36px;
  font-weight: 500;
}

.size-dialog header > button {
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

.size-dialog form {
  padding: 26px 30px 22px;
}

.size-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.size-form-grid label {
  display: grid;
  gap: 8px;
}

.size-form-grid label > span {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.size-form-grid input {
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  color: var(--store-ink);
  background: transparent;
  border: 1px solid var(--store-line);
  font: inherit;
  font-size: 13px;
}

.size-form-grid small {
  color: #9c3936;
  font-size: 10px;
}

.size-form-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 24px;
}

.size-form-actions p {
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.size-result {
  margin: 0 30px;
  padding: 20px;
  background: rgb(156 57 54 / 7%);
  border-left: 2px solid #9c3936;
}

.size-result.is-fit {
  background: rgb(63 106 85 / 7%);
  border-left-color: var(--store-moss);
}

.size-result > p {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.size-result ul {
  margin: 12px 0 0;
  padding-left: 18px;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.8;
}

.size-disclaimer {
  margin: 20px 30px 28px;
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.7;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 200ms ease;
}

.modal-fade-enter-active .size-dialog,
.modal-fade-leave-active .size-dialog {
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .size-dialog,
.modal-fade-leave-to .size-dialog {
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 1180px) {
  .product-overview {
    grid-template-columns: 1fr;
  }

  .product-gallery {
    position: relative;
    top: auto;
  }

  .product-story,
  .care-links,
  .review-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .detail-breadcrumb {
    padding-block: 24px 18px;
  }

  .product-overview {
    gap: 40px;
    padding-bottom: 74px;
  }

  .product-purchase h1 {
    font-size: 46px;
  }

  .purchase-row {
    grid-template-columns: 1fr;
  }

  .quantity-stepper {
    justify-self: start;
  }

  .product-story {
    gap: 38px;
    padding-block: 74px;
  }

  .product-story h2 {
    font-size: 40px;
  }

  .care-links {
    gap: 36px;
    padding-block: 68px;
  }

  .care-links-heading h2 {
    font-size: 34px;
  }

  .care-link-list a {
    grid-template-columns: 70px minmax(0, 1fr) auto;
  }

  .care-link-list a svg {
    display: none;
  }

  .recommendations {
    padding-block: 72px;
  }

  .section-row-heading h2 {
    font-size: 38px;
  }

  .recommendation-grid {
    grid-template-columns: 1fr;
  }

  .review-section {
    gap: 42px;
    padding-block: 74px 96px;
  }

  .review-summary h2 {
    font-size: 64px;
  }

  .review-filters {
    flex-wrap: wrap;
  }

  .preview-dialog {
    width: calc(100vw - 24px);
    height: 78vh;
  }

  .modal-close {
    top: -52px;
    right: 0;
  }

  .preview-nav.prev {
    left: 8px;
  }

  .preview-nav.next {
    right: 8px;
  }

  .size-dialog > header,
  .size-dialog form {
    padding-inline: 20px;
  }

  .size-form-grid {
    grid-template-columns: 1fr;
  }

  .size-form-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .size-result {
    margin-inline: 20px;
  }

  .size-disclaimer {
    margin-inline: 20px;
  }
}
</style>
