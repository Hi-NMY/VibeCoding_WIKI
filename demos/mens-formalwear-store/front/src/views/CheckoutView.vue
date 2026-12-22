<template>
  <div class="portal-page checkout-page">
    <SiteHeader />
    <main class="portal-container checkout-main">
      <header>
        <p class="portal-kicker">CHECKOUT / 结算</p>
        <h1 class="portal-title">确认订单信息</h1>
        <p class="portal-lead">提交前会再次确认商品、地址、优惠券和库存状态。</p>
      </header>

      <div class="checkout-layout">
        <div class="checkout-content">
          <section class="checkout-section">
            <div class="portal-section-head">
              <h2>收货地址</h2>
              <button v-if="addresses.length" type="button" @click="addressDrawerOpen = true">
                选择其他地址
              </button>
            </div>
            <article v-if="selectedAddress" class="selected-address">
              <span class="portal-badge is-info">{{
                selectedAddress.isDefault ? '默认地址' : '常用地址'
              }}</span>
              <h3>{{ selectedAddress.receiverName }} · {{ selectedAddress.mobile }}</h3>
              <p>
                {{ selectedAddress.province }} {{ selectedAddress.city }}
                {{ selectedAddress.district }} {{ selectedAddress.detail }}
              </p>
            </article>
            <div v-else-if="!pageLoading" class="address-empty">
              <div>
                <h3>还没有可用的收货地址</h3>
                <p>新增地址后即可继续确认订单。</p>
              </div>
              <button class="portal-button" type="button" @click="openAddressModal">
                新增地址
              </button>
            </div>
          </section>

          <section class="checkout-section">
            <div class="portal-section-head">
              <h2>商品清单</h2>
              <span>{{ checkoutQuantity }} 件商品</span>
            </div>
            <div v-if="previewLoading" class="checkout-loading">
              <span></span>
              <p>正在确认商品、库存和优惠信息</p>
            </div>
            <article v-for="item in checkoutItems" :key="item.cartItemId" class="checkout-item">
              <img :src="item.image" :alt="item.productName" />
              <div>
                <p>FORMAL COLLECTION</p>
                <h3>{{ item.productName }}</h3>
                <span>{{ item.colorName }} / {{ item.sizeName }} · 数量 {{ item.quantity }}</span>
              </div>
              <strong>{{ formatMoney(item.paidAmount) }}</strong>
            </article>
            <div v-if="previewError" class="checkout-error">
              <p>{{ previewError }}</p>
              <router-link to="/cart">返回购物车调整</router-link>
            </div>
          </section>

          <section class="checkout-section">
            <div class="portal-section-head">
              <h2>优惠与礼赠</h2>
            </div>
            <button class="checkout-option" type="button" @click="couponModalOpen = true">
              <div>
                <span>优惠券</span>
                <strong>{{ selectedCoupon ? selectedCoupon.name : '未选择优惠券' }}</strong>
              </div>
              <span>{{
                selectedCoupon ? `-${formatMoney(selectedCoupon.amount)}` : '选择可用券'
              }}</span>
              <ChevronRight :size="17" :stroke-width="1.6" />
            </button>

            <div class="gift-option">
              <label>
                <input v-model="giftEnabled" type="checkbox" />
                <span>使用免费礼盒包装与祝福卡</span>
              </label>
              <div v-if="giftEnabled" class="gift-fields">
                <div class="portal-field">
                  <span>包装类型</span>
                  <div class="portal-choice-row">
                    <button
                      v-for="packType in giftPackTypes"
                      :key="packType"
                      type="button"
                      :class="{ active: gift.packType === packType }"
                      @click="gift.packType = packType"
                    >
                      {{ packType }}
                    </button>
                  </div>
                </div>
                <label class="portal-field is-full">
                  <span>祝福卡内容</span>
                  <textarea
                    v-model="gift.message"
                    class="portal-textarea"
                    maxlength="120"
                    placeholder="写下不超过 120 字的祝福"
                  ></textarea>
                </label>
                <label class="hide-price">
                  <input v-model="gift.hidePrice" type="checkbox" />
                  <span>礼盒内隐藏商品价格</span>
                </label>
              </div>
            </div>
          </section>
        </div>

        <aside class="checkout-summary">
          <p class="portal-kicker">PAYMENT SUMMARY</p>
          <h2>应付明细</h2>
          <dl>
            <div>
              <dt>商品金额</dt>
              <dd>{{ formatMoney(productAmount) }}</dd>
            </div>
            <div>
              <dt>优惠抵扣</dt>
              <dd>-{{ formatMoney(discountAmount) }}</dd>
            </div>
            <div>
              <dt>运费</dt>
              <dd>¥0.00</dd>
            </div>
            <div class="total">
              <dt>应付金额</dt>
              <dd>{{ formatMoney(payableAmount) }}</dd>
            </div>
          </dl>
          <button
            class="portal-button portal-button-primary submit-order"
            type="button"
            :disabled="
              pageLoading || submitting || previewLoading || !preview || Boolean(previewError)
            "
            @click="submitOrder"
          >
            {{ submitting ? '正在提交' : '提交订单' }}
            <ArrowUpRight :size="17" :stroke-width="1.6" />
          </button>
          <p>提交后生成待支付订单，并进入模拟收银台。</p>
        </aside>
      </div>
    </main>
    <AppFooter />

    <Teleport to="body">
      <Transition name="portal-fade">
        <div v-if="addressDrawerOpen" class="portal-drawer-layer">
          <button
            class="portal-drawer-backdrop"
            type="button"
            aria-label="关闭地址选择"
            @click="addressDrawerOpen = false"
          ></button>
          <aside class="portal-drawer">
            <header class="portal-dialog-head">
              <div>
                <p>ADDRESS BOOK</p>
                <h2>选择收货地址</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭地址选择"
                @click="addressDrawerOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <div class="address-options">
              <button
                v-for="address in addresses"
                :key="address.id"
                type="button"
                :class="{ active: selectedAddress.id === address.id }"
                @click="selectAddress(address)"
              >
                <span v-if="address.isDefault" class="portal-badge is-info">默认</span>
                <strong>{{ address.receiverName }} · {{ address.mobile }}</strong>
                <p>
                  {{ address.province }} {{ address.city }} {{ address.district }}
                  {{ address.detail }}
                </p>
              </button>
            </div>
            <button
              class="portal-button portal-button-primary add-address"
              type="button"
              @click="openAddressModal"
            >
              新增收货地址
            </button>
          </aside>
        </div>
      </Transition>

      <Transition name="portal-fade">
        <div v-if="couponModalOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭优惠券选择"
            @click="couponModalOpen = false"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>AVAILABLE COUPONS</p>
                <h2>选择优惠券</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭优惠券选择"
                @click="couponModalOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <div class="coupon-options">
              <button
                type="button"
                :class="{ active: !selectedCoupon }"
                @click="selectCoupon(null)"
              >
                <span>不使用优惠券</span>
                <small>按原价结算</small>
              </button>
              <button
                v-for="coupon in couponOptions"
                :key="coupon.id"
                type="button"
                :class="{ active: selectedCoupon?.id === coupon.id }"
                :disabled="!coupon.usable"
                @click="selectCoupon(coupon)"
              >
                <strong>¥{{ coupon.amount }}</strong>
                <span>{{ coupon.name }}</span>
                <small>
                  {{
                    coupon.usable
                      ? `满 ${coupon.threshold} 可用 · ${coupon.scopeLabel}`
                      : coupon.unavailableReason
                  }}
                </small>
              </button>
            </div>
          </section>
        </div>
      </Transition>

      <Transition name="portal-fade">
        <div v-if="addressModalOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭新增地址"
            @click="addressModalOpen = false"
          ></button>
          <form class="portal-modal" @submit.prevent="saveAddress">
            <header class="portal-dialog-head">
              <div>
                <p>NEW ADDRESS</p>
                <h2>新增收货地址</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭新增地址"
                @click="addressModalOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <div class="portal-form-grid address-form">
              <label class="portal-field"
                ><span>收货人</span
                ><input
                  v-model="newAddress.receiverName"
                  class="portal-input"
                  placeholder="请输入姓名"
                /><small v-if="addressErrors.receiverName" class="portal-field-error">{{
                  addressErrors.receiverName
                }}</small></label
              >
              <label class="portal-field"
                ><span>手机号</span
                ><input
                  v-model="newAddress.mobile"
                  class="portal-input"
                  placeholder="请输入手机号"
                /><small v-if="addressErrors.mobile" class="portal-field-error">{{
                  addressErrors.mobile
                }}</small></label
              >
              <label class="portal-field"
                ><span>省市区</span
                ><input
                  v-model="newAddress.region"
                  class="portal-input"
                  placeholder="例如：上海市 上海市 静安区"
                /><small v-if="addressErrors.region" class="portal-field-error">{{
                  addressErrors.region
                }}</small></label
              >
              <label class="portal-field"
                ><span>详细地址</span
                ><input
                  v-model="newAddress.detail"
                  class="portal-input"
                  placeholder="街道、门牌号、楼层房间号"
                /><small v-if="addressErrors.detail" class="portal-field-error">{{
                  addressErrors.detail
                }}</small></label
              >
              <label class="default-address-check is-full">
                <input v-model="newAddress.isDefault" type="checkbox" />
                <span>设为默认地址</span>
              </label>
            </div>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="addressModalOpen = false">
                取消
              </button>
              <button class="portal-button portal-button-primary" type="submit">保存地址</button>
            </div>
          </form>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpRight, ChevronRight, X } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import { getCustomerAddresses, saveCustomerAddress } from '@/api/account/addresses'
