<script setup>
import { computed, onMounted, ref } from 'vue'
import { AlertCircle, ArrowRight, Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { useToast } from '@/composables/useToast'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import { formatPrice } from '@/data/catalog'
import { useCommerceStore } from '@/store/modules/commerce'

const pageRoot = ref(null)
const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const { showToast } = useToast()
useReveal(pageRoot)

const loading = ref(true)
const pageError = ref('')
const selectedIds = ref([])
const updatingIds = ref([])

const cartItems = computed(() => commerce.serverCart)
const validItems = computed(() => cartItems.value.filter((item) => !item.invalid))
const selectedItems = computed(() =>
  validItems.value.filter((item) => selectedIds.value.includes(String(item.cartItemId))),
)
const productAmount = computed(() =>
  selectedItems.value.reduce(
    (total, item) => total + Number(item.salePrice || 0) * Number(item.quantity || 0),
    0,
  ),
)
const selectedCount = computed(() =>
  selectedItems.value.reduce((total, item) => total + Number(item.quantity || 0), 0),
)
const allSelected = computed(
  () =>
    validItems.value.length > 0 &&
    validItems.value.every((item) => selectedIds.value.includes(String(item.cartItemId))),
)

function isSelected(item) {
  return selectedIds.value.includes(String(item.cartItemId))
}

function isUpdating(item) {
  return updatingIds.value.includes(String(item.cartItemId))
}

function markUpdating(item, value) {
  const id = String(item.cartItemId)
  updatingIds.value = value
    ? [...updatingIds.value, id]
    : updatingIds.value.filter((entry) => entry !== id)
}

function toggleSelection(item) {
  if (item.invalid) return
  const id = String(item.cartItemId)
  selectedIds.value = isSelected(item)
    ? selectedIds.value.filter((entry) => entry !== id)
    : [...selectedIds.value, id]
}

function toggleAll() {
  selectedIds.value = allSelected.value
    ? []
    : validItems.value.map((item) => String(item.cartItemId))
}

async function loadPage({ force = true } = {}) {
  loading.value = true
  pageError.value = ''
  try {
    const items = await commerce.loadCart({ force })
    const validIds = items.filter((item) => !item.invalid).map((item) => String(item.cartItemId))
    const requestedIds = String(route.query.selected || '')
      .split(',')
      .filter((id) => validIds.includes(id))
    const currentIds = selectedIds.value.filter((id) => validIds.includes(id))
    selectedIds.value = requestedIds.length
      ? requestedIds
      : currentIds.length
        ? currentIds
        : validIds
  } catch (error) {
    pageError.value = error?.message || '购物车加载失败'
    selectedIds.value = []
  } finally {
    loading.value = false
  }
}

async function updateQuantity(item, nextQuantity) {
  if (item.invalid || isUpdating(item)) return
  const quantity = Math.max(1, Number(nextQuantity) || 1)
  if (quantity > Number(item.availableStock || 0)) {
    showToast(`当前最多可购买 ${item.availableStock} 件`)
    return
  }
  if (quantity === Number(item.quantity)) return
  markUpdating(item, true)
  pageError.value = ''
  try {
    const updated = await commerce.updateCartQuantity(item.cartItemId, quantity)
    if (updated.invalid) {
      selectedIds.value = selectedIds.value.filter((id) => id !== String(item.cartItemId))
      showToast('商品库存或状态已变化，请先调整数量或移除')
    }
  } catch (error) {
    pageError.value = error?.message || '数量更新失败'
  } finally {
    markUpdating(item, false)
  }
}

async function removeItem(item) {
  if (isUpdating(item)) return
  markUpdating(item, true)
  pageError.value = ''
  try {
    await commerce.removeCartItem(item.cartItemId)
    selectedIds.value = selectedIds.value.filter((id) => id !== String(item.cartItemId))
    showToast(`${item.productName} 已从购物车移除`)
  } catch (error) {
    pageError.value = error?.message || '移除商品失败'
  } finally {
    markUpdating(item, false)
  }
}

function goCheckout() {
  if (!selectedItems.value.length) {
    showToast('请先勾选需要结算的家具')
    return
  }
  router.push({
    path: '/checkout',
    query: {
      items: selectedItems.value.map((item) => String(item.cartItemId)).join(','),
    },
  })
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadPage)
</script>

<template>
  <div ref="pageRoot" class="storefront-page cart-page">
    <SiteHeader />

    <main class="inner-main">
      <section class="inner-hero inner-hero--compact storefront-shell">
        <div class="inner-hero-grid">
          <div class="inner-hero-copy reveal">
            <p class="storefront-eyebrow">SHOPPING BAG / 购物车</p>
            <h1 class="storefront-title">把喜欢的家具，<br />先放在这里</h1>
            <p class="storefront-copy">
              把心仪的家具暂存在这里，准备好后再一起结算。
            </p>
          </div>
          <aside class="inner-hero-aside reveal">
            <span>{{ commerce.cartCount }} 件商品</span>
            <p>结算前可以随时调整数量，或移除暂时不需要的商品。</p>
          </aside>
        </div>
      </section>

      <section class="cart-content storefront-shell">
        <p v-if="pageError" class="field-error page-alert" role="alert">
          {{ pageError }}
        </p>

        <div v-if="loading" class="cart-loading" aria-live="polite">
          <span class="cart-loading-mark"></span>
          <p>正在整理购物车…</p>
        </div>

        <template v-else-if="cartItems.length">
          <div class="cart-toolbar">
            <label class="inline-check">
              <input
                type="checkbox"
                :checked="allSelected"
                :disabled="!validItems.length"
                @change="toggleAll"
              />
              <span>全选商品</span>
            </label>
            <span>共 {{ cartItems.length }} 种家具</span>
          </div>

          <div class="cart-layout">
            <div class="cart-list">
              <article
                v-for="item in cartItems"
                :key="item.cartItemId"
                class="cart-item reveal"
                :class="{ 'is-invalid': item.invalid }"
              >
                <label class="cart-check">
                  <input
                    type="checkbox"
                    :checked="isSelected(item)"
                    :disabled="item.invalid"
                    :aria-label="`选择 ${item.productName}`"
                    @change="toggleSelection(item)"
                  />
                </label>

                <RouterLink
                  class="cart-item-media"
                  :to="`/products/${item.productId}`"


                >
                  <img
                    v-if="item.imageUrl"
                    v-image-state
                    :src="resolveMediaUrl(item.imageUrl)"
                    :alt="item.productName"
                    loading="lazy"
                    @error="hideBrokenImage"
                  />
                  <ShoppingBag v-else :size="28" :stroke-width="1.2" />
                </RouterLink>

                <div class="cart-item-copy">
                  <p>{{ item.specText }}</p>
                  <RouterLink :to="`/products/${item.productId}`">
                    {{ item.productName }}
                  </RouterLink>
                  <span>单价 {{ formatPrice(item.salePrice) }}</span>
                  <small v-if="item.invalid" class="stock-error">
                    <AlertCircle :size="13" :stroke-width="1.5" />
                    该商品暂时无法购买，请调整或移除
                  </small>
                </div>

                <div class="cart-item-controls">
                  <strong>{{ formatPrice(Number(item.salePrice) * Number(item.quantity)) }}</strong>
                  <div class="quantity-control">
                    <button
                      type="button"
                      aria-label="减少数量"
                      :disabled="item.invalid || isUpdating(item) || item.quantity <= 1"
                      @click="updateQuantity(item, item.quantity - 1)"
                    >
                      <Minus :size="14" :stroke-width="1.5" />
                    </button>
                    <input
                      :value="item.quantity"
                      type="number"
                      min="1"
                      :max="item.availableStock"
                      :disabled="item.invalid || isUpdating(item)"
                      aria-label="商品数量"
                      @change="updateQuantity(item, $event.target.value)"
                    />
                    <button
                      type="button"
                      aria-label="增加数量"
                      :disabled="
                        item.invalid || isUpdating(item) || item.quantity >= item.availableStock
                      "
                      @click="updateQuantity(item, item.quantity + 1)"
                    >
                      <Plus :size="14" :stroke-width="1.5" />
                    </button>
                  </div>
                  <button
                    class="cart-remove"
                    type="button"
                    :disabled="isUpdating(item)"
                    @click="removeItem(item)"
                  >
                    <Trash2 :size="14" :stroke-width="1.5" />
                    {{ isUpdating(item) ? '正在移除…' : '移除' }}
                  </button>
                </div>
              </article>
            </div>

            <aside class="cart-summary">
              <p class="storefront-eyebrow">ORDER SUMMARY</p>
              <h2>结算摘要</h2>
              <div class="summary-lines">
                <div class="summary-line">
                  <span>已选商品</span>
                  <strong>{{ selectedCount }} 件</strong>
                </div>
                <div class="summary-line">
                  <span>商品金额</span>
                  <strong>{{ formatPrice(productAmount) }}</strong>
                </div>
                <div class="summary-line">
                  <span>送装服务费</span>
                  <strong>结算时确认</strong>
                </div>
                <div class="summary-line summary-line--total">
                  <span>商品合计</span>
                  <strong>{{ formatPrice(productAmount) }}</strong>
                </div>
              </div>
              <button
                class="storefront-button cart-checkout"
                type="button"
                :disabled="!selectedItems.length"
                @click="goCheckout"
              >
                去结算
                <ArrowRight :size="17" :stroke-width="1.5" />
              </button>
              <p class="cart-summary-note">
                选择送装一体时，结算页会显示固定的送装服务费。
              </p>
            </aside>
          </div>
        </template>

        <section v-else class="empty-state">
          <ShoppingBag :size="38" :stroke-width="1.3" />
          <h2>购物车还是空的</h2>
          <p>从空间场景或全部家具中，找到适合当下生活的那一件。</p>
          <RouterLink class="storefront-button" to="/products">
            浏览全部家具
            <ArrowRight :size="17" :stroke-width="1.5" />
          </RouterLink>
        </section>

        <button
          v-if="pageError && !loading"
          class="text-button cart-retry"
          type="button"
          @click="loadPage()"
        >
          <RefreshCw :size="14" :stroke-width="1.5" />
          重新加载
        </button>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.cart-page {
  background: linear-gradient(
    180deg,
    var(--store-sand) 0%,
    var(--store-porcelain) 25%,
    var(--store-porcelain) 86%,
    var(--store-sand) 100%
  );
}

.cart-content {
  min-height: 420px;
  padding-bottom: 120px;
}

.page-alert {
  margin: 0 0 18px;
}

.cart-loading {
  display: grid;
  min-height: 320px;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.cart-loading-mark {
  width: 30px;
  height: 30px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: cart-spin 800ms linear infinite;
}

.cart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-block: 16px;
  border-top: 1px solid var(--store-line);
  border-bottom: 1px solid var(--store-line);
  color: var(--store-ink-soft);
  font-size: 11px;
}

.cart-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 56px;
  align-items: start;
  padding-top: 28px;
}

