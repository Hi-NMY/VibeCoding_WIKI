<template>
  <div class="portal-page cart-page">
    <SiteHeader />
    <main class="portal-container cart-main">
      <header class="cart-heading">
        <div>
          <p class="portal-kicker">SHOPPING BAG / 购物车</p>
          <h1 class="portal-title">整理本次选择</h1>
          <p class="portal-lead">
            只勾选需要结算的商品。价格变化、售罄和库存不足会在对应商品行中明确提示。
          </p>
        </div>
        <span>{{ selectedQuantity }} / {{ totalQuantity }} 件已勾选</span>
      </header>

      <div class="cart-layout">
        <section class="cart-items">
          <div class="cart-list-head">
            <label>
              <input
                type="checkbox"
                :checked="allSelected"
                :indeterminate.prop="someSelected && !allSelected"
                :disabled="!selectableRows.length || pendingAll"
                @change="toggleAll"
              />
              <span>全选</span>
            </label>
            <span>商品信息</span>
            <span>单价</span>
            <span>数量</span>
            <span>小计</span>
            <span></span>
          </div>

          <div v-if="loading && !rows.length" class="cart-loading">
            <span></span>
            <p>正在读取购物袋</p>
          </div>

          <article
            v-for="row in rows"
            :key="row.id"
            :class="{ invalid: !isRowValid(row), selected: row.selected }"
          >
            <label class="row-check">
              <input
                type="checkbox"
                :checked="row.selected"
                :disabled="!isRowSelectable(row) || pendingId === row.id"
                :aria-label="`勾选${row.productName}`"
                @change="toggleRow(row, $event.target.checked)"
              />
            </label>
            <router-link class="cart-product" :to="`/products/${row.productId}`">
              <img :src="row.image" :alt="row.productName" />
              <div>
                <p>FORMAL COLLECTION</p>
                <h2>{{ row.productName }}</h2>
                <span>{{ row.colorName }} / {{ row.sizeName }}</span>
                <small :class="statusTone(row)">{{ row.note }}</small>
              </div>
            </router-link>
            <div class="price-cell">
              <strong>{{ formatMoney(row.price) }}</strong>
              <del v-if="row.originalPrice !== row.price">
                {{ formatMoney(row.originalPrice) }}
              </del>
            </div>
            <div class="quantity-control">
              <button
                type="button"
                :disabled="row.quantity <= 1 || pendingId === row.id"
                @click="changeQuantity(row, -1)"
              >
                −
              </button>
              <span>{{ row.quantity }}</span>
              <button
                type="button"
                :disabled="
                  !isRowSelectable(row) || row.quantity >= row.stock || pendingId === row.id
                "
                @click="changeQuantity(row, 1)"
              >
                +
              </button>
            </div>
            <strong class="line-total">{{ formatMoney(row.price * row.quantity) }}</strong>
            <button class="remove-row" type="button" aria-label="删除商品" @click="removeRow(row)">
              <X :size="17" :stroke-width="1.6" />
            </button>
          </article>

          <div v-if="!loading && !rows.length" class="portal-empty">
            <p class="portal-kicker">EMPTY BAG</p>
            <h3>购物车还是空的</h3>
            <p>从本季正装或场景搭配中挑选商品后再回来。</p>
            <router-link class="portal-button portal-button-primary" to="/products">
              浏览本季正装
            </router-link>
          </div>
        </section>

        <aside class="cart-summary">
          <p class="portal-kicker">ORDER SUMMARY</p>
          <h2>金额明细</h2>
          <dl>
            <div>
              <dt>已选商品</dt>
              <dd>{{ selectedQuantity }} 件</dd>
            </div>
            <div>
              <dt>商品金额</dt>
              <dd>{{ formatMoney(subtotal) }}</dd>
            </div>
            <div>
              <dt>运费</dt>
              <dd>¥0.00</dd>
            </div>
            <div class="summary-total">
              <dt>应付金额</dt>
              <dd>{{ formatMoney(subtotal) }}</dd>
            </div>
          </dl>
          <button
            class="portal-button portal-button-primary checkout-button"
            type="button"
            :disabled="!selectedRows.length || checkoutBlocked || pendingAll"
            @click="goCheckout"
          >
            进入结算
            <ArrowUpRight :size="17" :stroke-width="1.6" />
          </button>
          <p class="summary-note">
            {{
              checkoutBlocked
                ? '请先取消勾选或处理库存不足、失效商品。'
                : '提交结算时会再次确认库存、价格和商品状态。'
            }}
          </p>
        </aside>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpRight, X } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { formatMoney } from '@/utils/format'