import { previewCheckout } from '@/api/commerce/checkout'
import { createOrder } from '@/api/commerce/orders'
import { formatMoney } from '@/utils/format'
import { useCartStore } from '@/store/modules/cart'

const router = useRouter()
const cartStore = useCartStore()
const { showToast } = useToast()
const addresses = ref([])
const selectedAddressId = ref('')
const preview = ref(null)
const selectedCouponId = ref(null)
const previewLoading = ref(false)
const pageLoading = ref(true)
const submitting = ref(false)
const previewError = ref('')
const giftPackTypes = ['经典礼盒', '深海蓝礼盒']
const addressDrawerOpen = ref(false)
const couponModalOpen = ref(false)
const addressModalOpen = ref(false)
const activeOverlay = computed(() =>
  addressDrawerOpen.value
    ? 'address-drawer'
    : couponModalOpen.value
      ? 'coupon'
      : addressModalOpen.value
        ? 'address'
        : '',
)
const giftEnabled = ref(false)
const gift = reactive({ packType: '经典礼盒', message: '', hidePrice: false })
const newAddress = reactive({
  receiverName: '',
  mobile: '',
  region: '',
  detail: '',
  isDefault: false,
})
const addressErrors = reactive({
  receiverName: '',
  mobile: '',
  region: '',
  detail: '',
})

