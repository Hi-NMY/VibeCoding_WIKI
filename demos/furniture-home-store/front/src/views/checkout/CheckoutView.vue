<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingBag,
  Truck,
  X,
} from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import { createConsumerAddress, listConsumerAddresses } from '@/api/account/addresses'
import { previewConsumerOrder, submitConsumerOrder } from '@/api/commerce/orders'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useReveal } from '@/composables/useReveal'
import { useToast } from '@/composables/useToast'
import { formatPrice } from '@/data/catalog'
import { resolveMediaUrl } from '@/lib/catalog-presenter'
import { createIdempotencyKey } from '@/lib/order-presenter'
import { useCommerceStore } from '@/store/modules/commerce'

const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const { showToast } = useToast()
const pageRoot = ref(null)
useReveal(pageRoot)

const loading = ref(true)
const previewLoading = ref(false)
const submitting = ref(false)
const pageError = ref('')
const submitError = ref('')
const checkout = ref(null)
const selectedAddressId = ref('')
const deliveryMode = ref(2)
const addressDialogOpen = ref(false)
const addressFormOpen = ref(false)
const addressSaving = ref(false)
const priceDialogOpen = ref(false)
const resultDialogOpen = ref(false)
const priceDifferences = ref([])
const createdOrder = ref(null)
const submitKey = ref('')
const addressErrors = reactive({})

const newAddress = reactive({
  receiverName: '',
  mobile: '',
  province: '上海市',
  city: '上海市',
  district: '',
  detail: '',
  tag: '家',
  defaultAddress: false,
})

function parseItemIds(value) {
  const source = Array.isArray(value) ? value.join(',') : String(value || '')
  return source
    .split(',')
    .map((item) => Number(item))
    .filter((item) => Number.isSafeInteger(item) && item > 0)
}

const cartItemIds = computed(() => parseItemIds(route.query.items))
const cartSnapshot = computed(() =>
  commerce.serverCart.filter((item) => cartItemIds.value.includes(Number(item.cartItemId))),
)
const checkoutItems = computed(() =>
  checkout.value?.items?.length ? checkout.value.items : cartSnapshot.value,
)
const selectedAddress = computed(
  () =>
    commerce.addresses.find((address) => String(address.id) === String(selectedAddressId.value)) ??
    null,
)
const productAmount = computed(() => {
  if (checkout.value?.productAmount != null) {
    return Number(checkout.value.productAmount)
  }
  return checkoutItems.value.reduce(
    (total, item) => total + Number(item.salePrice || 0) * Number(item.quantity || 0),
    0,
  )
})
const serviceFee = computed(() => Number(checkout.value?.serviceFee || 0))
const payableAmount = computed(() => {
  if (checkout.value?.payableAmount != null) {
    return Number(checkout.value.payableAmount)
  }
  return productAmount.value + serviceFee.value
})
const canLoadCheckout = computed(() => cartItemIds.value.length > 0)

function normalizeAddress(address) {
  return {
    id: address.addressId,
    receiverName: address.receiverName,
    mobile: address.receiverMobile,
    province: address.province,
    city: address.city,
    district: address.district,
    detail: address.detailAddress,
    tag: address.addressTag || '地址',
    isDefault: address.defaultAddress,
  }
}

async function loadAddresses() {
  const result = await listConsumerAddresses()
  const addresses = (result || []).map(normalizeAddress)
  commerce.replaceAddresses(addresses)
  return addresses
}

function buildPriceDifferences(nextItems, baselineItems) {
  return nextItems.flatMap((item) => {
    const baseline = baselineItems.find(
      (entry) => String(entry.cartItemId) === String(item.cartItemId),
    )
    if (!baseline || Number(baseline.salePrice) === Number(item.salePrice)) {
      return []
    }
    return [
      {
        cartItemId: item.cartItemId,
        productName: item.productName,
        oldPrice: Number(baseline.salePrice),
        newPrice: Number(item.salePrice),
      },
    ]
  })
}

