<template>
  <div class="detail-page">
    <SiteHeader />

    <main>
      <section v-if="loadError" class="product-unavailable" role="status">
        <p class="section-kicker">PRODUCT UNAVAILABLE</p>
        <h1>{{ loadError }}</h1>
        <p>该商品可能已下架、被删除，或当前链接有误。</p>
        <router-link class="unavailable-action" to="/products">
          返回本季系列
          <ArrowUpRight :size="17" :stroke-width="1.6" />
        </router-link>
      </section>

      <template v-else>
        <nav class="breadcrumb" aria-label="面包屑">
          <router-link to="/">首页</router-link>
          <span>/</span>
          <router-link to="/products">本季系列</router-link>
          <span>/</span>
          <span>{{ product.name }}</span>
        </nav>

        <section class="product-stage" aria-labelledby="product-title">
          <div class="gallery-column">
            <div class="thumbnail-rail">
              <button
                v-for="(image, index) in gallery"
                :key="`${selectedColor.id}-${index}`"
                type="button"
                :class="{ active: activeImageIndex === index }"
                :aria-label="`查看第 ${index + 1} 张商品图`"
                @click="activeImageIndex = index"
              >
                <img :src="image" alt="" />
              </button>
            </div>

            <button
              class="main-image"
              type="button"
              aria-label="全屏查看商品图片"
              @click="openImagePreview"
            >
              <div class="image-loading" :class="{ hidden: mainImageLoaded }">
                <span></span>
                <small>正在加载</small>
              </div>
              <img
                :key="`${selectedColor.id}-${activeImageIndex}`"
                :src="gallery[activeImageIndex]"
                :alt="`${product.name} ${selectedColor.name} 商品图 ${activeImageIndex + 1}`"
                @load="mainImageLoaded = true"
                @error="mainImageFailed = true"
              />
              <span v-if="mainImageFailed" class="image-error">图片暂不可用</span>
              <span class="gallery-index">
                0{{ activeImageIndex + 1 }} / 0{{ gallery.length }}
              </span>
              <span class="expand-hint">
                <Maximize2 :size="16" :stroke-width="1.6" />
                查看大图
              </span>
            </button>
          </div>

          <aside class="purchase-panel">
            <p class="product-eyebrow">{{ product.sceneLabel }} / FORMAL EDIT 2026</p>
            <h1 id="product-title">{{ product.name }}</h1>
            <p class="product-summary">{{ product.story }}</p>

            <div class="price-line">
              <strong>{{ formatPrice(currentPrice) }}</strong>
              <span>含税 / 顺丰配送</span>
            </div>

            <div class="option-block">
              <div class="option-heading">
                <span>颜色</span>
                <small>{{ selectedColor.name }}</small>
              </div>
              <div class="color-options">
                <button
                  v-for="color in product.colors"
                  :key="color.id"
                  type="button"
                  :class="{ active: selectedColor.id === color.id }"
                  :aria-label="`选择${color.name}`"
                  :aria-pressed="selectedColor.id === color.id"
                  @click="selectColor(color)"
                >
                  <i :style="{ backgroundColor: color.value }"></i>
                  <span>{{ color.name }}</span>
                </button>
              </div>
            </div>

            <div class="option-block">
              <div class="option-heading">
                <span>{{ isOneSize ? '规格' : '尺码' }}</span>
                <button type="button" @click="openSizeAssistant">
                  <Ruler :size="15" :stroke-width="1.6" />
                  尺码助手
                </button>
              </div>
              <div class="size-options">
                <button
                  v-for="size in product.sizes"
                  :key="size"
                  type="button"
                  :class="{
                    active: selectedSize === size,
                    disabled: isSizeSoldOut(size),
                  }"
                  :aria-pressed="selectedSize === size"
                  @click="selectSize(size)"
                >
                  <span>{{ size.toLowerCase() === 'one' ? '均码' : size }}</span>
                  <small v-if="isSizeSoldOut(size)">售罄</small>
                </button>
              </div>
              <p v-if="selectedSize" class="stock-note">
                <span :class="{ low: currentStock <= 3 }"></span>
                {{
                  currentStock ? `现货 ${currentStock} 件，预计 24 小时内发出` : '当前尺码已售罄'
                }}
              </p>
            </div>

            <div class="purchase-actions">
              <button class="favorite-button" type="button" @click="toggleFavorite">
                <Heart :size="18" :stroke-width="1.6" :fill="favorited ? 'currentColor' : 'none'" />
                {{ favorited ? '已收藏' : '收藏' }}
              </button>
              <button
                class="add-cart-button"
                type="button"
                :disabled="addingToCart"
                @click="addToCart"
              >
                <ShoppingBag :size="18" :stroke-width="1.6" />
                {{
                  addingToCart
                    ? '正在加入'
                    : selectedSize && !currentStock
                      ? '当前尺码售罄'
                      : selectedSize
                        ? '加入购物袋'
                        : '请选择尺码'
                }}
              </button>
            </div>

            <div class="service-notes">
              <p><PackageCheck :size="16" :stroke-width="1.6" />免费配送与退换服务</p>
              <p><Store :size="16" :stroke-width="1.6" />标准成衣 / 非定制商品</p>
            </div>

            <div class="match-note">
              <span>MATCH</span>
              <div>
                <strong>{{ matchTitle }}</strong>
                <p>{{ matchText }}</p>
              </div>
              <router-link v-if="product.matchOutfitId" :to="`/outfits/${product.matchOutfitId}`">
                查看搭配
                <ArrowUpRight :size="15" :stroke-width="1.6" />
              </router-link>
            </div>
          </aside>
        </section>

        <section class="detail-information">
          <div class="detail-tabs" role="tablist" aria-label="商品详细信息">
            <button
              v-for="tab in detailTabs"
              :key="tab.value"
              type="button"
              role="tab"
              :aria-selected="activeDetailTab === tab.value"
              :class="{ active: activeDetailTab === tab.value }"
              @click="activeDetailTab = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>

          <div v-if="activeDetailTab === 'design'" class="editorial-information">
            <div>
              <p class="section-kicker">CUT & STRUCTURE</p>
              <h2>让结构与身体保持安静的关系。</h2>
              <p>{{ product.story }}</p>
            </div>
            <ul class="feature-list">
              <li v-for="(feature, index) in product.featureDetails" :key="feature.name">
                <span>0{{ index + 1 }}</span>
                <div>
                  <strong>{{ feature.name }}</strong>
                  <p>{{ feature.note }}</p>
                </div>
                <small v-if="feature.value">
                  {{ feature.sampleSize }}码参考 {{ feature.value }}{{ feature.unit }}
                </small>
              </li>
            </ul>
          </div>

          <div v-else-if="activeDetailTab === 'fabric'" class="fabric-information">
            <div class="fabric-visual">
              <img :src="gallery[1] ?? gallery[0]" alt="商品面料与细节" />
            </div>
            <div>
              <p class="section-kicker">FABRIC & CARE</p>
              <h2>{{ product.fabricLabel }}</h2>
              <dl>
                <div>
                  <dt>面料成分</dt>
                  <dd>{{ product.fabricComposition }}</dd>
                </div>
                <div>
                  <dt>版型</dt>
                  <dd>{{ product.fitLabel }}</dd>
                </div>
                <div>
                  <dt>洗护说明</dt>
                  <dd>{{ product.care }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div v-else id="size-guide" class="size-information" tabindex="-1">
            <div>
              <p class="section-kicker">SIZE GUIDE</p>
              <h2>{{ isOneSize ? '规格说明' : '结构化尺码表' }}</h2>
              <p>测量单位为厘米，手工测量允许 1–2 cm 误差。版型建议已结合商品结构和活动量。</p>
            </div>
            <div v-if="product.sizeTable.length" class="size-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>尺码</th>
                    <th>胸围</th>
                    <th>腰围</th>
                    <th>肩宽</th>
                    <th>衣长</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in product.sizeTable" :key="row.size">
                    <td>{{ row.size }}</td>
                    <td>{{ row.chest }}</td>
                    <td>{{ row.waist }}</td>
                    <td>{{ row.shoulder }}</td>
                    <td>{{ row.length }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="one-size-note">
              <span>ONE SIZE</span>
              <p>该商品为统一规格，可通过调节扣调整佩戴长度。</p>
            </div>
          </div>
        </section>

        <section class="reviews-section">
          <header>
            <div>
              <p class="section-kicker">WEARER FEEDBACK</p>
              <h2>穿着反馈</h2>
            </div>
            <div v-if="product.reviews.length" class="review-score">
              <strong>{{ averageRating }}</strong>
              <span>平均评分 / {{ product.reviews.length }} 条反馈</span>
            </div>
          </header>

          <div v-if="product.reviews.length" class="review-grid">
            <article v-for="review in product.reviews" :key="`${review.name}-${review.date}`">
              <div class="review-head">
                <span>{{ review.name }}</span>
                <small>{{ review.date }}</small>
              </div>
              <div class="review-stars" :aria-label="`${review.rating} 星`">
                <Star
                  v-for="index in 5"
                  :key="index"
                  :size="13"
                  :stroke-width="1.4"
                  :fill="index <= review.rating ? 'currentColor' : 'none'"
                />
              </div>
              <p>{{ review.content }}</p>
              <div class="review-meta">
                <span>购买尺码 {{ review.size }}</span>
                <span>{{ review.fit }}</span>
              </div>
            </article>
          </div>
          <div v-else class="review-empty">该商品暂时还没有穿着反馈。</div>
        </section>

        <section class="related-section">
          <header>
            <div>
              <p class="section-kicker">YOU MAY ALSO CONSIDER</p>
              <h2>相近选择</h2>
            </div>
            <router-link to="/products">
              浏览全部商品
              <ArrowUpRight :size="16" :stroke-width="1.6" />
            </router-link>
          </header>
          <div class="related-grid">
            <RelatedProductCard v-for="item in relatedProducts" :key="item.id" :product="item" />
          </div>
        </section>
      </template>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="sizeAssistantOpen" class="modal-layer" @keydown.esc="closeSizeAssistant">
          <button
            class="modal-backdrop"
            type="button"
            aria-label="关闭尺码助手"
            @click="closeSizeAssistant"
          ></button>
          <section
            class="size-assistant-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-assistant-title"
          >
            <header>
              <div>
                <p>FIT ASSISTANT / 选码参考</p>
                <h2 id="size-assistant-title">尺码助手</h2>
              </div>
              <button type="button" aria-label="关闭尺码助手" @click="closeSizeAssistant">
                <X :size="21" :stroke-width="1.6" />
              </button>
            </header>

            <div class="assistant-body">
              <div class="assistant-form">
                <label>
                  <span>身高 / cm</span>
                  <input v-model.number="assistantForm.height" type="number" inputmode="numeric" />
                </label>
                <label>
                  <span>体重 / kg</span>
                  <input v-model.number="assistantForm.weight" type="number" inputmode="numeric" />
                </label>
                <div class="preference-field">
                  <span>穿着偏好</span>
                  <div>
                    <button
                      v-for="preference in fitPreferences"
                      :key="preference.value"
                      type="button"
                      :class="{ active: assistantForm.preference === preference.value }"
                      @click="assistantForm.preference = preference.value"
                    >
                      {{ preference.label }}
                    </button>
                  </div>
                </div>
                <button class="assistant-action" type="button" @click="calculateRecommendation">
                  获取尺码建议
                </button>
              </div>

              <div class="assistant-result" aria-live="polite">
                <template v-if="recommendedSizes.length">
                  <p>根据你填写的信息，建议优先尝试</p>
                  <div class="recommendation-list">
                    <div
                      v-for="(suggestion, index) in recommendedSizes"
                      :key="suggestion.size"
                      :class="{ 'is-sold-out': suggestion.soldOut }"
                    >
                      <span>{{ index === 0 ? '主要建议' : '备选建议' }}</span>
                      <strong>{{ suggestion.size }}</strong>
                      <small :class="{ 'stock-warning': suggestion.soldOut }">
                        {{ suggestion.note }}
                      </small>
                    </div>
                  </div>
                  <p class="assistant-disclaimer">
                    推荐仅作参考，不会自动选择商品尺码。肩宽或胸围接近边界时建议选择较大一码。
                  </p>
                </template>
                <template v-else>
                  <p>填写身高、体重并选择偏好后获取建议。</p>
                  <span>无匹配时仍可查看上方结构化尺码表。</span>
                </template>
              </div>
            </div>
          </section>
        </div>
      </Transition>

      <Transition name="modal-fade">
        <div
          v-if="imagePreviewOpen"
          class="preview-layer"
          role="dialog"
          aria-modal="true"
          aria-label="商品图片全屏预览"
          @keydown.esc="closeImagePreview"
        >
          <button
            type="button"
            class="preview-backdrop"
            aria-label="关闭图片预览"
            @click="closeImagePreview"
          ></button>
          <div class="preview-toolbar">
            <span>{{ product.name }} / {{ selectedColor.name }}</span>
            <button type="button" aria-label="关闭图片预览" @click="closeImagePreview">
              <X :size="22" :stroke-width="1.5" />
            </button>
          </div>
          <button
            class="preview-arrow previous"
            type="button"
            aria-label="上一张图片"
            @click="changePreview(-1)"
          >
            <ChevronLeft :size="24" :stroke-width="1.5" />
          </button>
          <figure>
            <img :src="gallery[previewIndex]" :alt="`${product.name} 大图 ${previewIndex + 1}`" />
            <figcaption>0{{ previewIndex + 1 }} / 0{{ gallery.length }}</figcaption>
          </figure>
          <button
            class="preview-arrow next"
            type="button"
            aria-label="下一张图片"
            @click="changePreview(1)"
          >
            <ChevronRight :size="24" :stroke-width="1.5" />
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  PackageCheck,
  Ruler,
  ShoppingBag,
  Star,
  Store,
  X,
} from '@lucide/vue'

import RelatedProductCard from '@/components/catalog/RelatedProductCard.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import { getPublicProductDetail, getSimilarProducts } from '@/api/catalog/products'
import { getCustomerDictionaries } from '@/api/catalog/dictionaries'
import { getSceneOutfits } from '@/api/marketing/content'
import { getProductReviews } from '@/api/review/reviews'
import {
  addProductFavorite,
  getProductFavorites,
  removeProductFavorite,
} from '@/api/account/favorites'
import { getCustomerPreferences } from '@/api/account/preferences'
import { useAuthStore } from '@/store/modules/auth'
import { useCartStore } from '@/store/modules/cart'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const { showToast } = useToast()
const product = ref(emptyProduct())
const selectedColor = ref({ id: '', name: '', images: [] })
const selectedSize = ref('')
const activeImageIndex = ref(0)
const mainImageLoaded = ref(false)
const mainImageFailed = ref(false)
const loadError = ref('')
const favorited = ref(false)
const addingToCart = ref(false)
const activeDetailTab = ref(route.query.tab === 'size' ? 'size' : 'design')
const sizeAssistantOpen = ref(false)
const imagePreviewOpen = ref(false)
const previewIndex = ref(0)
const recommendedSizes = ref([])
const relatedProducts = ref([])
const activeOverlay = computed(() =>
  sizeAssistantOpen.value ? 'size-assistant' : imagePreviewOpen.value ? 'image-preview' : '',
)
const assistantForm = reactive({
  height: 178,
  weight: 72,
  preference: 'regular',
})

function emptyProduct() {
  return {
    id: '',
    name: '',
    category: '',
    scene: '',
    sceneLabel: '',
    price: 0,
    note: '',
    colorName: '',
    sizes: [],
    fabricLabel: '',
    fabricComposition: '',
    fitLabel: '',
    care: '',
    story: '',
    featureDetails: [],
    colors: [],
    skus: [],
    sizeTable: [],
    reviews: [],
    matchOutfitId: '',
  }
}

async function loadProduct() {
  loadError.value = ''
  try {
    await hydrateProduct()
  } catch (error) {
    const status = Number(error?.status ?? error?.response?.status)
    loadError.value = status === 404 ? '该商品不存在或已下架' : '商品信息加载失败，请稍后重试'
    product.value = emptyProduct()
    selectedColor.value = { id: '', name: '', images: [] }
    selectedSize.value = ''
    relatedProducts.value = []
    recommendedSizes.value = []
    document.title = `${loadError.value} · 正式男士正装`
  }
}

async function hydrateProduct() {
  const detail = await getPublicProductDetail(route.params.productId)
  const prices = detail.skus.map((sku) => Number(sku.salePrice))
  const sceneId = detail.scenes[0]?.id
  const sceneOptions = await getCustomerDictionaries('SCENE')
  const sceneCode = sceneOptions.find((item) => String(item.id) === String(sceneId))?.itemCode
  let sceneOutfits = []
  if (sceneCode) {
    try {
      sceneOutfits = await getSceneOutfits(sceneCode)
    } catch {
      sceneOutfits = []
    }
  }
  const measureNames = detail.measureItems.map((item) => item.name)
  const measureKeys = {
    胸围: 'chest',
    腰围: 'waist',
    肩宽: 'shoulder',
    衣长: 'length',
    建议身高: 'height',
    建议体重: 'weight',
  }
  const sizeTable = detail.sizes.map((size) => {
    const row = { size: size.name }
    detail.measureItems.forEach((item) => {
      const value = item.values.find((entry) => entry.sizeName === size.name)
      row[measureKeys[item.name] || item.name] = value?.value || ''
    })
    return row
  })
  const sampleSize = detail.sizes[0]?.name || ''
  const featureNotes = {
    胸围: '决定胸部活动量与内搭空间，保持站立和坐姿都自然。',
    腰围: '影响扣合后的收束感，也为久坐和用餐留出余量。',
    肩宽: '贴近自然肩点，帮助袖山和胸前结构保持稳定。',
    衣长: '协调上装与裤装比例，兼顾正式轮廓和活动便利。',
    建议身高: '按身高范围快速定位适合尝试的尺码。',
    建议体重: '结合体重范围判断胸腰位置的实际余量。',
  }
  const featureDetails = detail.measureItems.map((item) => ({
    name: item.name,
    note: featureNotes[item.name] || '结合身体数据和穿着偏好选择更合适的尺码。',
    sampleSize,
    unit: item.unit || 'cm',
    value: item.values.find((entry) => entry.sizeName === sampleSize)?.value || '',
  }))
  product.value = {
    id: String(detail.id),
    name: detail.name,
    category: detail.categoryName,
    scene: detail.scenes[0]?.name || '',
    sceneLabel: detail.scenes[0]?.name || '',
    price: prices.length ? Math.min(...prices) : 0,
    note: `${detail.fabricName} / ${detail.fitName}`,
    colorName: detail.colors[0]?.name || '',
    sizes: detail.sizes.map((size) => size.name),
    fabricLabel: detail.fabricName,
    fabricComposition: detail.fabricComposition,
    fitLabel: detail.fitName,
    care: detail.careInstruction || '',
    story: detail.description || '',
    featureDetails,
    colors: detail.colors.map((color) => ({
      id: String(color.id),
      name: color.name,
      value: color.value,
      images: color.images,
    })),
    skus: detail.skus.map((sku) => ({
      id: String(sku.id),
      colorId: String(sku.colorId),
      colorName: sku.colorName,
      sizeId: String(sku.sizeId),
      sizeName: sku.sizeName,
      skuCode: sku.skuCode,
      salePrice: Number(sku.salePrice),
      stockQuantity: sku.stockQuantity,
    })),
    sizeTable,
    reviews: [],
    matchOutfitId: sceneOutfits[0] ? String(sceneOutfits[0].id) : '',
  }
  selectedColor.value = product.value.colors[0] || null
  selectedSize.value = ''
  activeImageIndex.value = 0
  document.title = `${product.value.name} · 正式男士正装`
  relatedProducts.value = (await getSimilarProducts(detail.id)).slice(0, 3).map((item) => ({
    id: String(item.id),
    name: item.name,
    category: item.categoryName,
    price: Number(item.minPrice),
    image: item.mainImage,
    alt: item.name,
    position: '50% 45%',
  }))
  const reviews = await getProductReviews(detail.id)
  product.value.reviews = reviews.map((review) => ({
    name: review.customerName || '顾客',
    date: review.createdAt,
    rating: review.rating,
    content: review.content,
    size: review.sizeName,
    fit: review.fitFeedback === 1 ? '偏紧' : review.fitFeedback === 3 ? '偏松' : '合身',
  }))
  if (authStore.isAuthenticated) {
    favorited.value = (await getProductFavorites()).some(
      (item) => String(item.productId) === String(detail.id),
    )
  }
}

function formatPrice(price) {
  return `¥${Number(price || 0).toLocaleString('zh-CN')}`
}

const detailTabs = [
  { value: 'design', label: '设计与剪裁' },
  { value: 'fabric', label: '面料与洗护' },
  { value: 'size', label: '尺码说明' },
]

const fitPreferences = [
  { value: 'slim', label: '偏修身' },
  { value: 'regular', label: '自然合身' },
  { value: 'relaxed', label: '偏宽松' },
]

const isOneSize = computed(() => product.value.sizes.length === 1)
const gallery = computed(() => selectedColor.value?.images || [])
const currentSku = computed(() =>
  product.value.skus.find(
    (sku) => sku.colorId === selectedColor.value?.id && sku.sizeName === selectedSize.value,
  ),
)
const currentPrice = computed(() => currentSku.value?.salePrice ?? product.value.price)
const currentStock = computed(() => currentSku.value?.stockQuantity ?? 0)
const averageRating = computed(() => {
  const reviews = product.value.reviews
  if (!reviews.length) {
    return '0.0'
  }
  return (reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1)
})
const matchTitle = computed(() => {
  if (product.value.scene.includes('婚礼')) {
    return '建议搭配真丝领带与黑色腰封'
  }
  if (product.value.scene.includes('通勤')) {
    return '建议搭配浅蓝衬衫与深色西裤'
  }
  return '建议搭配浅蓝衬衫与同色系领带'
})
const matchText = computed(() => {
  if (product.value.scene.includes('婚礼')) {
    return '夜间宴请可保留完整三件式结构，领带宽度与驳领比例接近更协调。'
  }
  return '以净色单品控制层次，让西装肩线与驳领成为造型重点。'
})

watch(
  () => route.params.productId,
  () => {
    resetProduct()
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
)

watch(selectedColor, () => {
  activeImageIndex.value = 0
  previewIndex.value = 0
})

watch(activeImageIndex, () => {
  mainImageLoaded.value = false
  mainImageFailed.value = false
})

watch(mainImageLoaded, (loaded) => {
  if (loaded) {
    mainImageFailed.value = false
  }
})

document.title = `${product.value.name} · 正式男士正装`

function closeActiveOverlay() {
  if (sizeAssistantOpen.value) {
    closeSizeAssistant()
  } else if (imagePreviewOpen.value) {
    closeImagePreview()
  }
}

usePortalOverlayGroup(activeOverlay, closeActiveOverlay)

async function resetProduct() {
  await loadProduct()
  mainImageLoaded.value = false
  mainImageFailed.value = false
  activeDetailTab.value = route.query.tab === 'size' ? 'size' : 'design'
  recommendedSizes.value = []
}

function selectColor(color) {
  selectedColor.value = color
  selectedSize.value = ''
}

function getSkuForSize(size) {
  return product.value.skus.find(
    (item) => item.colorId === selectedColor.value?.id && item.sizeName === size,
  )
}

function isSizeSoldOut(size) {
  const sku = getSkuForSize(size)
  return !sku || sku.stockQuantity <= 0
}

function selectSize(size) {
  const sku = product.value.skus.find(
    (item) => item.colorId === selectedColor.value?.id && item.sizeName === size,
  )
  if (!sku || sku.stockQuantity <= 0) {
    showToast('该尺码当前已售罄', 'error')
    return
  }
  selectedSize.value = size
}

async function toggleFavorite() {
  if (!authStore.isAuthenticated) {
    await router.push(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  if (favorited.value) {
    await removeProductFavorite(product.value.id)
  } else {
    await addProductFavorite(product.value.id)
  }
  favorited.value = !favorited.value
  showToast(favorited.value ? '已加入商品收藏' : '已取消商品收藏')
}

async function addToCart() {
  if (!selectedSize.value) {
    showToast('请先选择尺码', 'error')
    return
  }
  if (!currentStock.value) {
    showToast('当前尺码库存不足', 'error')
    return
  }
  if (!authStore.isAuthenticated) {
    await router.push(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  if (!currentSku.value) {
    showToast('当前商品组合不可购买', 'error')
    return
  }
  try {
    addingToCart.value = true
    await cartStore.addItem(currentSku.value.id, 1)
    showToast(`${product.value.name} · ${selectedSize.value} 已加入购物袋`)
  } catch {
    showToast('加入购物袋失败，请稍后重试', 'error')
  } finally {
    addingToCart.value = false
  }
}

async function openSizeAssistant() {
  recommendedSizes.value = []
  sizeAssistantOpen.value = true
  if (!authStore.isAuthenticated) {
    return
  }
  try {
    const preference = await getCustomerPreferences()
    assistantForm.height = preference.heightCm || assistantForm.height
    assistantForm.weight = preference.weightKg || assistantForm.weight
    assistantForm.preference =
      { 1: 'slim', 2: 'regular', 3: 'relaxed' }[preference.fitPreferenceId] ||
      assistantForm.preference
  } catch {
    showToast('偏好档案加载失败，可继续手动填写', 'error')
  }
}

function closeSizeAssistant() {
  sizeAssistantOpen.value = false
}

function calculateRecommendation() {
  const { height, weight, preference } = assistantForm
  if (!height || !weight || height < 150 || height > 210 || weight < 40 || weight > 150) {
    recommendedSizes.value = []
    showToast('身高或体重超出建议范围，请查看尺码表', 'error')
    return
  }

  const availableSizes = product.value.sizes.filter((size) => size.toLowerCase() !== 'one')
  if (!availableSizes.length) {
    recommendedSizes.value = [{ size: '均码', note: '统一规格，可通过调节扣调整' }]
    showToast('该商品为均码规格')
    return
  }

  const fitOffset = preference === 'slim' ? -0.35 : preference === 'relaxed' ? 0.45 : 0
  const score = (height - 168) / 5 + (weight - 68) / 9 + fitOffset
  const primaryIndex = Math.max(0, Math.min(availableSizes.length - 1, Math.round(score)))
  const primarySize = availableSizes[primaryIndex]
  const primaryStock = getSkuForSize(primarySize)?.stockQuantity ?? 0
  const primaryNote = preference === 'slim' ? '肩线清楚，胸腰更贴合' : '留出日常活动量'
  const suggestions = [
    {
      size: primarySize,
      note: `${primaryNote} · ${
        primaryStock > 0 ? `当前颜色现货 ${primaryStock} 件` : '当前颜色已售罄'
      }`,
      soldOut: primaryStock <= 0,
    },
  ]

  const alternativeIndexes = [
    primaryIndex + 1,
    primaryIndex - 1,
    primaryIndex + 2,
    primaryIndex - 2,
  ].filter(
    (index, position, indexes) =>
      index >= 0 &&
      index < availableSizes.length &&
      index !== primaryIndex &&
      indexes.indexOf(index) === position,
  )
  const inStockAlternative = alternativeIndexes.find(
    (index) => (getSkuForSize(availableSizes[index])?.stockQuantity ?? 0) > 0,
  )
  const alternativeIndex =
    inStockAlternative ?? (primaryStock > 0 ? alternativeIndexes[0] : undefined)

  if (alternativeIndex !== undefined) {
    const alternativeSize = availableSizes[alternativeIndex]
    const alternativeStock = getSkuForSize(alternativeSize)?.stockQuantity ?? 0
    suggestions.push({
      size: alternativeSize,
      note:
        alternativeStock > 0
          ? `有货备选，适合肩胸较宽或偏好宽松 · 当前颜色现货 ${alternativeStock} 件`
          : '相近尺码，当前颜色已售罄',
      soldOut: alternativeStock <= 0,
    })
  }
  recommendedSizes.value = suggestions
  showToast(
    primaryStock > 0
      ? '尺码建议已生成，推荐不会自动选中尺码'
      : suggestions.length > 1
        ? '建议尺码当前售罄，已补充有货备选'
        : '建议尺码当前售罄，请查看尺码表',
    primaryStock > 0 ? 'success' : 'error',
  )
}

function openImagePreview() {
  previewIndex.value = activeImageIndex.value
  imagePreviewOpen.value = true
}

function closeImagePreview() {
  imagePreviewOpen.value = false
}

function changePreview(step) {
  previewIndex.value = (previewIndex.value + step + gallery.value.length) % gallery.value.length
}

onMounted(loadProduct)
</script>

<style scoped>
.detail-page {
  --ink: #02173e;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --muted: #6b727d;
  --line: rgba(2, 23, 62, 0.14);
  min-height: 100vh;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.product-unavailable {
  display: grid;
  width: min(720px, calc(100% - 48px));
  min-height: calc(100vh - 220px);
  margin-inline: auto;
  padding: 190px 0 120px;
  place-content: center;
  justify-items: start;
}

.product-unavailable h1 {
  max-width: 680px;
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 56px;
  font-weight: 500;
  line-height: 1.08;
}

.product-unavailable > p:not(.section-kicker) {
  margin: 24px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.8;
}

.unavailable-action {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  min-height: 48px;
  margin-top: 34px;
  padding: 0 20px;
  color: #fff;
  background: var(--ink);
  font-size: 13px;
  text-decoration: none;
}

.detail-page * {
  box-sizing: border-box;
}

.detail-page button,
.detail-page input {
  font: inherit;
}

.detail-page button {
  cursor: pointer;
}

.detail-page a {
  color: inherit;
  text-decoration: none;
}

.breadcrumb {
  display: flex;
  gap: 10px;
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding-top: 132px;
  color: rgba(2, 23, 62, 0.46);
  font-size: 10px;
  letter-spacing: 0.06em;
}

.breadcrumb a:hover {
  color: var(--ink);
}

.product-stage {
  display: grid;
  grid-template-columns: minmax(0, 690px) minmax(380px, 500px);
  justify-content: center;
  align-items: stretch;
  gap: clamp(48px, 4vw, 84px);
  width: min(1320px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding: 28px 0 clamp(96px, 8vw, 142px);
}

.gallery-column {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 14px;
  height: 100%;
  align-items: stretch;
}

.thumbnail-rail {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.thumbnail-rail button {
  overflow: hidden;
  aspect-ratio: 4 / 5;
  padding: 0;
  background: #ddd9d0;
  border: 1px solid transparent;
  opacity: 0.58;
  transition:
    opacity 160ms ease,
    border-color 160ms ease;
}

.thumbnail-rail button.active,
.thumbnail-rail button:hover {
  border-color: var(--ink);
  opacity: 1;
}

.thumbnail-rail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.main-image {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;
  padding: 0;
  background: #ddd9d0;
  border: 0;
}

.main-image > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
}

.main-image:hover > img {
  transform: scale(1.018);
}

.image-loading {
  position: absolute;
  z-index: 3;
  inset: 0;
  display: grid;
  color: rgba(2, 23, 62, 0.42);
  background: #ddd9d0;
  place-content: center;
  place-items: center;
}

.image-loading.hidden {
  display: none;
}

.image-loading span {
  width: 26px;
  height: 26px;
  border: 1px solid rgba(2, 23, 62, 0.24);
  border-top-color: var(--orange);
  border-radius: 50%;
  animation: detail-spin 0.8s linear infinite;
}

.image-loading small {
  margin-top: 9px;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.08em;
}

.image-error {
  position: absolute;
  z-index: 4;
  inset: 0;
  display: grid;
  color: rgba(2, 23, 62, 0.5);
  font-size: 12px;
  place-items: center;
}

.gallery-index {
  position: absolute;
  z-index: 4;
  bottom: 18px;
  left: 18px;
  padding: 7px 10px;
  color: #fff;
  background: rgba(2, 23, 62, 0.72);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.expand-hint {
  position: absolute;
  z-index: 4;
  right: 18px;
  bottom: 18px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 12px;
  color: #fff;
  background: rgba(2, 23, 62, 0.72);
  font-size: 10px;
}

.purchase-panel {
  padding-top: clamp(8px, 1.8vw, 32px);
}

.product-eyebrow,
.section-kicker {
  margin: 0;
  color: rgba(2, 23, 62, 0.48);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.purchase-panel h1 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(46px, 4vw, 76px);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.06em;
}

.product-summary {
  margin: 24px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.85;
}

.price-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  margin-top: 30px;
  padding: 22px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.price-line strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 25px;
  font-weight: 500;
}

.price-line span {
  color: rgba(2, 23, 62, 0.42);
  font-size: 10px;
}

.option-block {
  margin-top: 27px;
}

.option-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.option-heading > span {
  font-size: 13px;
  font-weight: 650;
}

.option-heading small {
  color: rgba(2, 23, 62, 0.46);
  font-size: 10px;
}

.option-heading button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  color: rgba(2, 23, 62, 0.55);
  background: transparent;
  border: 0;
  font-size: 10px;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.option-heading button:active {
  transform: scale(0.97);
}

.color-options,
.size-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.color-options button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 12px;
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.14);
  font-size: 10px;
}

.color-options button.active {
  border-color: var(--ink);
}

.color-options i {
  width: 16px;
  height: 16px;
  border: 1px solid rgba(2, 23, 62, 0.14);
  border-radius: 50%;
}

.size-options button {
  display: grid;
  min-width: 72px;
  min-height: 46px;
  padding: 5px 15px;
  background: #fff;
  border: 1px solid rgba(2, 23, 62, 0.14);
  font-size: 12px;
  place-content: center;
}

.size-options button.active {
  color: #fff;
  background: var(--ink);
  border-color: var(--ink);
}

.size-options button.disabled {
  color: var(--text-secondary);
  background: #eeece6;
  border-style: dashed;
}

.size-options small {
  color: inherit;
  font-size: 8px;
}

.stock-note {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 12px 0 0;
  color: rgba(2, 23, 62, 0.54);
  font-size: 9px;
}

.stock-note span {
  width: 6px;
  height: 6px;
  background: #2f7a54;
  border-radius: 50%;
}

.stock-note span.low {
  background: var(--orange);
}

.purchase-actions {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 9px;
  margin-top: 28px;
}

.favorite-button,
.add-cart-button {
  min-height: 56px;
  border: 1px solid var(--ink);
  font-size: 12px;
  font-weight: 650;
}

.favorite-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 18px;
  background: transparent;
}

.add-cart-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 24px;
  color: #fff;
  background: var(--ink);
}

.service-notes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin-top: 18px;
  color: rgba(2, 23, 62, 0.5);
  font-size: 9px;
}

.service-notes p {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
}

.match-note {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  margin-top: 32px;
  padding: 18px;
  background: var(--paper-deep);
}

.match-note > span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.match-note strong {
  font-size: 11px;
}

.match-note p {
  margin: 5px 0 0;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.6;
}

.match-note a {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 9px;
  white-space: nowrap;
}

.detail-information,
.reviews-section,
.related-section {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
}

.detail-tabs {
  display: flex;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.detail-tabs button {
  min-width: 170px;
  min-height: 62px;
  padding: 0 24px;
  color: rgba(2, 23, 62, 0.5);
  background: transparent;
  border: 0;
  border-right: 1px solid var(--line);
  font-size: 11px;
}

.detail-tabs button.active {
  color: #fff;
  background: var(--ink);
}

.editorial-information,
.fabric-information,
.size-information {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(420px, 1.1fr);
  gap: clamp(60px, 9vw, 160px);
  min-height: 470px;
  padding: clamp(65px, 6vw, 100px) 0;
}

.editorial-information h2,
.fabric-information h2,
.size-information h2,
.reviews-section h2,
.related-section h2 {
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(42px, 4vw, 72px);
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: -0.055em;
}

.editorial-information > div > p:last-child,
.size-information > div > p:last-child {
  max-width: 610px;
  margin: 26px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.9;
}

.editorial-information ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.editorial-information li {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  min-height: 104px;
  padding: 16px 12px;
  border-bottom: 1px solid var(--line);
}

.editorial-information li:first-child {
  border-top: 1px solid var(--line);
}

.editorial-information li span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
}

.editorial-information li strong {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 21px;
  font-weight: 600;
}

.editorial-information li p {
  margin: 7px 0 0;
  color: var(--muted);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 13px;
  line-height: 1.7;
}

.editorial-information li small {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 11px;
  white-space: nowrap;
}

.fabric-visual {
  overflow: hidden;
  aspect-ratio: 4 / 3;
  background: #ddd9d0;
}

.fabric-visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fabric-information dl {
  margin-top: 36px;
}

.fabric-information dl > div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 20px;
  padding: 17px 0;
  border-top: 1px solid var(--line);
}

.fabric-information dl > div:last-child {
  border-bottom: 1px solid var(--line);
}

.fabric-information dt {
  color: rgba(2, 23, 62, 0.46);
  font-size: 10px;
}

.fabric-information dd {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}

.size-table-wrap {
  overflow-x: auto;
  align-self: start;
}

.size-table-wrap table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.size-table-wrap th,
.size-table-wrap td {
  min-width: 72px;
  padding: 16px 12px;
  text-align: center;
  border: 1px solid var(--line);
}

.size-table-wrap th {
  background: var(--paper-deep);
  font-weight: 600;
}

.size-table-wrap td:first-child {
  font-family: 'SFMono-Regular', Consolas, monospace;
}

.one-size-note {
  align-self: start;
  padding: 30px;
  background: var(--paper-deep);
}

.one-size-note span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
}

.one-size-note p {
  margin: 18px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.8;
}

.reviews-section {
  padding: clamp(80px, 7vw, 118px) 0;
  border-top: 1px solid var(--line);
}

.reviews-section > header,
.related-section > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
}