const selectedAddress = computed(
  () => addresses.value.find((address) => address.id === selectedAddressId.value) ?? null,
)
const checkoutItems = computed(() => preview.value?.items ?? [])
const checkoutQuantity = computed(() =>
  checkoutItems.value.reduce((total, item) => total + item.quantity, 0),
)
const couponOptions = computed(() => preview.value?.coupons ?? [])
const selectedCoupon = computed(
  () => couponOptions.value.find((coupon) => coupon.id === selectedCouponId.value) ?? null,
)
const productAmount = computed(() => Number(preview.value?.productAmount ?? 0))

function dismissActiveOverlay() {
  if (addressModalOpen.value) {
    addressModalOpen.value = false
  } else if (couponModalOpen.value) {
    couponModalOpen.value = false
  } else {
    addressDrawerOpen.value = false
  }
}

usePortalOverlayGroup(activeOverlay, dismissActiveOverlay)
const discountAmount = computed(() => Number(preview.value?.discountAmount ?? 0))
const payableAmount = computed(() => Number(preview.value?.payableAmount ?? 0))

document.title = '结算 · 正式男士正装'

function toViewAddress(address) {
  return {
    id: address.id,
    receiverName: address.receiverName,
    mobile: address.mobile,
    provinceCode: address.provinceCode,
    province: address.provinceName,
    cityCode: address.cityCode,
    city: address.cityName,
    districtCode: address.districtCode,
    district: address.districtName,
    detail: address.detailAddress,
    postalCode: address.postalCode,
    isDefault: address.defaultAddress,
  }
}

function errorMessage(error) {
  return (
    error?.response?.data?.message ??
    error?.data?.message ??
    error?.message ??
    '请求失败，请稍后重试'
  )
}

async function loadAddresses() {
  const rows = await getCustomerAddresses()
  addresses.value = rows.map(toViewAddress)
  const preferred =
    addresses.value.find((address) => address.isDefault) ?? addresses.value[0] ?? null
  selectedAddressId.value = preferred?.id ?? ''
}

async function refreshPreview() {
  if (!selectedAddressId.value) {
    preview.value = null
    previewError.value = ''
    return
  }
  try {
    previewLoading.value = true
    previewError.value = ''
    preview.value = await previewCheckout({
      addressId: selectedAddressId.value,
      userCouponId: selectedCouponId.value,
      giftEnabled: giftEnabled.value,
      giftPackType: giftEnabled.value ? gift.packType : null,
      giftMessage: giftEnabled.value ? gift.message || null : null,
      hidePrice: giftEnabled.value ? gift.hidePrice : false,
    })
    if (
      selectedCouponId.value &&
      !preview.value.coupons.some((coupon) => coupon.id === selectedCouponId.value && coupon.usable)
    ) {
      selectedCouponId.value = null
    }
  } catch (error) {
    preview.value = null
    previewError.value = errorMessage(error)
  } finally {
    previewLoading.value = false
  }
}