async function refreshPreview({ compare = true, showLatestToast = false } = {}) {
  if (!selectedAddress.value || !cartItemIds.value.length) return null
  previewLoading.value = true
  pageError.value = ''
  submitError.value = ''
  try {
    const baselineItems = checkout.value?.items?.length ? checkout.value.items : cartSnapshot.value
    const result = await previewConsumerOrder({
      cartItemIds: cartItemIds.value,
      addressId: Number(selectedAddress.value.id),
      deliveryMode: deliveryMode.value,
    })
    const differences = compare ? buildPriceDifferences(result.items || [], baselineItems) : []
    checkout.value = result
    submitKey.value = ''
    priceDifferences.value = differences
    if (differences.length) {
      priceDialogOpen.value = true
    } else if (showLatestToast) {
      showToast('价格、库存与服务费已更新')
    }
    return result
  } catch (error) {
    pageError.value = error?.message || '订单金额核算失败'
    return null
  } finally {
    previewLoading.value = false
  }
}

async function loadPage() {
  if (!canLoadCheckout.value) {
    loading.value = false
    return
  }
  loading.value = true
  pageError.value = ''
  try {
    const [, addresses] = await Promise.all([commerce.loadCart({ force: true }), loadAddresses()])
    const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0]
    selectedAddressId.value = defaultAddress?.id ? String(defaultAddress.id) : ''
    if (defaultAddress) {
      await refreshPreview({ compare: true })
    } else {
      addressDialogOpen.value = true
    }
  } catch (error) {
    pageError.value = error?.message || '订单确认页加载失败'
  } finally {
    loading.value = false
  }
}

async function chooseDeliveryMode(mode) {
  if (deliveryMode.value === mode || previewLoading.value) return
  deliveryMode.value = mode
  if (selectedAddress.value) {
    await refreshPreview({ compare: true })
  }
}

async function chooseAddress(address) {
  selectedAddressId.value = String(address.id)
  addressDialogOpen.value = false
  checkout.value = null
  await refreshPreview({ compare: true })
}

function resetAddressForm() {
  Object.assign(newAddress, {
    receiverName: '',
    mobile: '',
    province: '上海市',
    city: '上海市',
    district: '',
    detail: '',
    tag: '家',
    defaultAddress: commerce.addresses.length === 0,
  })
  Object.keys(addressErrors).forEach((key) => delete addressErrors[key])
}

function openAddressForm() {
  if (commerce.addresses.length >= 20) {
    showToast('地址数量已达到 20 条上限')
    return
  }
  resetAddressForm()
  addressFormOpen.value = true
}

function validateAddress() {
  Object.keys(addressErrors).forEach((key) => delete addressErrors[key])
  if (!newAddress.receiverName.trim()) {
    addressErrors.receiverName = '请输入收货人姓名'
  }
  if (!/^1[3-9]\d{9}$/.test(newAddress.mobile.trim())) {
    addressErrors.mobile = '请输入正确手机号'
  }
  if (!newAddress.province.trim()) addressErrors.province = '请输入省份'
  if (!newAddress.city.trim()) addressErrors.city = '请输入城市'
  if (!newAddress.district.trim()) addressErrors.district = '请输入所在区县'
  if (!newAddress.detail.trim()) addressErrors.detail = '请输入详细地址'
  return Object.keys(addressErrors).length === 0
}

async function saveAddress() {
  if (!validateAddress() || addressSaving.value) return
  addressSaving.value = true
  pageError.value = ''
  try {
    const result = await createConsumerAddress({
      receiverName: newAddress.receiverName.trim(),
      receiverMobile: newAddress.mobile.trim(),
      province: newAddress.province.trim(),
      city: newAddress.city.trim(),
      district: newAddress.district.trim(),
      detailAddress: newAddress.detail.trim(),
      addressTag: newAddress.tag.trim() || null,
      defaultAddress: commerce.addresses.length === 0 || newAddress.defaultAddress,
    })
    await loadAddresses()
    selectedAddressId.value = String(result.addressId)
    addressFormOpen.value = false
    addressDialogOpen.value = false
    checkout.value = null
    await refreshPreview({ compare: true })
    showToast('收货地址已新增并选中')
  } catch (error) {
    pageError.value = error?.message || '收货地址保存失败'
  } finally {
    addressSaving.value = false
  }
}