.review-score {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.review-score strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 34px;
  font-weight: 400;
}

.review-score span {
  color: var(--muted);
  font-size: 10px;
}

.review-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 50px;
  margin-top: 48px;
}

.review-grid article {
  padding: 25px 0;
  border-top: 1px solid var(--line);
}

.review-head {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  font-size: 11px;
}

.review-head small {
  color: rgba(2, 23, 62, 0.42);
  font-family: 'SFMono-Regular', Consolas, monospace;
}

.review-stars {
  display: flex;
  gap: 4px;
  margin-top: 11px;
  color: var(--orange);
}

.review-grid article > p {
  margin: 18px 0 0;
  font-size: 13px;
  line-height: 1.85;
}

.review-meta {
  display: flex;
  gap: 10px;
  margin-top: 18px;
  color: rgba(2, 23, 62, 0.46);
  font-size: 9px;
}

.review-empty {
  margin-top: 48px;
  padding: 40px 0;
  color: var(--muted);
  border-top: 1px solid var(--line);
  font-size: 13px;
}

.related-section {
  padding: clamp(80px, 7vw, 118px) 0 clamp(110px, 8vw, 150px);
}

.related-section > header > a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 10px;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(24px, 2.5vw, 42px);
  margin-top: 46px;
}

.modal-layer,
.preview-layer {
  position: fixed;
  z-index: 80;
  inset: 0;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.modal-layer *,
.preview-layer * {
  box-sizing: border-box;
}

.modal-backdrop,
.preview-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  background: rgba(2, 12, 32, 0.65);
  border: 0;
  backdrop-filter: blur(7px);
}

