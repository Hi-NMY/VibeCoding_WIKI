<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  CreditCard,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  X,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { getAddresses } from '@/api/account/addresses'
import { previewCheckout } from '@/api/trade/cart'
import { createOrder, payOrder } from '@/api/trade/orders'
import { showToast } from '@/composables/useToast'
import { formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const items = ref([])
const addresses = ref([])
const fulfillment = ref(1)
const selectedAddress = ref(null)
const addressDrawerOpen = ref(false)
const usePoints = ref(false)
const pointsInput = ref(0)
const paymentOpen = ref(false)
const loading = ref(true)
const previewing = ref(false)
const creatingOrder = ref(false)
const paying = ref(false)
const paymentDone = ref(false)
const previewError = ref('')
const benefit = ref(null)
const store = ref(null)
const createdOrder = ref(null)
const paymentResult = ref(null)
const pickupContact = reactive({
  name: '',
  phone: '',
})

const subtotal = computed(() =>
  Number(benefit.value?.itemAmount ?? items.value.reduce(
    (total, item) => total + Number(item.lineAmount),
    0,
  )),
)
const maxPoints = computed(() => Number(benefit.value?.maxPointsUsable || 0))
const pointsBalance = computed(() => Number(benefit.value?.pointsBalance || 0))
const pointsDiscount = computed(() => Number(benefit.value?.pointsDiscountAmount || 0))
const total = computed(() => {
  if (createdOrder.value) return Number(createdOrder.value.cashPayableAmount)
  return benefit.value ? subtotal.value - pointsDiscount.value : subtotal.value
})
const ready = computed(() =>
  Boolean(benefit.value && items.value.length && items.value.every((item) => item.available)),
)
const orderLocked = computed(() => Boolean(createdOrder.value))
const discountPercent = computed(() =>
  Math.round(Number(benefit.value?.pointsDiscountRate || 0) * 100),
)
const pointsMultiplier = computed(() =>
  Number(benefit.value?.pointsMultiplier || 1).toFixed(1),
)

onMounted(async () => {
  try {
    addresses.value = (await getAddresses()) || []
    selectedAddress.value =
      addresses.value.find((address) => address.isDefault) || addresses.value[0] || null
    await refreshPreview()
  } catch (error) {
    previewError.value = error?.message || '结算信息加载失败'
  } finally {
    loading.value = false
  }
})

function addressRegion(address) {
  return [address?.province, address?.city, address?.district]
    .filter(Boolean)
    .join(' ')
}

async function refreshPreview() {
  if (previewing.value || paymentDone.value) return
  previewing.value = true
  previewError.value = ''
  try {
    const result = await previewCheckout({
      fulfillmentType: fulfillment.value,
      addressId: fulfillment.value === 1 ? selectedAddress.value?.id : null,
      pickupContactName: fulfillment.value === 2 ? pickupContact.name : null,
      pickupContactPhone: fulfillment.value === 2 ? pickupContact.phone : null,
      pointsToUse: usePoints.value ? Number(pointsInput.value) || 0 : 0,
    })
    items.value = (result.items || []).map((item) => ({
      ...item,
      imageUrl: resolveProductImage(item.productName, item.imageUrl),
    }))
    benefit.value = {
      ...result.benefit,
      itemAmount: result.itemAmount,
    }
    store.value = result.store
  } catch (error) {
    previewError.value = error?.message || '结算信息刷新失败'
  } finally {
    previewing.value = false
  }
}

async function chooseFulfillment(type) {
  if (orderLocked.value || fulfillment.value === type) return
  fulfillment.value = type
  await refreshPreview()
}

async function chooseAddress(address) {
  selectedAddress.value = address
  addressDrawerOpen.value = false
  showToast(`已选择：${addressRegion(address)} ${address.detailAddress}`, 'success')
  await refreshPreview()
}

async function togglePoints() {
  if (orderLocked.value) return
  usePoints.value = !usePoints.value
  pointsInput.value = usePoints.value ? maxPoints.value : 0
  await refreshPreview()
}

async function applyPoints() {
  if (!usePoints.value || orderLocked.value) return
  const numeric = Math.max(0, Math.min(maxPoints.value, Math.floor(Number(pointsInput.value) || 0)))
  pointsInput.value = numeric
  await refreshPreview()
}

async function preparePayment() {
  if (!ready.value || previewing.value || creatingOrder.value || paying.value) return
  if (fulfillment.value === 1 && !selectedAddress.value) {
    showToast('请先选择收货地址')
    return
  }
  if (fulfillment.value === 2) {
    if (!pickupContact.name.trim()) {
      showToast('请输入自提联系人')
      return
    }
    if (!/^1\d{10}$/.test(pickupContact.phone.trim())) {
      showToast('请输入正确的自提手机号')
      return
    }
  }
  if (createdOrder.value) {
    paymentOpen.value = true
    return
  }
  creatingOrder.value = true
  try {
    createdOrder.value = await createOrder({
      fulfillmentType: fulfillment.value,
      addressId: fulfillment.value === 1 ? selectedAddress.value.id : null,
      pickupContactName: fulfillment.value === 2 ? pickupContact.name.trim() : null,
      pickupContactPhone: fulfillment.value === 2 ? pickupContact.phone.trim() : null,
      pointsToUse: usePoints.value ? Number(pointsInput.value) || 0 : 0,
    })
    window.dispatchEvent(new CustomEvent('pet-toy-store:cart-updated'))
    paymentOpen.value = true
  } catch (error) {
    showToast(error?.message || '订单创建失败')
    await refreshPreview()
  } finally {
    creatingOrder.value = false
  }
}

async function confirmPayment() {
  if (paying.value || !createdOrder.value) return
  paying.value = true
  try {
    paymentResult.value = await payOrder(createdOrder.value.id)
    paymentDone.value = true
    paymentOpen.value = false
    showToast('支付成功，订单已进入处理流程', 'success')
  } catch (error) {
    showToast(error?.message || '支付失败，请稍后重试')
  } finally {
    paying.value = false
  }
}
</script>

<template>
  <div class="checkout-page">
    <AppHeader />

    <main class="checkout-main">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/cart">我的玩具袋</RouterLink>
        <ChevronRight :size="14" aria-hidden="true" />
        <span>结算</span>
      </nav>

      <section v-if="loading" class="checkout-state">
        <RefreshCw :size="28" class="spinning" aria-hidden="true" />
        <p>正在确认商品与付款信息…</p>
      </section>

      <section v-else-if="!items.length" class="checkout-state">
        <h2>没有可结算的商品。</h2>
        <p>{{ previewError || '请返回玩具袋选择要结算的商品。' }}</p>
        <RouterLink to="/cart">返回我的玩具袋</RouterLink>
      </section>

      <template v-else-if="!paymentDone">
        <header class="checkout-heading">
          <div>
            <p class="eyebrow">CHECKOUT</p>
            <h1>确认这一单。</h1>
            <p>核对商品、收货方式和积分使用，确认后完成支付。</p>
          </div>
          <ol class="checkout-steps" aria-label="结算步骤">
            <li class="active"><span>01</span>确认信息</li>
            <li><span>02</span>确认支付</li>
            <li><span>03</span>订单完成</li>
          </ol>
        </header>

        <p v-if="previewError" class="preview-alert">{{ previewError }}</p>
        <div class="checkout-layout">
          <div class="checkout-flow">
            <section class="flow-card">
              <header class="flow-title">
                <span>01</span>
                <div>
                  <p>ORDER ITEMS</p>
                  <h2>确认商品</h2>
                </div>
                <small>{{ items.length }} 种商品</small>
              </header>

              <div class="checkout-items">
                <article v-for="item in items" :key="item.cartItemId">
                  <RouterLink :to="`/products/${item.productId}`">
                    <img :src="item.imageUrl" :alt="item.productName" loading="lazy" />
                  </RouterLink>
                  <div class="item-copy">
                    <span>{{ item.available ? '可结算' : '不可结算' }}</span>
                    <h3>{{ item.productName }}</h3>
                    <p>{{ item.specText }}</p>
                    <small>{{ item.unavailableReason || `小计 ${formatMoney(item.lineAmount)}` }}</small>
                  </div>
                  <div class="item-price">
                    <strong>{{ formatMoney(item.unitPrice) }}</strong>
                    <span>× {{ item.quantity }}</span>
                  </div>
                </article>
              </div>
            </section>

            <section class="flow-card">
              <header class="flow-title">
                <span>02</span>
                <div>
            <p>RECEIVE YOUR ORDER</p>
                  <h2>收货方式</h2>
                </div>
                <small>选择其中一种</small>
              </header>

              <div class="fulfillment-tabs" role="tablist" aria-label="收货方式">
                <button
                  type="button"
                  :class="{ active: fulfillment === 1 }"
                  :disabled="orderLocked || previewing"
                  @click="chooseFulfillment(1)"
                >
                  <Truck :size="20" aria-hidden="true" />
                  <span><strong>快递配送</strong><small>送到收货地址</small></span>
                </button>
                <button
                  type="button"
                  :class="{ active: fulfillment === 2 }"
                  :disabled="orderLocked || previewing"
                  @click="chooseFulfillment(2)"
                >
                  <Store :size="20" aria-hidden="true" />
                  <span><strong>门店自提</strong><small>到店核验自提码</small></span>
                </button>
              </div>

              <div v-if="fulfillment === 1 && selectedAddress" class="address-card">
                <div class="address-icon"><MapPin :size="20" aria-hidden="true" /></div>
                <div>
                  <span class="address-label">默认收货地址</span>
                  <h3>{{ selectedAddress.recipientName }} · {{ selectedAddress.phone }}</h3>
                  <p>{{ addressRegion(selectedAddress) }} {{ selectedAddress.detailAddress }}</p>
                </div>
                <button
                  type="button"
                  :disabled="orderLocked"
                  @click="addressDrawerOpen = true"
                >
                  更换地址
                </button>
              </div>

              <div v-else-if="fulfillment === 1" class="missing-address">
                <MapPin :size="22" aria-hidden="true" />
                <div>
                  <strong>还没有收货地址</strong>
                  <p>新增地址后返回结算页继续支付。</p>
                </div>
                <RouterLink to="/account/addresses">去新增地址</RouterLink>
              </div>

              <div v-else class="pickup-card">
                <div class="store-row">
                  <div class="address-icon"><Store :size="20" aria-hidden="true" /></div>
                  <div>
                    <span class="address-label">固定自提门店</span>
                    <h3>{{ store?.storeName || '固定自提门店' }}</h3>
                    <p>
                      {{ store?.addressText || '正在读取门店信息' }}
                      <template v-if="store?.businessHours"> · {{ store.businessHours }}</template>
                    </p>
                  </div>
                </div>
                <div class="contact-grid">
                  <label>
                    自提联系人
                    <input
                      v-model="pickupContact.name"
                      type="text"
                      autocomplete="name"
                      :disabled="orderLocked"
                    />
                  </label>
                  <label>
                    联系手机号
                    <input
                      v-model="pickupContact.phone"
                      type="tel"
                      autocomplete="tel"
                      :disabled="orderLocked"
                    />
                  </label>
                </div>
              </div>
            </section>

            <section class="flow-card">
              <header class="flow-title">
                <span>03</span>
                <div>
                  <p>POINTS</p>
                  <h2>积分抵扣</h2>
                </div>
                <small>可用 {{ pointsBalance.toLocaleString('zh-CN') }} 积分</small>
              </header>

              <button
                class="points-toggle"
                type="button"
                :class="{ active: usePoints }"
                :disabled="orderLocked || previewing"
                @click="togglePoints"
              >
                <span class="points-check">
                  <Check v-if="usePoints" :size="15" aria-hidden="true" />
                  <Circle v-else :size="15" aria-hidden="true" />
                </span>
                <span>
                  <strong>使用积分抵扣</strong>
                  <small>
                    100 积分 = ¥1，{{ benefit?.memberLevelName || '当前会员' }}最高可抵扣商品金额的
                    {{ discountPercent }}%
                  </small>
                </span>
                <b>{{ formatMoney(pointsDiscount) }}</b>
              </button>

              <div v-if="usePoints" class="points-input-row">
                <label for="points">使用积分</label>
                <input
                  id="points"
                  v-model.number="pointsInput"
                  type="number"
                  min="0"
                  :max="maxPoints"
                  step="1"
                  :disabled="orderLocked || previewing"
                  @change="applyPoints"
                />
                <span>本次最多可用 {{ maxPoints }} 积分</span>
              </div>
            </section>

            <p class="checkout-note">
              <ShieldCheck :size="17" aria-hidden="true" />
              支付成功后可在“我的订单”中查看备货、物流或自提进度。
            </p>
          </div>

          <aside class="order-summary">
            <div class="summary-label"><PackageCheck :size="18" aria-hidden="true" />订单摘要</div>
            <h2>这一单，刚刚好。</h2>
            <dl>
              <div><dt>商品金额</dt><dd>{{ formatMoney(subtotal) }}</dd></div>
              <div><dt>积分抵扣</dt><dd>-{{ formatMoney(pointsDiscount) }}</dd></div>
              <div><dt>配送费用</dt><dd>{{ fulfillment === 2 ? '到店自提' : '¥0' }}</dd></div>
            </dl>
            <div class="summary-total">
              <span>应付总额</span>
              <strong>{{ formatMoney(total) }}</strong>
            </div>
            <button
              class="pay-button"
              type="button"
              :disabled="!ready || previewing || creatingOrder || paying"
              @click="preparePayment"
            >
              <CreditCard :size="18" aria-hidden="true" />
              {{
                creatingOrder
                  ? '正在创建订单…'
                  : previewing
                    ? '正在核对金额…'
                    : createdOrder
                      ? '继续支付'
                      : '提交订单并支付'
              }}
            </button>
            <p v-if="createdOrder" class="order-locked-note">
              订单 {{ createdOrder.orderNo }} 已创建，请在 15 分钟内完成支付。
            </p>
            <div class="summary-meta">
              <span><Check :size="14" aria-hidden="true" />价格已锁定</span>
              <span><Check :size="14" aria-hidden="true" />商品可售</span>
              <span><Check :size="14" aria-hidden="true" />积分已记录</span>
            </div>
          </aside>
        </div>
      </template>

      <section v-else class="payment-success">
        <div class="success-mark"><CheckCircle2 :size="48" stroke-width="1.4" aria-hidden="true" /></div>
        <p class="eyebrow">PAYMENT COMPLETE</p>
        <h1>支付成功。</h1>
        <p class="success-copy">
          订单 <b>{{ createdOrder?.orderNo }}</b> 已支付，备货、物流或自提进度可在订单中查看。
        </p>
        <div class="success-summary">
          <span>实付金额<strong>{{ formatMoney(paymentResult?.amount || total) }}</strong></span>
          <span>当前会员<strong>{{ benefit?.memberLevelName }}</strong></span>
          <span>收货方式<strong>{{ fulfillment === 2 ? '门店自提' : '快递配送' }}</strong></span>
        </div>
        <p class="success-note">
          消费积分将在订单完成后按当前 {{ pointsMultiplier }}× 倍率发放。
        </p>
        <div class="success-actions">
          <RouterLink class="primary-action" to="/account/orders">查看我的订单</RouterLink>
          <RouterLink class="secondary-action" to="/products">继续逛玩具</RouterLink>
        </div>
      </section>
    </main>

    <Transition name="drawer">
      <div v-if="addressDrawerOpen" class="drawer-layer">
        <button class="drawer-backdrop" type="button" aria-label="关闭地址选择" @click="addressDrawerOpen = false"></button>
        <aside class="address-drawer">
          <header>
            <div>
              <p>DELIVERY ADDRESS</p>
              <h2>选择收货地址</h2>
            </div>
            <button type="button" aria-label="关闭" @click="addressDrawerOpen = false">
              <X :size="20" aria-hidden="true" />
            </button>
          </header>
          <div class="address-list">
            <button
              v-for="address in addresses"
              :key="address.id"
              type="button"
              :class="{ selected: selectedAddress?.id === address.id }"
              @click="chooseAddress(address)"
            >
              <span class="address-tag">{{ address.isDefault ? '默认' : '地址' }}</span>
              <span class="address-copy">
                <strong>{{ address.recipientName }} · {{ address.phone }}</strong>
                <small>{{ addressRegion(address) }} {{ address.detailAddress }}</small>
              </span>
              <Check
                v-if="selectedAddress?.id === address.id"
                :size="17"
                aria-hidden="true"
              />
            </button>
            <p v-if="!addresses.length" class="drawer-empty">还没有保存过收货地址。</p>
          </div>
          <RouterLink class="new-address" to="/account/addresses">+ 新增收货地址</RouterLink>
        </aside>
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="paymentOpen" class="modal-layer">
        <button class="modal-backdrop" type="button" aria-label="取消支付" @click="paymentOpen = false"></button>
        <section class="pay-dialog" role="dialog" aria-modal="true" aria-labelledby="pay-title">
          <span class="pay-icon"><CreditCard :size="24" aria-hidden="true" /></span>
          <p class="dialog-eyebrow">PAYMENT CONFIRMATION</p>
          <h2 id="pay-title">确认支付</h2>
          <p>本次支付 <strong>{{ formatMoney(total) }}</strong>，支付后可查看订单处理进度。</p>
          <div class="pay-methods">
            <span class="selected"><Sparkles :size="18" aria-hidden="true" />在线支付</span>
          </div>
          <div class="dialog-actions">
            <button type="button" @click="paymentOpen = false">稍后支付</button>
            <button class="confirm-pay" type="button" :disabled="paying" @click="confirmPayment">
              <span v-if="paying" class="spinner" aria-hidden="true"></span>
              {{ paying ? '正在支付…' : '确认支付' }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.checkout-page {
  background: var(--canvas);
  min-height: 100vh;
}

.checkout-main {
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 28px var(--page-gutter) 110px;
}

.checkout-state {
  align-items: center;
  background: #fffdf8;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  margin-top: 28px;
  min-height: 440px;
  padding: 52px 24px;
  text-align: center;
}

.checkout-state h2,
.checkout-state p {
  margin: 0;
}

.checkout-state p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
}

.checkout-state a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 900;
  margin-top: 8px;
  padding: 13px 17px;
  text-decoration: none;
}