async function recalculate() {
  if (!selectedAddress.value) {
    addressDialogOpen.value = true
    return
  }
  await refreshPreview({ compare: true, showLatestToast: true })
}

function confirmCurrentPrice() {
  priceDialogOpen.value = false
  priceDifferences.value = []
  submitKey.value = ''
}

async function submitOrder() {
  if (submitting.value || previewLoading.value) return
  if (!selectedAddress.value) {
    addressDialogOpen.value = true
    return
  }
  if (!checkout.value) {
    await refreshPreview({ compare: true })
    if (!checkout.value) return
  }
  submitError.value = ''

  const latest = await refreshPreview({ compare: true })
  if (!latest) return
  if (priceDifferences.value.length) {
    priceDialogOpen.value = true
    return
  }

  submitting.value = true
  try {
    if (!submitKey.value) {
      submitKey.value = createIdempotencyKey('consumer-order')
    }
    createdOrder.value = await submitConsumerOrder({
      cartItemIds: cartItemIds.value,
      addressId: Number(selectedAddress.value.id),
      deliveryMode: deliveryMode.value,
      idempotencyKey: submitKey.value,
    })
    resultDialogOpen.value = true
    await commerce.loadCart({ force: true })
  } catch (error) {
    submitError.value = error?.message || '订单提交失败'
    pageError.value = error?.message || '订单提交失败'
    if (Number(error?.status) === 400) {
      submitKey.value = ''
    }
  } finally {
    submitting.value = false
  }
}

function goToOrder() {
  const orderId = createdOrder.value?.orderId
  resultDialogOpen.value = false
  if (orderId) router.push(`/account/orders/${orderId}`)
}

function goBackToCart() {
  const ids = cartItemIds.value.join(',')
  router.push({ path: '/cart', query: ids ? { selected: ids } : {} })
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = 'hidden'
}

onMounted(loadPage)
</script>

