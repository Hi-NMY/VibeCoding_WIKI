<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Check,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { showToast } from '@/composables/useToast'
import {
  getCart,
  removeCartItem,
  updateCartItem,
} from '@/api/trade/cart'
import { formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const router = useRouter()
const items = ref([])
const removeTarget = ref(null)
const loading = ref(true)
const loadError = ref('')
const busyIds = ref(new Set())

const availableItems = computed(() => items.value.filter((item) => item.available))
const selectedItems = computed(() => items.value.filter((item) => item.selected && item.available))
const allSelected = computed(
  () =>
    availableItems.value.length > 0 &&
    availableItems.value.every((item) => item.selected),
)
const subtotal = computed(() =>
  selectedItems.value.reduce((total, item) => total + item.price * item.quantity, 0),
)
const totalCount = computed(() =>
  selectedItems.value.reduce((total, item) => total + item.quantity, 0),
)

onMounted(loadCart)

async function loadCart() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await getCart()
    items.value = (result || []).map((item) => ({
      id: item.id,
      productId: item.productId,
      skuId: item.skuId,
      productName: item.productName,
      skuNo: item.skuNo,
      specText: item.specText || '默认规格',
      imageUrl: resolveProductImage(item.productName, item.imageUrl),
      price: Number(item.price),
      quantity: Number(item.quantity),
      stock: Number(item.stock),
      selected: Boolean(item.selected),
      available: Boolean(item.available),
      unavailableReason: item.unavailableReason || '',
    }))
    notifyCartChanged()
  } catch (error) {
    loadError.value = error?.message || '购物车加载失败'
  } finally {
    loading.value = false
  }
}

function markBusy(itemId, busy) {
  const next = new Set(busyIds.value)
  busy ? next.add(itemId) : next.delete(itemId)
  busyIds.value = next
}

function isBusy(itemId) {
  return busyIds.value.has(itemId)
}

async function toggleAll() {
  const next = !allSelected.value
  const changed = availableItems.value.filter((item) => item.selected !== next)
  try {
    await Promise.all(
      changed.map((item) =>
        updateCartItem({ cartItemId: item.id, selected: next }),
      ),
    )
    changed.forEach((item) => {
      item.selected = next
    })
    notifyCartChanged()
  } catch (error) {
    showToast(error?.message || '选择状态更新失败')
  }
}

async function toggleItem(item, selected) {
  if (!item.available || isBusy(item.id)) {
    item.selected = false
    return
  }
  markBusy(item.id, true)
  try {
    await updateCartItem({ cartItemId: item.id, selected })
    item.selected = selected
  } catch (error) {
    showToast(error?.message || '选择状态更新失败')
    await loadCart()
  } finally {
    markBusy(item.id, false)
  }
}

async function changeQuantity(item, delta) {
  if (!item.available || isBusy(item.id)) return
  const quantity = Math.max(1, Math.min(item.stock, item.quantity + delta))
  if (quantity === item.quantity) return
  markBusy(item.id, true)
  try {
    await updateCartItem({ cartItemId: item.id, quantity })
    item.quantity = quantity
    notifyCartChanged()
  } catch (error) {
    showToast(error?.message || '数量更新失败')
    await loadCart()
  } finally {
    markBusy(item.id, false)
  }
}

function requestRemove(item) {
  removeTarget.value = item
}

async function confirmRemove() {
  if (!removeTarget.value) return
  const target = removeTarget.value
  markBusy(target.id, true)
  try {
    await removeCartItem(target.id)
    items.value = items.value.filter((item) => item.id !== target.id)
    notifyCartChanged()
    removeTarget.value = null
    showToast(`${target.productName} 已从玩具袋移除`, 'success')
  } catch (error) {
    showToast(error?.message || '移除失败')
  } finally {
    markBusy(target.id, false)
  }
}

function checkout() {
  if (!selectedItems.value.length) return
  router.push('/checkout')
}

function notifyCartChanged() {
  window.dispatchEvent(new CustomEvent('pet-toy-store:cart-updated'))
}
</script>