.spinning {
  animation: spin 0.8s linear infinite;
}

.breadcrumb {
  align-items: center;
  color: var(--muted-ink);
  display: flex;
  font-size: 12px;
  gap: 5px;
}

.breadcrumb a {
  color: var(--ink);
  font-weight: 800;
  text-decoration: none;
}

.checkout-heading {
  align-items: end;
  border-bottom: 1px solid var(--line);
  display: flex;
  gap: 30px;
  justify-content: space-between;
  padding: 38px 0 32px;
}

.eyebrow {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 14px;
}

.checkout-heading h1,
.payment-success h1 {
  font-size: clamp(62px, 5.2vw, 118px);
  letter-spacing: clamp(-7px, -0.4vw, -3px);
  line-height: 0.98;
  margin: 0;
}

.checkout-heading > div > p:last-child {
  color: var(--muted-ink);
  font-size: 15px;
  line-height: 1.7;
  margin: 18px 0 0;
}

.preview-alert {
  background: #f8ded6;
  border-radius: 9px;
  color: #8e3d2a;
  font-size: 12px;
  margin: 18px 0 0;
  padding: 11px 13px;
}

.checkout-steps {
  display: flex;
  gap: 22px;
  list-style: none;
  margin: 0 0 7px;
  padding: 0;
}