<template>
  <div ref="pageRoot" class="storefront-page checkout-page">
    <SiteHeader />

    <main class="inner-main">
      <section class="inner-hero inner-hero--compact storefront-shell">
        <div class="inner-hero-grid">
          <div class="inner-hero-copy reveal">
            <p class="storefront-eyebrow">CHECKOUT / 订单确认</p>
            <h1 class="storefront-title">确认这一单，<br />从地址到送达</h1>
            <p class="storefront-copy">
              确认收货地址、配送方式与商品明细，核对无误后提交订单。
            </p>
          </div>
          <aside class="inner-hero-aside reveal">
            <span>整单结算</span>
            <p>同一订单使用一个收货地址和一种配送方式，商品明细会随订单一起保存。</p>
          </aside>
        </div>
      </section>

      <section class="checkout-content storefront-shell">
        <button class="checkout-back" type="button" @click="goBackToCart">
          <ArrowLeft :size="16" :stroke-width="1.5" />
          返回购物车
        </button>

        <p v-if="pageError" class="field-error page-alert" role="alert">
          {{ pageError }}
        </p>

        <div v-if="loading" class="checkout-loading" aria-live="polite">
          <span></span>
          <p>正在核对地址与商品信息…</p>
        </div>

        <div v-else-if="!canLoadCheckout" class="empty-state">
          <PackageCheck :size="38" :stroke-width="1.3" />
          <h2>没有可结算的商品</h2>
          <p>请返回购物车勾选需要结算的商品，再进行订单确认。</p>
          <RouterLink class="storefront-button" to="/cart">返回购物车</RouterLink>
        </div>

        <div v-else-if="checkoutItems.length" class="checkout-layout">
          <div class="checkout-sections">
            <section class="checkout-section reveal">
              <div class="checkout-section-heading">
                <div>
                  <span>01</span>
                  <h2>收货地址</h2>
                </div>
                <button class="text-button" type="button" @click="addressDialogOpen = true">
                  选择或新增地址
                </button>
              </div>
              <button
                v-if="selectedAddress"
                class="checkout-address"
                type="button"
                @click="addressDialogOpen = true"
              >
                <MapPin :size="20" :stroke-width="1.5" />
                <div>
                  <strong>
                    {{ selectedAddress.receiverName }}
                    <span>{{ selectedAddress.tag }}</span>
                  </strong>
                  <p>
                    {{ selectedAddress.province }} {{ selectedAddress.city }}
                    {{ selectedAddress.district }} {{ selectedAddress.detail }}
                  </p>
                  <small>{{ selectedAddress.mobile }}</small>
                </div>
              </button>
              <button
                v-else
                class="checkout-address-empty"
                type="button"
                @click="addressDialogOpen = true"
              >
                <Plus :size="19" :stroke-width="1.5" />
                选择收货地址
              </button>
            </section>

            <section class="checkout-section reveal">
              <div class="checkout-section-heading">
                <div>
                  <span>02</span>
                  <h2>配送方式</h2>
                </div>
                <span v-if="previewLoading" class="checkout-checking">正在核算…</span>
              </div>
              <div class="delivery-options">
                <button
                  type="button"
                  :class="{ 'is-active': deliveryMode === 1 }"
                  :disabled="previewLoading"
                  @click="chooseDeliveryMode(1)"
                >
                  <Truck :size="22" :stroke-width="1.4" />
                  <div>
                    <strong>普通配送</strong>
                    <span>配送到收货地址，不包含安装服务。</span>
                  </div>
                  <small>¥0.00</small>
                  <Check v-if="deliveryMode === 1" :size="18" :stroke-width="1.6" />
                </button>
                <button
                  type="button"
                  :class="{ 'is-active': deliveryMode === 2 }"
                  :disabled="previewLoading"
                  @click="chooseDeliveryMode(2)"
                >
                  <PackageCheck :size="22" :stroke-width="1.4" />
                  <div>
                    <strong>送装一体</strong>
                    <span>包含配送、安装与基础现场清理。</span>
                  </div>
                  <small>
                    {{ deliveryMode === 2 && checkout ? formatPrice(serviceFee) : '结算时确认' }}
                  </small>
                  <Check v-if="deliveryMode === 2" :size="18" :stroke-width="1.6" />
                </button>
              </div>
            </section>

            <section class="checkout-section reveal">
              <div class="checkout-section-heading">
                <div>
                  <span>03</span>
                  <h2>商品确认</h2>
                </div>
                <button
                  class="text-button"
                  type="button"
                  :disabled="previewLoading || !selectedAddress"
                  @click="recalculate"
                >
                  <RefreshCw :size="14" :stroke-width="1.5" />
                  重新核算
                </button>
              </div>
              <div class="checkout-items">
                <article v-for="item in checkoutItems" :key="item.cartItemId" class="checkout-item">
                  <div class="checkout-item-image">
                    <img
                      v-if="item.imageUrl"
                      v-image-state
                      :src="resolveMediaUrl(item.imageUrl)"
                      :alt="item.productName"
                      loading="lazy"
                      @error="hideBrokenImage"
                    />
                    <ShoppingBag v-else :size="22" :stroke-width="1.3" />
                  </div>
                  <div>
                    <p>{{ item.specText }}</p>
                    <h3>{{ item.productName }}</h3>
                    <span>数量 {{ item.quantity }}</span>
                  </div>
                  <strong>
                    {{ formatPrice(Number(item.salePrice) * Number(item.quantity)) }}
                  </strong>
                </article>
              </div>
            </section>
          </div>

          <aside class="checkout-summary reveal">
            <p class="storefront-eyebrow">PAYMENT SUMMARY</p>
            <h2>订单金额</h2>
            <div class="summary-lines">
              <div class="summary-line">
                <span>商品金额</span>
                <strong>{{ formatPrice(productAmount) }}</strong>
              </div>
              <div class="summary-line">
                <span>送装服务费</span>
                <strong>{{ checkout ? formatPrice(serviceFee) : '待核算' }}</strong>
              </div>
              <div class="summary-line">
                <span>优惠</span>
                <strong>无</strong>
              </div>
              <div class="summary-line summary-line--total">
                <span>应付金额</span>
                <strong>{{ formatPrice(payableAmount) }}</strong>
              </div>
            </div>
            <p v-if="submitError" class="field-error checkout-submit-error">
              {{ submitError }}
            </p>
            <button
              class="storefront-button checkout-submit"
              type="button"
              :disabled="submitting || previewLoading || !selectedAddress"
              @click="submitOrder"
            >
              {{ submitting ? '正在提交…' : previewLoading ? '正在核算…' : '提交订单' }}
              <ArrowRight v-if="!submitting && !previewLoading" :size="17" :stroke-width="1.5" />
            </button>
            <p class="checkout-note">订单提交后请在 30 分钟内完成支付。</p>
          </aside>
        </div>

        <div v-else class="empty-state">
          <ShoppingBag :size="38" :stroke-width="1.3" />
          <h2>所选商品不可结算</h2>
          <p>所选商品可能已移除或暂时无法购买，请返回购物车重新选择。</p>
          <RouterLink class="storefront-button" to="/cart">返回购物车</RouterLink>
        </div>
      </section>
    </main>

    <AppFooter />

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="addressDialogOpen"
          class="modal-backdrop"
          @click.self="addressDialogOpen = false"
        ></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="addressDialogOpen"
          class="dialog dialog--wide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-dialog-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="address-dialog-title">选择收货地址</h2>
              <p>最多可保存 20 条地址，新增后会自动选中。</p>
            </div>
            <button
              class="icon-button"
              type="button"
              aria-label="关闭"
              @click="addressDialogOpen = false"
            >
              <X :size="18" :stroke-width="1.5" />
            </button>
          </header>

          <div v-if="!addressFormOpen" class="address-options">
            <button
              v-for="address in commerce.addresses"
              :key="address.id"
              type="button"
              :class="{ 'is-active': String(selectedAddressId) === String(address.id) }"
              @click="chooseAddress(address)"
            >
              <span>
                <strong>{{ address.receiverName }}</strong>
                <small>{{ address.tag }}</small>
                <em v-if="address.isDefault">默认</em>
              </span>
              <p>
                {{ address.province }} {{ address.city }} {{ address.district }}
                {{ address.detail }}
              </p>
              <small>{{ address.mobile }}</small>
              <Check
                v-if="String(selectedAddressId) === String(address.id)"
                :size="18"
                :stroke-width="1.6"
              />
            </button>
            <button
              class="address-add-button"
              type="button"
              :disabled="commerce.addresses.length >= 20"
              @click="openAddressForm"
            >
              <Plus :size="18" :stroke-width="1.5" />
              {{ commerce.addresses.length >= 20 ? '已达到地址上限' : '新增收货地址' }}
            </button>
          </div>

          <form v-else class="form-stack" novalidate @submit.prevent="saveAddress">
            <div class="field-grid">
              <div class="form-field" :class="{ 'has-error': addressErrors.receiverName }">
                <label for="checkout-receiver">收货人</label>
                <input
                  id="checkout-receiver"
                  v-model="newAddress.receiverName"
                  type="text"
                  maxlength="30"
                />
                <span v-if="addressErrors.receiverName" class="field-error">
                  {{ addressErrors.receiverName }}
                </span>
              </div>
              <div class="form-field" :class="{ 'has-error': addressErrors.mobile }">
                <label for="checkout-mobile">手机号</label>
                <input
                  id="checkout-mobile"
                  v-model="newAddress.mobile"
                  type="tel"
                  inputmode="numeric"
                  maxlength="11"
                />
                <span v-if="addressErrors.mobile" class="field-error">
                  {{ addressErrors.mobile }}
                </span>
              </div>
            </div>
            <div class="field-grid field-grid--three">
              <div class="form-field" :class="{ 'has-error': addressErrors.province }">
                <label for="checkout-province">省</label>
                <input id="checkout-province" v-model="newAddress.province" type="text" />
                <span v-if="addressErrors.province" class="field-error">
                  {{ addressErrors.province }}
                </span>
              </div>
              <div class="form-field" :class="{ 'has-error': addressErrors.city }">
                <label for="checkout-city">市</label>
                <input id="checkout-city" v-model="newAddress.city" type="text" />
                <span v-if="addressErrors.city" class="field-error">
                  {{ addressErrors.city }}
                </span>
              </div>
              <div class="form-field" :class="{ 'has-error': addressErrors.district }">
                <label for="checkout-district">区县</label>
                <input id="checkout-district" v-model="newAddress.district" type="text" />
                <span v-if="addressErrors.district" class="field-error">
                  {{ addressErrors.district }}
                </span>
              </div>
            </div>
            <div class="form-field" :class="{ 'has-error': addressErrors.detail }">
              <label for="checkout-detail">详细地址</label>
              <input id="checkout-detail" v-model="newAddress.detail" type="text" maxlength="120" />
              <span v-if="addressErrors.detail" class="field-error">
                {{ addressErrors.detail }}
              </span>
            </div>
            <div class="field-grid">
              <div class="form-field">
                <label for="checkout-tag">地址标签</label>
                <input id="checkout-tag" v-model="newAddress.tag" type="text" maxlength="10" />
              </div>
              <label class="inline-check address-default-check">
                <input v-model="newAddress.defaultAddress" type="checkbox" />
                设为默认地址
              </label>
            </div>
            <div class="dialog-actions">
              <button
                class="storefront-button storefront-button--ghost"
                type="button"
                @click="addressFormOpen = false"
              >
                返回地址列表
              </button>
              <button class="storefront-button" type="submit" :disabled="addressSaving">
                {{ addressSaving ? '正在保存…' : '保存并使用' }}
              </button>
            </div>
          </form>
        </section>
      </Transition>

      <Transition name="fade">
        <div v-if="priceDialogOpen" class="modal-backdrop"></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="priceDialogOpen"
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="price-dialog-title"
        >
          <header class="dialog-header">
            <div>
              <h2 id="price-dialog-title">商品价格已变化</h2>
              <p>请确认最新价格后再提交订单，系统不会静默使用旧价格。</p>
            </div>
          </header>
          <div class="price-change-list">
            <div v-for="item in priceDifferences" :key="item.cartItemId">
              <span>{{ item.productName }}</span>
              <small>原价 {{ formatPrice(item.oldPrice) }}</small>
              <strong>现价 {{ formatPrice(item.newPrice) }}</strong>
            </div>
          </div>
          <div class="dialog-actions">
            <button
              class="storefront-button storefront-button--ghost"
              type="button"
              @click="goBackToCart"
            >
              返回购物车
            </button>
            <button class="storefront-button" type="button" @click="confirmCurrentPrice">
              确认最新价格
            </button>
          </div>
        </section>
      </Transition>

      <Transition name="fade">
        <div v-if="resultDialogOpen" class="modal-backdrop"></div>
      </Transition>
      <Transition name="dialog">
        <section
          v-if="resultDialogOpen"
          class="dialog result-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-dialog-title"
        >
          <span class="result-icon">
            <Check :size="26" :stroke-width="1.5" />
          </span>
          <h2 id="result-dialog-title">订单已创建</h2>
          <p>订单号 {{ createdOrder?.orderNo || createdOrder?.orderId }}</p>
          <strong>{{ formatPrice(createdOrder?.payableAmount ?? 0) }}</strong>
          <small>订单已提交，请在 30 分钟内完成支付。</small>
          <div class="dialog-actions">
            <button
              class="storefront-button storefront-button--ghost"
              type="button"
              @click="router.push('/products')"
            >
              继续浏览
            </button>
            <button class="storefront-button" type="button" @click="goToOrder">
              查看订单并支付
              <ArrowRight :size="16" :stroke-width="1.5" />
            </button>
          </div>
        </section>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.checkout-page {
  background: linear-gradient(
    180deg,
    var(--store-sand) 0%,
    var(--store-porcelain) 24%,
    var(--store-porcelain) 88%,
    var(--store-sand) 100%
  );
}