import { useCartStore } from '@/store/modules/cart'

const router = useRouter()
const cartStore = useCartStore()
const { showToast } = useToast()
const pendingId = ref('')
const pendingAll = ref(false)

const rows = computed(() => cartStore.items)
const loading = computed(() => cartStore.loading)
const selectableRows = computed(() => rows.value.filter(isRowSelectable))
const selectedRows = computed(() =>
  rows.value.filter((row) => row.selected && isRowCheckoutReady(row)),
)
const checkoutBlocked = computed(() =>
  rows.value.some((row) => row.selected && !isRowCheckoutReady(row)),
)
const selectedQuantity = computed(() =>
  selectedRows.value.reduce((total, row) => total + row.quantity, 0),
)
const totalQuantity = computed(() =>
  rows.value.filter(isRowSelectable).reduce((total, row) => total + row.quantity, 0),
)
const subtotal = computed(() =>
  selectedRows.value.reduce((total, row) => total + Number(row.price) * row.quantity, 0),
)
const allSelected = computed(
  () => selectableRows.value.length > 0 && selectableRows.value.every((row) => row.selected),
)
const someSelected = computed(() => selectableRows.value.some((row) => row.selected))

document.title = '购物车 · 正式男士正装'

function isRowSelectable(row) {
  return row.status !== 'INVALID' && row.status !== 'SOLD_OUT'
}

function isRowCheckoutReady(row) {
  return isRowSelectable(row) && row.status !== 'STOCK_SHORT'
}

function isRowValid(row) {
  return isRowCheckoutReady(row)
}

function statusTone(row) {
  if (row.status === 'INVALID' || row.status === 'SOLD_OUT') {
    return 'is-error'
  }
  if (row.status !== 'NORMAL') {
    return 'is-warning'
  }
  return ''
}

async function loadCart() {
  try {
    await cartStore.loadCart()
  } catch {
    showToast('购物袋加载失败，请稍后重试', 'error')
  }
}

async function toggleAll(event) {
  try {
    pendingAll.value = true
    await cartStore.selectAll(event.target.checked)
  } catch {
    await loadCart()
    showToast('全选状态更新失败', 'error')
  } finally {
    pendingAll.value = false
  }
}

async function toggleRow(row, selected) {
  try {
    pendingId.value = row.id
    await cartStore.updateSelected(row.id, selected)
  } catch {
    await loadCart()
    showToast('商品勾选状态更新失败', 'error')
  } finally {
    pendingId.value = ''
  }
}

async function changeQuantity(row, delta) {
  const nextQuantity = row.quantity + delta
  if (nextQuantity < 1) {
    return
  }
  if (nextQuantity > row.stock) {
    showToast(`当前库存仅剩 ${row.stock} 件`, 'error')
    return
  }
  try {
    pendingId.value = row.id
    await cartStore.updateQuantity(row.id, nextQuantity)
  } catch {
    await loadCart()
    showToast('商品数量更新失败', 'error')
  } finally {
    pendingId.value = ''
  }
}

async function removeRow(row) {
  try {
    pendingId.value = row.id
    await cartStore.removeItem(row.id)
    showToast('商品已从购物车移除')
  } catch {
    showToast('删除商品失败，请稍后重试', 'error')
  } finally {
    pendingId.value = ''
  }
}

function goCheckout() {
  if (!selectedRows.value.length) {
    showToast('请至少勾选一件可结算商品', 'error')
    return
  }
  if (checkoutBlocked.value) {
    showToast('请先处理库存不足或失效商品', 'error')
    return
  }
  router.push('/checkout')
}

onMounted(loadCart)
</script>

<style scoped>
.cart-main {
  padding-top: 142px;
  padding-bottom: 120px;
}

.cart-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
}

.cart-heading > span {
  padding-bottom: 8px;
  color: var(--portal-muted);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
}

.cart-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: clamp(34px, 4vw, 70px);
  align-items: start;
  margin-top: 52px;
}

.cart-list-head,
.cart-items article {
  display: grid;
  grid-template-columns: 42px minmax(300px, 1fr) 110px 120px 110px 40px;
  gap: 16px;
  align-items: center;
}