<template>
  <div class="cart-page">
    <AppHeader />

    <main class="cart-main">
      <header class="cart-heading">
        <div>
          <p class="section-kicker">YOUR TOY BAG</p>
          <h1>我的玩具袋。</h1>
          <p>确认数量与规格后，再前往结算。失效商品不会计入合计。</p>
        </div>
        <RouterLink to="/products">继续挑选玩具 →</RouterLink>
      </header>

      <section v-if="loading" class="cart-state">
        <RefreshCw :size="28" class="spinning" aria-hidden="true" />
        <p>正在整理你的玩具袋…</p>
      </section>

      <section v-else-if="loadError" class="cart-state">
        <h2>购物车暂时没有加载出来。</h2>
        <p>{{ loadError }}</p>
        <button type="button" @click="loadCart">重新加载</button>
      </section>

      <div v-else-if="items.length" class="cart-layout">
        <section class="cart-items" aria-label="购物车商品">
          <header class="items-header">
            <label class="select-all">
              <span class="checkbox" :class="{ checked: allSelected }">
                <input
                  type="checkbox"
                  :checked="allSelected"
                  aria-label="选择全部商品"
                  @change="toggleAll"
                />
                <Check v-if="allSelected" :size="14" aria-hidden="true" />
              </span>
              全选
            </label>
            <span>{{ items.length }} 种商品</span>
          </header>

          <article
            v-for="item in items"
            :key="item.id"
            class="cart-item"
            :class="{ disabled: !item.available }"
          >
            <label class="item-check">
              <span class="checkbox" :class="{ checked: item.selected && item.available }">
                <input
                  type="checkbox"
                  :disabled="!item.available"
                  :checked="item.selected && item.available"
                  :aria-label="`选择${item.productName}`"
                  @change="toggleItem(item, $event.target.checked)"
                />
                <Check v-if="item.selected && item.available" :size="14" aria-hidden="true" />
              </span>
            </label>

            <RouterLink
              class="item-image"
              :to="`/products/${item.productId}`"
            >
              <img :src="item.imageUrl" :alt="item.productName" loading="lazy" />
            </RouterLink>

            <div class="item-copy">
              <div class="item-topline">
                <span>{{ item.available ? '可结算' : '不可结算' }}</span>
                <small v-if="item.available" :class="{ low: item.stock <= 5 }">
                  {{ item.stock <= 5 ? `仅剩 ${item.stock} 件` : '现货' }}
                </small>
                <small v-else>{{ item.unavailableReason }}</small>
              </div>
              <h2>
                <RouterLink :to="`/products/${item.productId}`">
                  {{ item.productName }}
                </RouterLink>
              </h2>
              <p>{{ item.specText }}</p>
              <span class="item-note">结算时会确认最新价格与可售状态</span>
            </div>

            <div class="item-controls">
              <strong>{{ formatMoney(item.price) }}</strong>
              <div class="quantity-stepper">
                <button
                  type="button"
                  aria-label="减少数量"
                  :disabled="!item.available || item.quantity <= 1 || isBusy(item.id)"
                  @click="changeQuantity(item, -1)"
                >
                  <Minus :size="14" aria-hidden="true" />
                </button>
                <span>{{ item.quantity }}</span>
                <button
                  type="button"
                  aria-label="增加数量"
                  :disabled="!item.available || item.quantity >= item.stock || isBusy(item.id)"
                  @click="changeQuantity(item, 1)"
                >
                  <Plus :size="14" aria-hidden="true" />
                </button>
              </div>
              <button class="remove-button" type="button" @click="requestRemove(item)">
                <Trash2 :size="15" aria-hidden="true" />
                移除
              </button>
            </div>
          </article>
        </section>

        <aside class="cart-summary" aria-label="结算摘要">
          <div class="summary-badge"><ShoppingBag :size="18" aria-hidden="true" />订单摘要</div>
          <h2>把它带回家。</h2>
          <dl>
            <div>
              <dt>已选商品</dt>
              <dd>{{ selectedItems.length }} 种 · {{ totalCount }} 件</dd>
            </div>
            <div>
              <dt>商品小计</dt>
              <dd>{{ formatMoney(subtotal) }}</dd>
            </div>
            <div>
              <dt>预计运费</dt>
              <dd>结算时计算</dd>
            </div>
          </dl>
          <div class="total-line">
            <span>合计</span>
            <strong>{{ formatMoney(subtotal) }}</strong>
          </div>
          <button class="checkout-button" type="button" :disabled="!selectedItems.length" @click="checkout">
            去结算
            <span>{{ selectedItems.length ? `${totalCount} 件` : '请先选择商品' }}</span>
          </button>
          <p class="summary-note">
            <ShieldCheck :size="15" aria-hidden="true" />
            价格、配送和积分信息将在结算时再次确认。
          </p>
        </aside>
      </div>

      <section v-else class="empty-cart">
        <div class="empty-icon"><ShoppingBag :size="42" stroke-width="1.4" aria-hidden="true" /></div>
        <p class="section-kicker">YOUR BAG IS EMPTY</p>
        <h2>玩具袋还是空的。</h2>
        <p>从适合它的材质、尺寸和玩法开始挑一件。</p>
        <RouterLink to="/products">去发现好物 →</RouterLink>
      </section>

      <section class="cart-promises">
        <article>
          <Truck :size="24" aria-hidden="true" />
          <div>
            <h3>灵活收货</h3>
            <p>结算时选择快递配送或固定门店自提。</p>
          </div>
        </article>
        <article>
          <ShieldCheck :size="24" aria-hidden="true" />
          <div>
            <h3>失效商品不计价</h3>
            <p>下架或缺货商品会留在列表中，但不会进入订单。</p>
          </div>
        </article>
      </section>
    </main>

    <Transition name="modal">
      <div v-if="removeTarget" class="modal-layer" role="presentation">
        <button class="modal-backdrop" type="button" aria-label="取消删除" @click="removeTarget = null"></button>
        <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-title">
          <button class="close-button" type="button" aria-label="关闭" @click="removeTarget = null">
            <X :size="18" aria-hidden="true" />
          </button>
          <span class="dialog-mark"><Trash2 :size="23" aria-hidden="true" /></span>
          <h2 id="remove-title">移除 {{ removeTarget.productName }}？</h2>
          <p>移除后需要重新从商品详情加入玩具袋。</p>
          <div class="dialog-actions">
            <button type="button" @click="removeTarget = null">保留商品</button>
            <button
              class="danger-action"
              type="button"
              :disabled="isBusy(removeTarget.id)"
              @click="confirmRemove"
            >
              {{ isBusy(removeTarget.id) ? '正在移除…' : '确认移除' }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.cart-page {
  background: var(--canvas);
  min-height: 100vh;
}

.cart-main {
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 64px var(--page-gutter) 110px;
}

.cart-heading {
  align-items: end;
  border-bottom: 1px solid var(--line);
  display: flex;
  gap: 32px;
  justify-content: space-between;
  padding-bottom: 34px;
}

.section-kicker {
  color: var(--coral-ink);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 3px;
  margin: 0 0 14px;
}

.cart-heading h1 {
  font-size: clamp(62px, 5.4vw, 120px);
  letter-spacing: clamp(-7px, -0.4vw, -3px);
  line-height: 0.98;
  margin: 0;
}

.cart-heading p:last-child {
  color: var(--muted-ink);
  font-size: 15px;
  line-height: 1.7;
  margin: 18px 0 0;
}

.cart-heading > a {
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 900;
  padding-bottom: 4px;
  text-decoration: none;
}

.cart-state {
  align-items: center;
  background: #fffdf8;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  margin-top: 30px;
  min-height: 360px;
  padding: 42px 24px;
  text-align: center;
}

.cart-state h2,
.cart-state p {
  margin: 0;
}

.cart-state p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
}