async function loadCheckout() {
  try {
    pageLoading.value = true
    await loadAddresses()
    await refreshPreview()
  } catch (error) {
    previewError.value = errorMessage(error)
  } finally {
    pageLoading.value = false
  }
}

async function selectAddress(address) {
  selectedAddressId.value = address.id
  addressDrawerOpen.value = false
  await refreshPreview()
  showToast('收货地址已更新')
}

async function selectCoupon(coupon) {
  if (coupon && !coupon.usable) {
    showToast(coupon.unavailableReason || '优惠券当前不可用', 'error')
    return
  }
  selectedCouponId.value = coupon?.id ?? null
  couponModalOpen.value = false
  await refreshPreview()
  showToast(coupon ? '优惠券已选择' : '已取消优惠券')
}

function openAddressModal() {
  addressDrawerOpen.value = false
  Object.assign(newAddress, {
    receiverName: '',
    mobile: '',
    region: '',
    detail: '',
    isDefault: addresses.value.length === 0,
  })
  Object.keys(addressErrors).forEach((key) => {
    addressErrors[key] = ''
  })
  addressModalOpen.value = true
}

async function saveAddress() {
  addressErrors.receiverName = newAddress.receiverName ? '' : '请输入收货人姓名'
  addressErrors.mobile = /^1\d{10}$/.test(newAddress.mobile.replace(/\s/g, ''))
    ? ''
    : '请输入正确手机号'
  addressErrors.region = newAddress.region.trim() ? '' : '请输入省市区'
  addressErrors.detail = newAddress.detail ? '' : '请输入详细地址'
  if (Object.values(addressErrors).some(Boolean)) {
    return
  }
  const parts = newAddress.region.trim().split(/\s+/)
  const province = parts[0] || '上海市'
  const city = parts[1] || province
  const district = parts[2] || '未设置'
  try {
    const saved = await saveCustomerAddress({
      id: null,
      receiverName: newAddress.receiverName,
      mobile: newAddress.mobile,
      provinceCode: `P-${province}`,
      provinceName: province,
      cityCode: `C-${city}`,
      cityName: city,
      districtCode: `D-${district}`,
      districtName: district,
      detailAddress: newAddress.detail,
      postalCode: null,
      defaultAddress: newAddress.isDefault,
    })
    addressModalOpen.value = false
    await loadAddresses()
    selectedAddressId.value = saved?.id ?? selectedAddressId.value
    await refreshPreview()
    showToast('收货地址已保存')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

async function submitOrder() {
  if (!selectedAddress.value) {
    showToast('请选择收货地址', 'error')
    return
  }
  if (!preview.value || previewError.value) {
    showToast(previewError.value || '订单信息尚未准备完成', 'error')
    return
  }
  try {
    submitting.value = true
    const order = await createOrder({
      addressId: selectedAddress.value.id,
      userCouponId: selectedCouponId.value,
      giftEnabled: giftEnabled.value,
      giftPackType: giftEnabled.value ? gift.packType : null,
      giftMessage: giftEnabled.value ? gift.message || null : null,
      hidePrice: giftEnabled.value ? gift.hidePrice : false,
      requestNo: crypto.randomUUID(),
    })
    await cartStore.loadCart()
    showToast('订单已提交，请完成模拟支付')
    await router.push(`/payment/${order.id}`)
  } catch (error) {
    showToast(errorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(loadCheckout)
</script>

<style scoped>
.checkout-main {
  padding-top: 142px;
  padding-bottom: 120px;
}

.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: clamp(36px, 5vw, 80px);
  align-items: start;
  margin-top: 52px;
}

.checkout-content {
  display: grid;
  gap: 42px;
}

.checkout-section .portal-section-head button,
.checkout-section .portal-section-head span {
  padding: 0;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  font-size: 12px;
}

.selected-address {
  padding: 22px 0;
  border-bottom: 1px solid var(--portal-line);
}

.selected-address h3 {
  margin: 15px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 600;
}

.selected-address p {
  margin: 10px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
  line-height: 1.7;
}

.address-empty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  margin-top: 18px;
  padding: 22px 0;
  border-bottom: 1px solid var(--portal-line);
}

.address-empty h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 600;
}

.address-empty p {
  margin: 8px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

.checkout-loading {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 100px;
  color: var(--portal-muted);
  border-bottom: 1px solid var(--portal-line);
  font-size: 13px;
}

.checkout-loading span {
  width: 22px;
  height: 22px;
  border: 2px solid rgba(2, 23, 62, 0.16);
  border-top-color: var(--portal-ink);
  border-radius: 50%;
  animation: checkout-spin 800ms linear infinite;
}

.checkout-loading p {
  margin: 0;
}

.checkout-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 18px;
  padding: 18px;
  color: #8f3f30;
  background: #f8efed;
  font-size: 13px;
}

.checkout-error p {
  margin: 0;
}

.checkout-error a {
  flex: 0 0 auto;
  text-decoration: underline;
  text-underline-offset: 4px;
}

@keyframes checkout-spin {
  to {
    transform: rotate(360deg);
  }
}

.checkout-item {
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px 0;
  border-bottom: 1px solid var(--portal-line);
}

.checkout-item img {
  width: 90px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.checkout-item p {
  margin: 0 0 7px;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.checkout-item h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 21px;
  font-weight: 600;
}

.checkout-item span {
  display: block;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
}

.checkout-item > strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 14px;
  font-weight: 500;
}

.checkout-option {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 18px;
  align-items: center;
  width: 100%;
  min-height: 72px;
  padding: 0 4px;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--portal-line);
  text-align: left;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.checkout-option:active {
  transform: scale(0.99);
}

.checkout-option span {
  display: block;
  color: var(--portal-muted);
  font-size: 12px;
}

.checkout-option strong {
  display: block;
  margin-top: 6px;
  font-size: 14px;
}

.gift-option {
  padding: 20px 4px 0;
}

.gift-option > label,
.hide-price {
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--portal-muted);
  font-size: 13px;
}

.gift-option input,
.hide-price input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

.gift-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 20px;
}