.size-assistant-modal {
  --ink: #02173e;
  --paper: #f8f6f1;
  --orange: #f99418;
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(920px, calc(100% - 40px));
  max-height: calc(100vh - 60px);
  overflow-y: auto;
  color: var(--ink);
  background: var(--paper);
  transform: translate(-50%, -50%);
}

.size-assistant-modal > header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 28px 30px 22px;
  border-bottom: 1px solid rgba(2, 23, 62, 0.14);
}

.size-assistant-modal header p {
  margin: 0 0 8px;
  color: rgba(2, 23, 62, 0.46);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.1em;
}

.size-assistant-modal h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 42px;
  font-weight: 600;
}

.size-assistant-modal header button,
.preview-toolbar button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.18);
  border-radius: 50%;
  place-items: center;
}

.assistant-body {
  display: grid;
  grid-template-columns: 1fr 0.9fr;
  gap: 0;
}

.assistant-form {
  display: grid;
  gap: 18px;
  padding: 28px 30px 32px;
  border-right: 1px solid rgba(2, 23, 62, 0.14);
}

.assistant-form label {
  display: grid;
  gap: 8px;
}

.assistant-form label > span,
.preference-field > span {
  color: rgba(2, 23, 62, 0.58);
  font-size: 10px;
}

.assistant-form input {
  min-height: 48px;
  padding: 0 14px;
  color: var(--ink);
  background: #fff;
  border: 1px solid rgba(2, 23, 62, 0.14);
  outline: 0;
}