.cart-state button {
  background: var(--ink);
  border: 0;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 900;
  margin-top: 8px;
  min-height: 42px;
  padding: 0 18px;
}

.cart-state .spinning {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.cart-layout {
  align-items: start;
  display: grid;
  gap: clamp(34px, 4vw, 74px);
  grid-template-columns: minmax(0, 1fr) 370px;
  margin-top: 30px;
}

.cart-items {
  min-width: 0;
}

.items-header {
  align-items: center;
  color: var(--muted-ink);
  display: flex;
  font-size: 12px;
  justify-content: space-between;
  padding: 4px 4px 14px;
}

.select-all {
  align-items: center;
  cursor: pointer;
  display: inline-flex;
  gap: 9px;
}

.checkbox {
  align-items: center;
  background: #fffdf8;
  border: 1px solid var(--line);
  border-radius: 5px;
  color: #fff;
  display: inline-flex;
  flex-shrink: 0;
  height: 20px;
  justify-content: center;
  position: relative;
  width: 20px;
}

.checkbox.checked {
  background: var(--ink);
  border-color: var(--ink);
}

.checkbox input {
  height: 100%;
  inset: 0;
  opacity: 0;
  position: absolute;
  width: 100%;
}

.cart-item {
  align-items: center;
  background: #fffdf8;
  border-radius: 16px;
  display: grid;
  gap: 18px;
  grid-template-columns: 24px 140px minmax(0, 1fr) 150px;
  margin-bottom: 12px;
  padding: 14px;
}

.cart-item.disabled {
  background: rgba(255, 253, 248, 0.56);
}

.cart-item.disabled .item-image {
  opacity: 0.48;
}

.item-check {
  cursor: pointer;
}

.item-image {
  border-radius: 11px;
  display: block;
  overflow: hidden;
}

.item-image img {
  aspect-ratio: 1;
  display: block;
  object-fit: cover;
  width: 100%;
}

.item-copy {
  min-width: 0;
}

.item-topline {
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
}

.item-topline > span {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
}

.item-topline small {
  color: #53616b;
  font-size: 11px;
}

.item-topline small.low {
  color: #a04d22;
}

.item-copy h2 {
  font-size: clamp(22px, 1.55vw, 31px);
  letter-spacing: -0.8px;
  margin: 8px 0 0;
}

.item-copy h2 a {
  color: var(--ink);
  text-decoration: none;
}

.item-copy > p {
  color: var(--muted-ink);
  font-size: 12px;
  margin: 7px 0 0;
}

.item-note {
  color: var(--muted-ink);
  display: block;
  font-size: 12px;
  margin-top: 12px;
}

.item-controls {
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item-controls > strong {
  color: var(--coral-ink);
  font-size: 22px;
  white-space: nowrap;
}

.quantity-stepper {
  align-items: center;
  background: var(--canvas);
  border-radius: 999px;
  display: grid;
  grid-template-columns: 32px 34px 32px;
  min-height: 34px;
}

.quantity-stepper button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 32px;
  justify-content: center;
}

.quantity-stepper button:disabled {
  cursor: not-allowed;
  opacity: 0.3;
}

.quantity-stepper span {
  font-size: 12px;
  font-weight: 900;
  text-align: center;
}

.remove-button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 11px;
  gap: 4px;
  padding: 0;
}