.checkout-steps li {
  color: #5f6e78;
  font-size: 11px;
}

.checkout-steps span {
  color: var(--coral-ink);
  display: block;
  font-weight: 900;
  margin-bottom: 5px;
}

.checkout-steps li.active {
  color: var(--ink);
  font-weight: 900;
}

.checkout-layout {
  align-items: start;
  display: grid;
  gap: clamp(34px, 4vw, 72px);
  grid-template-columns: minmax(0, 1fr) 380px;
  margin-top: 30px;
}

.checkout-flow {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.flow-card {
  background: #fffdf8;
  border-radius: 18px;
  padding: clamp(22px, 2.2vw, 36px);
}

.flow-title {
  align-items: center;
  display: flex;
  gap: 15px;
}

.flow-title > span {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
}

.flow-title p {
  color: var(--muted-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1.6px;
  margin: 0 0 4px;
}

.flow-title h2 {
  font-size: 23px;
  margin: 0;
}

.flow-title > small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-left: auto;
}

.checkout-items {
  border-top: 1px solid var(--line);
  margin-top: 22px;
}

.checkout-items article {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 18px;
  grid-template-columns: 118px minmax(0, 1fr) auto;
  padding: 16px 0;
}

.checkout-items article:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.checkout-items img {
  aspect-ratio: 1;
  border-radius: 10px;
  object-fit: cover;
  width: 100%;
}

.item-copy > span {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
}

.item-copy h3 {
  font-size: 20px;
  margin: 5px 0 0;
}

.item-copy p,
.item-copy small {
  color: var(--muted-ink);
  display: block;
  font-size: 12px;
  margin: 5px 0 0;
}

.item-price {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.item-price strong {
  color: var(--coral-ink);
  font-size: 20px;
}

.item-price span {
  color: var(--muted-ink);
  font-size: 11px;
}

.fulfillment-tabs {
  display: grid;
  gap: 10px;
  grid-template-columns: 1fr 1fr;
  margin-top: 22px;
}

.fulfillment-tabs button {
  align-items: center;
  background: var(--canvas);
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 11px;
  min-height: 70px;
  padding: 13px 15px;
  text-align: left;
}

.fulfillment-tabs button.active {
  background: #fffdf8;
  border-color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink);
}

.fulfillment-tabs button:disabled {
  cursor: not-allowed;
  opacity: 0.64;
}

.fulfillment-tabs strong,
.fulfillment-tabs small {
  display: block;
}

.fulfillment-tabs strong {
  font-size: 13px;
}

.fulfillment-tabs small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 3px;
}