.assistant-form input:focus {
  border-color: var(--ink);
}

.preference-field > div {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 8px;
}

.preference-field button {
  min-height: 42px;
  color: rgba(2, 23, 62, 0.6);
  background: #fff;
  border: 1px solid rgba(2, 23, 62, 0.14);
  border-left: 0;
  font-size: 10px;
}

.preference-field button:first-child {
  border-left: 1px solid rgba(2, 23, 62, 0.14);
}

.preference-field button.active {
  color: #fff;
  background: var(--ink);
}

.assistant-action {
  min-height: 50px;
  color: #fff;
  background: var(--ink);
  border: 0;
  font-size: 11px;
  font-weight: 650;
}

.assistant-result {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 430px;
  padding: 32px;
  background: #ece9e1;
}

.assistant-result > p {
  margin: 0;
  color: rgba(2, 23, 62, 0.58);
  font-size: 11px;
  line-height: 1.7;
}

.assistant-result > span {
  margin-top: 12px;
  color: var(--muted);
  font-size: 10px;
}

.recommendation-list {
  display: grid;
  gap: 10px;
  margin-top: 20px;
}

.recommendation-list > div {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 3px 16px;
  padding: 18px;
  background: #fff;
}

.recommendation-list > div.is-sold-out {
  background: #f2ede6;
}