.checkout-content {
  min-height: 480px;
  padding-bottom: 120px;
}

.checkout-back {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 26px;
  padding: 0;
  color: var(--store-ink-soft);
  background: transparent;
  border: 0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.page-alert {
  margin: 0 0 18px;
}

.checkout-loading {
  display: grid;
  min-height: 360px;
  place-items: center;
  align-content: center;
  gap: 18px;
  color: var(--store-ink-soft);
  font-size: 12px;
}

.checkout-loading span {
  width: 32px;
  height: 32px;
  border: 1px solid var(--store-line);
  border-top-color: var(--store-walnut);
  border-radius: 50%;
  animation: checkout-spin 800ms linear infinite;
}

.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 56px;
  align-items: start;
}

.checkout-sections {
  display: grid;
  gap: 24px;
}

.checkout-section {
  padding: 28px;
  background: rgb(251 248 244 / 76%);
}

.checkout-section-heading {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.checkout-section-heading > div {
  display: flex;
  gap: 14px;
  align-items: baseline;
}

.checkout-section-heading span {
  color: var(--store-walnut);
  font-size: 10px;
  font-weight: 700;
}

.checkout-section-heading h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 28px;
  font-weight: 500;
}

.checkout-checking {
  color: var(--store-ink-soft) !important;
  font-weight: 400 !important;
}