.gift-fields .is-full {
  grid-column: 1 / -1;
}

.checkout-summary {
  position: sticky;
  top: 24px;
  padding: 28px;
  color: #fff;
  background: var(--portal-ink);
}

.checkout-summary .portal-kicker,
.checkout-summary > p {
  color: #bec6d2;
}

.checkout-summary h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 34px;
  font-weight: 600;
}

.checkout-summary dl {
  margin: 24px 0 0;
}

.checkout-summary dl > div {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 0;
  color: #bec6d2;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 13px;
}

.checkout-summary dt,
.checkout-summary dd {
  margin: 0;
}

.checkout-summary .total {
  align-items: baseline;
  color: #fff;
}

.checkout-summary .total dd {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 28px;
}

.submit-order {
  width: 100%;
  margin-top: 22px;
  color: var(--portal-ink);
  background: var(--portal-orange);
  border-color: var(--portal-orange);
}

.checkout-summary > p {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.6;
}

.address-options {
  display: grid;
  gap: 12px;
  margin-top: 22px;
}

.address-options button {
  padding: 18px;
  text-align: left;
  background: #fff;
  border: 1px solid var(--portal-line);
}

.address-options button.active {
  border-color: var(--portal-ink);
}

.address-options strong {
  display: block;
  margin-top: 10px;
  font-size: 14px;
}

.address-options p {
  margin: 8px 0 0;
  color: var(--portal-muted);
  font-size: 12px;
  line-height: 1.7;
}

.add-address {
  width: 100%;
  margin-top: 20px;
}

.coupon-options {
  display: grid;
  gap: 10px;
  margin-top: 22px;
}

.coupon-options button {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 16px;
  padding: 16px;
  text-align: left;
  background: #fff;
  border: 1px solid var(--portal-line);
}

.coupon-options button.active {
  border-color: var(--portal-ink);
}

.coupon-options button:disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.coupon-options strong {
  grid-row: 1 / 3;
  align-self: center;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 26px;
  font-weight: 400;
}

.coupon-options span {
  font-size: 14px;
  font-weight: 600;
}

.coupon-options small {
  color: var(--portal-muted);
  font-size: 12px;
}

.address-form {
  margin-top: 22px;
}

.default-address-check {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--portal-muted);
  font-size: 13px;
}

.default-address-check input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

@media (max-width: 1100px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .checkout-summary {
    position: static;
  }
}

@media (max-width: 900px) {
  .checkout-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .checkout-item {
    grid-template-columns: 76px minmax(0, 1fr);
    align-items: start;
  }

  .checkout-item img {
    width: 76px;
    grid-row: 1 / span 2;
  }

  .checkout-item h3 {
    overflow-wrap: anywhere;
  }

  .checkout-item > strong {
    grid-column: 2;
    margin-top: 4px;
  }

  .gift-fields {
    grid-template-columns: 1fr;
  }

  .gift-fields .is-full {
    grid-column: auto;
  }

  .address-empty {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