.cart-summary {
  background: var(--ink);
  border-radius: 20px;
  color: #fff;
  padding: 30px;
  position: sticky;
  top: 112px;
}

.summary-badge {
  align-items: center;
  color: var(--sun);
  display: flex;
  font-size: 12px;
  font-weight: 900;
  gap: 7px;
  letter-spacing: 1px;
}

.cart-summary h2 {
  font-size: clamp(32px, 2.2vw, 46px);
  letter-spacing: -1.8px;
  margin: 22px 0 28px;
}

.cart-summary dl {
  border-bottom: 1px solid rgba(255, 255, 255, 0.15);
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  margin: 0;
  padding: 12px 0;
}

.cart-summary dl div {
  display: flex;
  font-size: 13px;
  justify-content: space-between;
  padding: 8px 0;
}

.cart-summary dt {
  color: rgba(255, 255, 255, 0.6);
}

.cart-summary dd {
  margin: 0;
  text-align: right;
}

.total-line {
  align-items: end;
  display: flex;
  justify-content: space-between;
  margin-top: 24px;
}

.total-line span {
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
}

.total-line strong {
  color: var(--sun);
  font-size: 42px;
  line-height: 1;
}

.checkout-button {
  align-items: center;
  background: var(--sun);
  border: 0;
  border-radius: 9px;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 15px;
  font-weight: 900;
  justify-content: space-between;
  margin-top: 26px;
  min-height: 52px;
  padding: 0 18px;
  width: 100%;
}

.checkout-button span {
  font-size: 11px;
  font-weight: 700;
}

.checkout-button:disabled {
  cursor: not-allowed;
  opacity: 0.46;
}

.summary-note {
  align-items: flex-start;
  color: rgba(255, 255, 255, 0.54);
  display: flex;
  font-size: 11px;
  gap: 7px;
  line-height: 1.6;
  margin: 15px 0 0;
}

.summary-note svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.cart-promises {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(2, 1fr);
  margin-top: 36px;
}

.cart-promises article {
  align-items: flex-start;
  background: #fffdf8;
  display: flex;
  gap: 14px;
  min-height: 122px;
  padding: 24px;
}