.address-card,
.pickup-card {
  background: var(--canvas);
  border-radius: 12px;
  margin-top: 14px;
  padding: 18px;
}

.address-card {
  align-items: center;
  display: grid;
  gap: 14px;
  grid-template-columns: auto 1fr auto;
}

.address-icon {
  align-items: center;
  background: var(--sun);
  border-radius: 10px;
  display: flex;
  height: 42px;
  justify-content: center;
  width: 42px;
}

.address-label {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
}

.address-card h3,
.store-row h3 {
  font-size: 15px;
  margin: 5px 0 0;
}

.address-card p,
.store-row p {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}

.address-card > button {
  background: transparent;
  border: 0;
  color: var(--coral-ink);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
}

.address-card > button:disabled {
  color: var(--muted-ink);
  cursor: not-allowed;
}

.missing-address {
  align-items: center;
  background: #fff4d5;
  border-radius: 12px;
  display: grid;
  gap: 12px;
  grid-template-columns: auto 1fr auto;
  margin-top: 14px;
  padding: 16px;
}

.missing-address svg {
  color: #735000;
}

.missing-address strong {
  display: block;
  font-size: 13px;
}

.missing-address p {
  color: #735000;
  font-size: 11px;
  margin: 4px 0 0;
}

.missing-address a {
  color: #735000;
  font-size: 11px;
  font-weight: 900;
}