.recommendation-list span {
  color: var(--orange);
  font-size: 9px;
}

.recommendation-list strong {
  grid-row: 1 / 3;
  grid-column: 2;
  align-self: center;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 32px;
  font-weight: 400;
}

.recommendation-list small {
  color: var(--muted);
  font-size: 9px;
}

.recommendation-list small.stock-warning {
  color: #9c332b;
  font-weight: 600;
}

@media (max-width: 900px) {
  .product-unavailable {
    min-height: calc(100vh - 180px);
    padding: 130px 0 90px;
  }

  .product-unavailable h1 {
    font-size: 38px;
  }
}

.assistant-result .assistant-disclaimer {
  margin-top: 18px;
  color: rgba(2, 23, 62, 0.44);
  font-size: 9px;
}

.preview-layer {
  color: #fff;
  background: rgba(1, 10, 26, 0.95);
}

.preview-backdrop {
  background: transparent;
  backdrop-filter: none;
}

.preview-toolbar {
  position: absolute;
  z-index: 3;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 30px;
  font-size: 11px;
}

.preview-toolbar button {
  color: #fff;
  border-color: rgba(255, 255, 255, 0.28);
}

.preview-layer figure {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(72vw, 1180px);
  height: min(82vh, 920px);
  margin: 0;
  transform: translate(-50%, -50%);
}