.cart-promises article:first-child {
  border-radius: 14px 0 0 14px;
}

.cart-promises article:last-child {
  border-radius: 0 14px 14px 0;
}

.cart-promises h3 {
  font-size: 16px;
  margin: 0;
}

.cart-promises p {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.65;
  margin: 7px 0 0;
}

.empty-cart {
  align-items: center;
  background: #fffdf8;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  margin-top: 30px;
  min-height: 500px;
  padding: 70px 24px;
  text-align: center;
}

.empty-icon {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  height: 94px;
  justify-content: center;
  margin-bottom: 26px;
  transform: rotate(-6deg);
  width: 94px;
}

.empty-cart h2 {
  font-size: 36px;
  margin: 0;
}

.empty-cart > p:not(.section-kicker) {
  color: var(--muted-ink);
  font-size: 14px;
  margin: 11px 0 24px;
}

.empty-cart > a {
  background: var(--ink);
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 900;
  padding: 14px 19px;
  text-decoration: none;
}

.modal-layer {
  align-items: center;
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 20px;
  position: fixed;
  z-index: 110;
}

.modal-backdrop {
  background: rgba(24, 37, 46, 0.48);
  border: 0;
  inset: 0;
  position: absolute;
  width: 100%;
}

.confirm-dialog {
  background: #fffdf8;
  border-radius: 18px;
  max-width: 430px;
  padding: 34px;
  position: relative;
  width: 100%;
}

.close-button {
  align-items: center;
  background: var(--canvas);
  border: 0;
  border-radius: 50%;
  color: var(--ink);
  cursor: pointer;
  display: flex;
  height: 36px;
  justify-content: center;
  position: absolute;
  right: 18px;
  top: 18px;
  width: 36px;
}

.dialog-mark {
  align-items: center;
  background: #f8ded6;
  border-radius: 50%;
  color: var(--coral-ink);
  display: flex;
  height: 52px;
  justify-content: center;
  width: 52px;
}

.confirm-dialog h2 {
  font-size: 27px;
  margin: 20px 0 9px;
}

.confirm-dialog p {
  color: var(--muted-ink);
  font-size: 13px;
  line-height: 1.7;
  margin: 0;
}

.dialog-actions {
  display: grid;
  gap: 9px;
  grid-template-columns: 1fr 1fr;
  margin-top: 26px;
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

.dialog-actions .danger-action {
  background: var(--coral-ink);
  color: #fff;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 180ms ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 1120px) {
  .cart-layout {
    grid-template-columns: minmax(0, 1fr) 330px;
  }

  .cart-item {
    grid-template-columns: 24px 108px minmax(0, 1fr);
  }

  .item-controls {
    align-items: center;
    flex-direction: row;
    grid-column: 2 / -1;
    justify-content: space-between;
  }
}

@media (max-width: 820px) {
  .cart-main {
    padding: 46px 20px 74px;
  }

  .cart-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .cart-heading h1 {
    font-size: 58px;
    letter-spacing: -4px;
  }

  .cart-layout {
    grid-template-columns: 1fr;
  }

  .cart-summary {
    position: static;
  }

  .cart-item {
    grid-template-columns: 24px 96px minmax(0, 1fr);
    gap: 12px;
  }

  .item-controls {
    flex-wrap: wrap;
  }

  .cart-promises {
    grid-template-columns: 1fr;
  }

  .cart-promises article:first-child,
  .cart-promises article:last-child {
    border-radius: 13px;
  }
}

@media (max-width: 540px) {
  .cart-main {
    padding-inline: 16px;
  }

  .cart-heading h1 {
    font-size: 52px;
  }

  .cart-item {
    align-items: start;
    grid-template-columns: 22px 82px minmax(0, 1fr);
    padding: 11px;
  }

  .item-copy h2 {
    font-size: 20px;
  }

  .item-note {
    margin-top: 7px;
  }

  .item-controls {
    align-items: center;
    flex-direction: row;
    gap: 8px;
    grid-column: 2 / -1;
    justify-content: space-between;
  }

  .item-controls > strong {
    font-size: 19px;
  }

  .remove-button {
    font-size: 0;
  }

  .cart-summary {
    padding: 25px 22px;
  }

  .dialog-actions {
    grid-template-columns: 1fr;
  }
}
</style>