.store-row {
  align-items: center;
  display: flex;
  gap: 14px;
}

.contact-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: 1fr 1fr;
  margin-top: 18px;
}

.contact-grid label,
.points-input-row label {
  color: var(--muted-ink);
  font-size: 11px;
  font-weight: 800;
}

.contact-grid input,
.points-input-row input {
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--ink);
  display: block;
  font: inherit;
  font-size: 16px;
  margin-top: 7px;
  min-height: 45px;
  padding: 0 12px;
  width: 100%;
}

.points-toggle {
  align-items: center;
  background: var(--canvas);
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  gap: 12px;
  grid-template-columns: auto 1fr auto;
  margin-top: 22px;
  padding: 15px;
  text-align: left;
  width: 100%;
}

.points-toggle.active {
  border-color: var(--mint);
}

.points-toggle:disabled {
  cursor: not-allowed;
  opacity: 0.64;
}

.points-check {
  align-items: center;
  background: #fffdf8;
  border-radius: 50%;
  color: #2f6f67;
  display: flex;
  height: 26px;
  justify-content: center;
  width: 26px;
}

.points-toggle strong,
.points-toggle small {
  display: block;
}

.points-toggle strong {
  font-size: 13px;
}

.points-toggle small {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.5;
  margin-top: 3px;
}