.preview-layer figure img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.preview-layer figcaption {
  position: absolute;
  bottom: -30px;
  left: 0;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
}

.preview-arrow {
  position: absolute;
  z-index: 3;
  top: 50%;
  display: grid;
  width: 48px;
  height: 48px;
  padding: 0;
  color: #fff;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 50%;
  transform: translateY(-50%);
  place-items: center;
}

.preview-arrow.previous {
  left: 28px;
}

.preview-arrow.next {
  right: 28px;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 180ms ease;
}

.modal-fade-enter-active .size-assistant-modal,
.modal-fade-leave-active .size-assistant-modal {
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .size-assistant-modal,
.modal-fade-leave-to .size-assistant-modal {
  transform: translate(-50%, calc(-50% + 14px));
}

@keyframes detail-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1100px) {
  .product-stage {
    grid-template-columns: minmax(0, 600px) minmax(340px, 460px);
    gap: 36px;
  }

  .gallery-column {
    grid-template-columns: 64px minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .breadcrumb {
    width: calc(100% - 40px);
    padding-top: 106px;
  }

  .product-stage {
    grid-template-columns: 1fr;
    width: calc(100% - 40px);
    gap: 36px;
    padding-top: 18px;
  }

  .gallery-column {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto;
    height: auto;
    align-items: start;
  }

  .main-image {
    height: auto;
    aspect-ratio: 4 / 5;
  }

  .thumbnail-rail {
    grid-row: 2;
    flex-direction: row;
    overflow-x: auto;
  }

  .thumbnail-rail button {
    flex: 0 0 70px;
  }

  .purchase-panel h1 {
    font-size: clamp(44px, 12vw, 66px);
  }

  .detail-information,
  .reviews-section,
  .related-section {
    width: calc(100% - 40px);
  }

  .detail-tabs {
    overflow-x: auto;
  }

  .detail-tabs button {
    flex: 0 0 auto;
    min-width: 150px;
  }

  .editorial-information,
  .fabric-information,
  .size-information {
    grid-template-columns: 1fr;
    gap: 42px;
    min-height: 0;
  }

  .editorial-information li {
    grid-template-columns: 28px minmax(0, 1fr);
  }

  .editorial-information li small {
    grid-column: 2;
  }

  .review-grid {
    grid-template-columns: 1fr;
  }

  .related-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .assistant-body {
    grid-template-columns: 1fr;
  }

  .assistant-form {
    border-right: 0;
    border-bottom: 1px solid rgba(2, 23, 62, 0.14);
  }

  .assistant-result {
    min-height: 280px;
  }
}

@media (max-width: 560px) {
  .breadcrumb {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .expand-hint {
    font-size: 0;
  }

  .purchase-actions {
    grid-template-columns: 1fr;
  }

  .favorite-button {
    justify-content: center;
  }

  .match-note {
    grid-template-columns: auto 1fr;
  }

  .match-note a {
    grid-column: 2;
  }

  .reviews-section > header,
  .related-section > header {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .review-grid {
    gap: 0;
  }

  .related-grid {
    grid-template-columns: 1fr;
    gap: 44px;
  }

  .size-assistant-modal {
    width: calc(100% - 24px);
    max-height: calc(100vh - 24px);
  }

  .size-assistant-modal > header,
  .assistant-form,
  .assistant-result {
    padding-inline: 20px;
  }

  .preference-field > div {
    grid-template-columns: 1fr;
  }

  .preference-field button,
  .preference-field button:first-child {
    border: 1px solid rgba(2, 23, 62, 0.14);
    border-top: 0;
  }

  .preference-field button:first-child {
    border-top: 1px solid rgba(2, 23, 62, 0.14);
  }

  .preview-layer figure {
    width: calc(100vw - 40px);
    height: 70vh;
  }

  .preview-arrow {
    top: auto;
    bottom: 26px;
    transform: none;
  }

  .preview-arrow.previous {
    left: 50%;
    margin-left: -56px;
  }

  .preview-arrow.next {
    right: 50%;
    margin-right: -56px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .image-loading span {
    animation: none;
  }

  .main-image > img {
    transform: none;
    transition: none;
  }

  .modal-fade-enter-active,
  .modal-fade-leave-active {
    transition: opacity 160ms ease;
  }

  .modal-fade-enter-active .size-assistant-modal,
  .modal-fade-leave-active .size-assistant-modal,
  .modal-fade-enter-from .size-assistant-modal,
  .modal-fade-leave-to .size-assistant-modal {
    transform: translate(-50%, -50%);
    transition: none;
  }

  .option-heading button,
  .option-heading button:active {
    transform: none;
    transition: none;
  }
}

/* Typography and contrast normalization */
.detail-page {
  --muted: var(--text-secondary);
}

.breadcrumb,
.product-eyebrow,
.section-kicker,
.image-loading small,
.gallery-index,
.expand-hint,
.price-line span,
.option-heading small,
.option-heading button,
.stock-note,
.service-notes,
.match-note > span,
.match-note a,
.detail-tabs button,
.fabric-information dt,
.one-size-note span,
.review-score span,
.review-head small,
.review-meta,
.related-section > header > a,
.size-assistant-modal header p,
.assistant-form label > span,
.preference-field > span,
.recommendation-list span,
.recommendation-list small,
.assistant-result > span,
.assistant-result .assistant-disclaimer,
.preview-layer figcaption {
  font-size: var(--type-caption);
}

.breadcrumb,
.product-eyebrow,
.section-kicker,
.price-line span,
.option-heading small,
.option-heading button,
.stock-note,
.service-notes,
.fabric-information dt,
.review-score span,
.review-head small,
.review-meta,
.related-section > header > a,
.assistant-result > span,
.assistant-result .assistant-disclaimer {
  color: var(--text-secondary);
}

.image-loading,
.image-error,
.detail-tabs button,
.size-assistant-modal header p,
.assistant-form label > span,
.preference-field > span {
  color: var(--text-secondary);
}

.detail-tabs button.active {
  color: #fff;
}

.product-summary,
.editorial-information > div > p:last-child,
.size-information > div > p:last-child,
.review-grid article > p,
.one-size-note p {
  color: var(--text-secondary);
  font-size: var(--type-body);
  line-height: 1.8;
}

.purchase-panel h1 {
  font-size: clamp(46px, 3.7vw, 64px);
  line-height: 1.08;
}

.option-heading > span {
  font-size: 14px;
}

.color-options button,
.detail-tabs button,
.fabric-information dd,
.size-table-wrap table,
.review-grid article > p,
.one-size-note p {
  font-size: var(--type-compact);
}

.size-options button {
  font-size: 14px;
}

.size-options small,
.service-notes,
.match-note p,
.match-note a,
.review-grid article > p {
  font-size: var(--type-caption);
}

.service-notes,
.match-note p {
  color: var(--text-secondary);
}

.match-note > span,
.one-size-note span {
  color: var(--text-accent-readable);
}

.match-note strong {
  font-size: 14px;
}

.editorial-information h2,
.fabric-information h2,
.size-information h2,
.reviews-section h2,
.related-section h2 {
  font-size: clamp(42px, 3.3vw, 64px);
  line-height: 1.16;
}

.editorial-information li {
  font-size: 20px;
}

.editorial-information li span {
  color: var(--text-accent-readable);
  font-size: var(--type-caption);
}

.review-head {
  font-size: var(--type-compact);
}

.review-score strong {
  font-size: 30px;
}

.assistant-form input,
.preference-field button,
.assistant-action,
.assistant-result > p,
.recommendation-list strong {
  font-size: 14px;
}

.recommendation-list strong {
  font-size: 30px;
}

.preview-toolbar {
  font-size: var(--type-compact);
}

@media (max-width: 900px) {
  .purchase-panel h1 {
    font-size: clamp(42px, 11.5vw, 60px);
  }

  .editorial-information h2,
  .fabric-information h2,
  .size-information h2,
  .reviews-section h2,
  .related-section h2 {
    font-size: clamp(36px, 9.5vw, 52px);
  }
}
</style>