.cart-list-head {
  padding: 14px 12px;
  color: var(--portal-muted);
  border-top: 1px solid var(--portal-line);
  border-bottom: 1px solid var(--portal-line);
  font-size: 12px;
}

.cart-list-head label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cart-list-head label span {
  display: none;
}

.cart-items article {
  position: relative;
  padding: 24px 12px;
  border-bottom: 1px solid var(--portal-line);
}

.cart-items article.invalid {
  background: rgba(2, 23, 62, 0.025);
}

.cart-loading {
  display: grid;
  min-height: 260px;
  border-bottom: 1px solid var(--portal-line);
  place-content: center;
  place-items: center;
}

.cart-loading span {
  width: 28px;
  height: 28px;
  border: 2px solid rgba(2, 23, 62, 0.16);
  border-top-color: var(--portal-ink);
  border-radius: 50%;
  animation: cart-spin 800ms linear infinite;
}

.cart-loading p {
  margin: 14px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

@keyframes cart-spin {
  to {
    transform: rotate(360deg);
  }
}

.row-check input,
.cart-list-head input {
  width: 17px;
  height: 17px;
  accent-color: var(--portal-ink);
}

.cart-product {
  display: grid;
  grid-template-columns: 118px minmax(0, 1fr);
  gap: 18px;
  align-items: center;
}

.cart-product img {
  width: 118px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  background: #ddd9d0;
}

.cart-product p {
  margin: 0 0 7px;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.cart-product h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.cart-product span {
  display: block;
  margin-top: 8px;
  color: var(--portal-muted);
  font-size: 12px;
}

.cart-product small {
  display: block;
  margin-top: 9px;
  color: var(--portal-muted);
  font-size: 12px;
}

.cart-product small.is-warning {
  color: var(--portal-orange-ink);
}

.cart-product small.is-error {
  color: #8f3f30;
}

.price-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.price-cell strong,
.line-total {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 13px;
  font-weight: 500;
}

.price-cell del {
  color: var(--portal-muted);
  font-size: 12px;
}

.quantity-control {
  display: grid;
  grid-template-columns: 32px 36px 32px;
  border: 1px solid var(--portal-line);
}

.quantity-control button {
  height: 34px;
  padding: 0;
  background: transparent;
  border: 0;
}

.quantity-control button:disabled {
  opacity: 0.35;
}

.quantity-control span {
  display: grid;
  border-right: 1px solid var(--portal-line);
  border-left: 1px solid var(--portal-line);
  font-size: 12px;
  place-items: center;
}

.remove-row {
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  color: var(--portal-muted);
  background: transparent;
  border: 0;
  place-items: center;
}

.cart-summary {
  position: sticky;
  top: 24px;
  padding: 28px;
  background: var(--portal-ink);
  color: #fff;
}

.cart-summary .portal-kicker {
  color: #bec6d2;
}

.cart-summary h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 34px;
  font-weight: 600;
}

.cart-summary dl {
  margin: 26px 0 0;
}

.cart-summary dl > div {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 0;
  color: #bec6d2;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 13px;
}

.cart-summary dt,
.cart-summary dd {
  margin: 0;
}

.cart-summary .summary-total {
  align-items: baseline;
  color: #fff;
}

.summary-total dd {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 28px;
}

.checkout-button {
  width: 100%;
  margin-top: 22px;
  color: var(--portal-ink);
  background: var(--portal-orange);
  border-color: var(--portal-orange);
}

.summary-note {
  margin: 14px 0 0;
  color: #bec6d2;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 1180px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }

  .cart-summary {
    position: static;
  }
}

@media (max-width: 900px) {
  .cart-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .cart-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
  }

  .cart-list-head {
    display: none;
  }

  .cart-items article {
    grid-template-columns: 26px 1fr;
    gap: 12px;
  }

  .cart-product {
    grid-template-columns: 88px minmax(0, 1fr);
  }

  .cart-product img {
    width: 88px;
  }

  .price-cell,
  .quantity-control,
  .line-total,
  .remove-row {
    grid-column: 2;
    justify-self: start;
  }

  .price-cell {
    flex-direction: row;
    align-items: baseline;
  }

  .remove-row {
    position: absolute;
    right: 8px;
  }
}
</style>