.points-toggle > b {
  color: var(--coral-ink);
  font-size: 17px;
}

.points-input-row {
  align-items: end;
  display: grid;
  gap: 12px;
  grid-template-columns: 130px 170px 1fr;
  margin-top: 13px;
}

.points-input-row > span {
  color: var(--muted-ink);
  font-size: 11px;
  padding-bottom: 13px;
}

.checkout-note {
  align-items: flex-start;
  color: var(--muted-ink);
  display: flex;
  font-size: 11px;
  gap: 8px;
  line-height: 1.7;
  margin: 4px 2px 0;
}

.checkout-note svg {
  color: #2f6f67;
  flex-shrink: 0;
}

.order-summary {
  background: var(--ink);
  border-radius: 20px;
  color: #fff;
  padding: 30px;
  position: sticky;
  top: 110px;
}

.summary-label {
  align-items: center;
  color: var(--sun);
  display: flex;
  font-size: 12px;
  font-weight: 900;
  gap: 8px;
  letter-spacing: 1px;
}

.order-summary h2 {
  font-size: clamp(32px, 2.2vw, 46px);
  letter-spacing: -1.8px;
  margin: 22px 0 28px;
}

.order-summary dl {
  border-bottom: 1px solid rgba(255, 255, 255, 0.15);
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  margin: 0;
  padding: 12px 0;
}