.cart-item {
  display: grid;
  grid-template-columns: 20px 180px minmax(0, 1fr) 200px;
  gap: 22px;
  align-items: center;
  padding-block: 26px;
  border-bottom: 1px solid var(--store-line);
}

.cart-item.is-invalid {
  background: linear-gradient(90deg, rgb(160 67 54 / 5%), transparent);
}

.cart-check input {
  width: 16px;
  height: 16px;
  accent-color: var(--store-ink);
}

.cart-check input:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.cart-item-media {
  display: grid;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.cart-item-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cart-item-copy {
  min-width: 0;
}

.cart-item-copy > p {
  overflow: hidden;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  letter-spacing: 0.06em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-item-copy > a {
  display: block;
  overflow: hidden;
  margin-top: 9px;
  color: var(--store-ink);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 500;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cart-item-copy > span {
  display: block;
  margin-top: 10px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.cart-item-copy > small {
  margin-top: 8px;
  font-size: 9px;
}

.stock-ok {
  display: block;
  color: var(--store-moss);
}

.stock-error {
  display: flex;
  gap: 5px;
  align-items: center;
  color: #9a4438;
}

.cart-item-controls {
  display: flex;
  align-items: flex-end;
  flex-direction: column;
}

.cart-item-controls > strong {
  font-size: 14px;
  font-weight: 600;
}

.cart-item-controls .quantity-control {
  margin-top: 16px;
}

.cart-remove {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  margin-top: 14px;
  padding: 0;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.cart-remove:disabled {
  cursor: wait;
  opacity: 0.5;
}

.cart-summary {
  position: sticky;
  top: 112px;
  padding: 30px;
  background: var(--store-sand);
}

.cart-summary h2 {
  margin: 14px 0 26px;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 32px;
  font-weight: 500;
}

.cart-checkout {
  width: 100%;
  margin-top: 28px;
}

.cart-checkout:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.cart-summary-note {
  margin: 16px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.7;
}

.cart-retry {
  margin-top: 18px;
}

@keyframes cart-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1180px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }

  .cart-summary {
    position: static;
  }
}

@media (max-width: 760px) {
  .cart-content {
    padding-bottom: 82px;
  }

  .cart-toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .cart-item {
    grid-template-columns: 18px 104px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }

  .cart-item-controls {
    grid-column: 2 / -1;
    align-items: center;
    flex-direction: row;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }

  .cart-item-controls .quantity-control {
    margin-top: 0;
  }

  .cart-remove {
    margin-top: 0;
  }

  .cart-item-copy > a {
    font-size: 21px;
  }

  .cart-summary {
    padding: 24px 20px;
  }
}
</style>