.checkout-address {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: 14px;
  width: 100%;
  padding: 20px;
  color: var(--store-ink);
  text-align: left;
  background: var(--store-sand);
  border: 1px solid transparent;
  font: inherit;
  cursor: pointer;
}

.checkout-address:hover {
  border-color: var(--store-line);
}

.checkout-address strong {
  font-size: 14px;
}

.checkout-address strong span {
  margin-left: 8px;
  padding: 3px 6px;
  color: var(--store-walnut);
  background: rgb(122 86 61 / 10%);
  font-size: 9px;
  font-weight: 500;
}

.checkout-address p {
  margin: 9px 0 0;
  color: var(--store-ink-soft);
  font-size: 12px;
  line-height: 1.7;
}

.checkout-address small {
  display: block;
  margin-top: 8px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.checkout-address-empty {
  display: flex;
  gap: 9px;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 82px;
  color: var(--store-ink-soft);
  background: transparent;
  border: 1px dashed var(--store-line);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.delivery-options {
  display: grid;
  gap: 10px;
}

.delivery-options button {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto 20px;
  gap: 14px;
  align-items: center;
  padding: 18px;
  color: var(--store-ink);
  text-align: left;
  background: var(--store-sand);
  border: 1px solid transparent;
  font: inherit;
  cursor: pointer;
}

.delivery-options button.is-active {
  border-color: var(--store-walnut);
}

.delivery-options button:disabled {
  cursor: wait;
  opacity: 0.62;
}

.delivery-options strong,
.delivery-options span {
  display: block;
}

.delivery-options strong {
  font-size: 13px;
}

.delivery-options span {
  margin-top: 5px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.delivery-options small {
  color: var(--store-ink-soft);
  font-size: 11px;
}

.checkout-items {
  border-top: 1px solid var(--store-line);
}

.checkout-item {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding-block: 18px;
  border-bottom: 1px solid var(--store-line);
}

.checkout-item-image {
  display: grid;
  width: 112px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  place-items: center;
  color: var(--store-ink-soft);
  background: #e7dfd6;
}

.checkout-item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.checkout-item p {
  overflow: hidden;
  margin: 0;
  color: var(--store-ink-soft);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-item h3 {
  overflow: hidden;
  margin: 8px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 21px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkout-item span {
  display: block;
  margin-top: 7px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.checkout-item > strong {
  font-size: 13px;
}

.checkout-summary {
  position: sticky;
  top: 112px;
  padding: 30px;
  background: var(--store-sand);
}

.checkout-summary h2 {
  margin: 14px 0 26px;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 32px;
  font-weight: 500;
}

.checkout-submit {
  width: 100%;
  margin-top: 28px;
}

.checkout-submit:disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.checkout-submit-error {
  margin: 18px 0 0;
}

.checkout-note {
  margin: 15px 0 0;
  color: var(--store-ink-soft);
  font-size: 10px;
  line-height: 1.7;
}

.address-options {
  display: grid;
  gap: 10px;
}

.address-options > button:not(.address-add-button) {
  position: relative;
  display: block;
  width: 100%;
  padding: 18px;
  color: var(--store-ink);
  text-align: left;
  background: var(--store-sand);
  border: 1px solid transparent;
  font: inherit;
  cursor: pointer;
}

.address-options > button.is-active {
  border-color: var(--store-walnut);
}

.address-options > button > span {
  display: flex;
  gap: 8px;
  align-items: center;
}

.address-options strong {
  font-size: 13px;
}

.address-options small {
  color: var(--store-ink-soft);
  font-size: 10px;
}

.address-options em {
  padding: 3px 6px;
  color: var(--store-walnut);
  background: rgb(122 86 61 / 10%);
  font-size: 8px;
  font-style: normal;
}

.address-options p {
  margin: 9px 0;
  color: var(--store-ink-soft);
  font-size: 11px;
  line-height: 1.65;
}

.address-options > button > svg {
  position: absolute;
  top: 18px;
  right: 18px;
  color: var(--store-moss);
}

.address-add-button {
  display: flex;
  gap: 9px;
  align-items: center;
  justify-content: center;
  min-height: 64px;
  color: var(--store-ink);
  background: transparent;
  border: 1px dashed var(--store-line);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.address-add-button:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.address-default-check {
  align-self: end;
  min-height: 46px;
}

.price-change-list {
  display: grid;
  border-top: 1px solid var(--store-line);
}

.price-change-list > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--store-line);
  font-size: 12px;
}

.price-change-list small {
  color: var(--store-ink-soft);
}

.price-change-list strong {
  color: var(--store-moss);
}

.result-dialog {
  display: grid;
  justify-items: center;
  text-align: center;
}

.result-icon {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-moss);
  border-radius: 50%;
}

.result-dialog h2 {
  margin: 22px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 34px;
  font-weight: 500;
}

.result-dialog > p {
  margin: 10px 0 0;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.result-dialog > strong {
  margin-top: 24px;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 42px;
  font-weight: 500;
}

.result-dialog > small {
  margin-top: 8px;
  color: var(--store-ink-soft);
  font-size: 10px;
}

.result-dialog .dialog-actions {
  width: 100%;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 180ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dialog-enter-active,
.dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
  transform: translate(-50%, -46%);
}

@keyframes checkout-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1180px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .checkout-summary {
    position: static;
  }
}

@media (max-width: 760px) {
  .checkout-content {
    padding-bottom: 82px;
  }

  .checkout-section {
    padding: 22px 18px;
  }

  .checkout-section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .delivery-options button {
    grid-template-columns: 24px minmax(0, 1fr) 18px;
  }

  .delivery-options small {
    grid-column: 2;
  }

  .checkout-item {
    grid-template-columns: 82px minmax(0, 1fr);
  }

  .checkout-item-image {
    width: 82px;
  }

  .checkout-item > strong {
    grid-column: 2;
  }

  .price-change-list > div {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .dialog-enter-from,
  .dialog-leave-to {
    transform: translateY(24px);
  }
}
</style>