.order-summary dl div {
  display: flex;
  font-size: 13px;
  justify-content: space-between;
  padding: 8px 0;
}

.order-summary dt {
  color: rgba(255, 255, 255, 0.6);
}

.order-summary dd {
  margin: 0;
}

.summary-total {
  align-items: end;
  display: flex;
  justify-content: space-between;
  margin-top: 24px;
}

.summary-total span {
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
}

.summary-total strong {
  color: var(--sun);
  font-size: 42px;
  line-height: 1;
}

.pay-button {
  align-items: center;
  background: var(--sun);
  border: 0;
  border-radius: 9px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 14px;
  font-weight: 900;
  gap: 8px;
  justify-content: center;
  margin-top: 24px;
  min-height: 52px;
  width: 100%;
}

.pay-button:disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.order-locked-note {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
  line-height: 1.6;
  margin: 12px 0 0;
  padding: 10px 11px;
}

.summary-meta {
  color: rgba(255, 255, 255, 0.52);
  display: flex;
  flex-wrap: wrap;
  font-size: 11px;
  gap: 10px 14px;
  margin-top: 16px;
}

.summary-meta span {
  align-items: center;
  display: inline-flex;
  gap: 4px;
}

.payment-success {
  align-items: center;
  background: #fffdf8;
  border-radius: 22px;
  display: flex;
  flex-direction: column;
  margin-top: 30px;
  min-height: 650px;
  padding: 70px 30px;
  text-align: center;
}

.success-mark {
  align-items: center;
  background: var(--mint);
  border-radius: 50%;
  color: #1f5d55;
  display: flex;
  height: 96px;
  justify-content: center;
  margin-bottom: 28px;
  width: 96px;
}

.payment-success h1 {
  font-size: 82px;
}

.success-copy {
  color: var(--muted-ink);
  font-size: 15px;
  line-height: 1.8;
  margin: 14px 0 0;
  max-width: 620px;
}

.success-copy b {
  color: var(--ink);
}

.success-summary {
  border-bottom: 1px solid var(--line);
  border-top: 1px solid var(--line);
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 30px;
  max-width: 760px;
  padding: 20px 0;
  width: 100%;
}

.success-summary span {
  color: var(--muted-ink);
  font-size: 12px;
}

.success-summary strong {
  color: var(--ink);
  display: block;
  font-size: 22px;
  margin-top: 8px;
}

.success-actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
}

.success-note {
  color: var(--muted-ink);
  font-size: 12px;
  margin: 16px 0 0;
}

.success-actions a {
  border-radius: 8px;
  font-size: 13px;
  font-weight: 900;
  padding: 14px 19px;
  text-decoration: none;
}

.primary-action {
  background: var(--ink);
  color: #fff;
}

.secondary-action {
  background: var(--canvas);
  color: var(--ink);
}

.drawer-layer,
.modal-layer {
  inset: 0;
  position: fixed;
  z-index: 110;
}

.drawer-backdrop,
.modal-backdrop {
  background: rgba(24, 37, 46, 0.46);
  border: 0;
  inset: 0;
  position: absolute;
  width: 100%;
}

.address-drawer {
  background: var(--canvas);
  box-shadow: -20px 0 60px rgba(37, 54, 69, 0.2);
  height: 100%;
  max-width: 440px;
  overflow-y: auto;
  padding: 24px;
  position: absolute;
  right: 0;
  top: 0;
  width: min(92vw, 440px);
}

.address-drawer > header {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.address-drawer header p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0 0 6px;
}

.address-drawer h2 {
  font-size: 28px;
  margin: 0;
}

.address-drawer header button {
  align-items: center;
  background: #fffdf8;
  border: 0;
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.address-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 26px;
}

.drawer-empty {
  color: var(--muted-ink);
  font-size: 12px;
  margin: 8px 0 0;
  padding: 18px;
  text-align: center;
}

.address-list button {
  align-items: center;
  background: #fffdf8;
  border: 1px solid transparent;
  border-radius: 12px;
  color: var(--ink);
  cursor: pointer;
  display: grid;
  gap: 11px;
  grid-template-columns: auto 1fr auto auto;
  padding: 16px;
  text-align: left;
}

.address-list button.selected {
  border-color: var(--mint);
}

.address-tag,
.default-tag {
  border-radius: 6px;
  font-size: 11px;
  font-weight: 900;
  padding: 5px 8px;
}

.address-tag {
  background: var(--sun);
}

.default-tag {
  background: rgba(104, 201, 190, 0.2);
  color: #2f6f67;
}

.address-copy strong,
.address-copy small {
  display: block;
}

.address-copy strong {
  font-size: 13px;
}

.address-copy small {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.55;
  margin-top: 4px;
}

.new-address {
  border: 1px dashed var(--line);
  border-radius: 10px;
  color: var(--coral-ink);
  display: block;
  font-size: 12px;
  font-weight: 900;
  margin-top: 14px;
  padding: 15px;
  text-align: center;
  text-decoration: none;
}

.modal-layer {
  align-items: center;
  display: flex;
  justify-content: center;
  padding: 20px;
}

.pay-dialog {
  background: #fffdf8;
  border-radius: 18px;
  max-width: 460px;
  padding: 34px;
  position: relative;
  width: 100%;
}

.pay-icon {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  height: 54px;
  justify-content: center;
  width: 54px;
}

.dialog-eyebrow {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 20px 0 8px;
}

.pay-dialog h2 {
  font-size: 30px;
  margin: 0;
}

.pay-dialog > p:not(.dialog-eyebrow) {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
  margin: 12px 0 0;
}

.pay-dialog strong {
  color: var(--coral-ink);
  font-size: 18px;
}

.pay-methods {
  margin-top: 20px;
}

.pay-methods span {
  align-items: center;
  background: rgba(104, 201, 190, 0.16);
  border: 1px solid var(--mint);
  border-radius: 9px;
  color: #255d57;
  display: flex;
  font-size: 13px;
  font-weight: 800;
  gap: 8px;
  padding: 14px;
}

.dialog-actions {
  display: grid;
  gap: 9px;
  grid-template-columns: 1fr 1fr;
  margin-top: 24px;
}

.dialog-actions button {
  background: var(--canvas);
  border: 0;
  border-radius: 8px;
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 900;
  min-height: 46px;
}

.dialog-actions .confirm-pay {
  align-items: center;
  background: var(--ink);
  color: #fff;
  display: flex;
  gap: 8px;
  justify-content: center;
}

.spinner {
  animation: spin 0.8s linear infinite;
  border: 2px solid rgba(255, 255, 255, 0.32);
  border-radius: 50%;
  border-top-color: #fff;
  height: 16px;
  width: 16px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.drawer-enter-active,
.drawer-leave-active,
.modal-enter-active,
.modal-leave-active {
  transition: opacity 190ms ease;
}

.drawer-enter-from,
.drawer-leave-to,
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 1100px) {
  .checkout-layout {
    grid-template-columns: minmax(0, 1fr) 330px;
  }
}

@media (max-width: 900px) {
  .checkout-main {
    padding: 24px 20px 74px;
  }

  .checkout-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .checkout-heading h1 {
    font-size: 58px;
    letter-spacing: -4px;
  }

  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .order-summary {
    position: static;
  }

  .checkout-steps {
    width: 100%;
  }

  .checkout-steps li {
    flex: 1;
  }
}

@media (max-width: 600px) {
  .checkout-main {
    padding-inline: 16px;
  }

  .checkout-heading h1 {
    font-size: 51px;
  }

  .flow-card {
    padding: 20px 17px;
  }

  .checkout-items article {
    grid-template-columns: 84px minmax(0, 1fr) auto;
    gap: 12px;
  }

  .fulfillment-tabs,
  .contact-grid,
  .points-input-row {
    grid-template-columns: 1fr;
  }

  .address-card {
    align-items: start;
    grid-template-columns: auto 1fr;
  }

  .address-card > button {
    grid-column: 2;
    justify-self: start;
  }

  .checkout-steps {
    gap: 12px;
  }

  .checkout-steps li {
    font-size: 11px;
  }

  .success-summary {
    gap: 18px;
    grid-template-columns: 1fr;
  }

  .success-actions {
    flex-direction: column;
    width: 100%;
  }

  .success-actions a {
    text-align: center;
  }

  .payment-success {
    padding-inline: 20px;
  }

  .payment-success h1 {
    font-size: 58px;
  }

  .address-list button {
    grid-template-columns: auto 1fr auto;
  }

  .address-list button > svg {
    display: none;
  }

  .dialog-actions {
    grid-template-columns: 1fr;
  }
}
</style>
