<template>
  <div class="portal-page after-sale-detail-page">
    <SiteHeader />
    <main class="portal-container after-sale-detail-main">
      <nav class="simple-breadcrumb">
        <router-link to="/account/orders">我的订单</router-link><span>/</span
        ><span>{{ afterSale.afterSaleNo }}</span>
      </nav>
      <header>
        <div>
          <p class="portal-kicker">AFTER-SALES DETAIL / 售后详情</p>
          <h1 class="portal-title is-compact">{{ afterSale.afterSaleNo }}</h1>
          <p class="portal-lead">
            关联订单 {{ afterSale.orderNo }} · 申请于 {{ afterSale.appliedAt }}
          </p>
        </div>
        <span
          class="portal-badge"
          :class="
            afterSale.status === 8
              ? 'is-success'
              : [2, 9, 10].includes(afterSale.status)
                ? 'is-danger'
                : 'is-warning'
          "
          >{{ afterSale.statusLabel }}</span
        >
      </header>

      <div class="after-sale-detail-grid">
        <div class="after-sale-content">
          <section class="portal-panel detail-section">
            <div class="portal-section-head">
              <h2>售后商品</h2>
              <span>{{ afterSale.type }}</span>
            </div>
            <article
              v-for="item in afterSale.items"
              :key="item.productName"
              class="after-sale-product"
            >
              <img :src="item.image" :alt="item.productName" />
              <div>
                <p>原规格 {{ item.originalSku }}</p>
                <h3>{{ item.productName }}</h3>
                <span v-if="item.targetSku">目标规格 {{ item.targetSku }}</span
                ><span>售后数量 {{ item.quantity }}</span>
              </div>
            </article>
          </section>
          <section class="portal-panel detail-section">
            <div class="portal-section-head"><h2>申请信息</h2></div>
            <dl class="application-info">
              <div>
                <dt>售后类型</dt>
                <dd>{{ afterSale.type }}</dd>
              </div>
              <div>
                <dt>售后原因</dt>
                <dd>{{ afterSale.reason }}</dd>
              </div>
              <div>
                <dt>补充说明</dt>
                <dd>{{ afterSale.description }}</dd>
              </div>
              <div>
                <dt>退款金额</dt>
                <dd>{{ formatMoney(afterSale.refundAmount) }}</dd>
              </div>
            </dl>
          </section>
          <section class="portal-panel detail-section">
            <div class="portal-section-head"><h2>处理时间线</h2></div>
            <div class="timeline">
              <article v-for="event in timeline" :key="`${event.type}-${event.time}`">
                <i></i>
                <div>
                  <strong>{{ event.type }}</strong>
                  <p>{{ event.text }}</p>
                  <span>{{ event.time }}</span>
                </div>
              </article>
            </div>
          </section>
        </div>
        <aside class="after-sale-actions portal-panel">
          <h2>处理操作</h2>
          <button
            v-if="canCancel"
            class="portal-button portal-button-danger"
            type="button"
            @click="cancelOpen = true"
          >
            取消售后
          </button>
          <button
            v-if="canSubmitReturn"
            class="portal-button portal-button-primary"
            type="button"
            @click="openReturn"
          >
            提交退货运单
          </button>
          <button
            v-if="canConfirmExchange"
            class="portal-button portal-button-primary"
            type="button"
            @click="exchangeOpen = true"
          >
            确认收到换货
          </button>
          <router-link class="portal-button" :to="`/orders/${afterSale.orderId}`"
            >查看关联订单</router-link
          >
        </aside>
      </div>
    </main>
    <AppFooter />

    <Teleport to="body">
      <Transition name="portal-fade">
        <div v-if="cancelOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭取消售后"
            @click="cancelOpen = false"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>CANCEL REQUEST</p>
                <h2>取消售后申请？</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭"
                @click="cancelOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <p class="dialog-copy">提交退货运单后将不能取消，当前仍可取消本次申请。</p>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="cancelOpen = false">
                保留申请</button
              ><button
                class="portal-button portal-button-danger"
                type="button"
                @click="cancelApplication"
              >
                确认取消
              </button>
            </div>
          </section>
        </div>
      </Transition>
      <Transition name="portal-fade">
        <div v-if="returnOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭退货运单"
            @click="returnOpen = false"
          ></button>
          <form class="portal-modal" @submit.prevent="submitReturn">
            <header class="portal-dialog-head">
              <div>
                <p>RETURN SHIPMENT</p>
                <h2>提交退货运单</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭"
                @click="returnOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <div class="portal-form-grid return-form">
              <div class="portal-field is-full">
                <span>快递公司</span>
                <div class="portal-choice-row">
                  <button
                    v-for="courier in couriers"
                    :key="courier.id"
                    type="button"
                    :class="{ active: returnForm.courierId === courier.id }"
                    @click="returnForm.courierId = courier.id"
                  >
                    {{ courier.itemName }}
                  </button>
                </div>
              </div>
              <label class="portal-field is-full"
                ><span>退货运单号</span
                ><input v-model.trim="returnForm.trackingNo" class="portal-input" /><small
                  v-if="returnError"
                  class="portal-field-error"
                  >{{ returnError }}</small
                ></label
              >
            </div>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="returnOpen = false">取消</button
              ><button class="portal-button portal-button-primary" type="submit">确认提交</button>
            </div>
          </form>
        </div>
      </Transition>
      <Transition name="portal-fade">
        <div v-if="exchangeOpen" class="portal-modal-layer">
          <button
            class="portal-modal-backdrop"
            type="button"
            aria-label="关闭确认换货收货"
            @click="exchangeOpen = false"
          ></button>
          <section class="portal-modal">
            <header class="portal-dialog-head">
              <div>
                <p>EXCHANGE RECEIPT</p>
                <h2>确认收到换货商品？</h2>
              </div>
              <button
                class="portal-icon-button"
                type="button"
                aria-label="关闭"
                @click="exchangeOpen = false"
              >
                <X :size="20" />
              </button>
            </header>
            <p class="dialog-copy">确认后售后申请会完成，并追加一条顾客确认收货记录。</p>
            <div class="portal-dialog-actions">
              <button class="portal-button" type="button" @click="exchangeOpen = false">取消</button
              ><button
                class="portal-button portal-button-primary"
                type="button"
                @click="confirmExchange"
              >
                确认收货
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { X } from '@lucide/vue'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { usePortalOverlayGroup } from '@/composables/usePortalOverlayGroup'
import { useToast } from '@/composables/useToast'
import { formatMoney } from '@/utils/format'
import { getCustomerDictionaries } from '@/api/catalog/dictionaries'
import {
  cancelAfterSale,
  confirmExchangeReceipt,
  getAfterSaleDetail,
  submitAfterSaleShipment,
} from '@/api/aftersales/afterSales'

const route = useRoute()
const { showToast } = useToast()
const afterSale = ref({ items: [], events: [], shipments: [], refunds: [] })
const cancelOpen = ref(false)
const returnOpen = ref(false)
const exchangeOpen = ref(false)
const activeOverlay = computed(() =>
  cancelOpen.value
    ? 'cancel-after-sale'
    : returnOpen.value
      ? 'return-shipment'
      : exchangeOpen.value
        ? 'exchange-receipt'
        : '',
)
const returnError = ref('')
const couriers = ref([])
const returnForm = reactive({ courierId: '', trackingNo: '' })
const timeline = computed(() => afterSale.value.events || [])

function dismissActiveOverlay() {
  if (cancelOpen.value) {
    cancelOpen.value = false
  } else if (returnOpen.value) {
    returnOpen.value = false
  } else {
    exchangeOpen.value = false
  }
}

usePortalOverlayGroup(activeOverlay, dismissActiveOverlay)

const statusLabels = {
  1: '待审核',
  2: '已拒绝',
  3: '待寄回',
  4: '待收货',
  5: '待退款',
  6: '待补发',
  7: '已补发',
  8: '已完成',
  9: '已取消',
  10: '已关闭',
}
const typeLabels = { 1: '仅退款', 2: '退货退款', 3: '换货' }
const canCancel = computed(() => [1, 3].includes(afterSale.value.status))
const canSubmitReturn = computed(() => afterSale.value.status === 3)
const canConfirmExchange = computed(() => afterSale.value.status === 7)

document.title = '售后详情 · 正式男士正装'

function errorMessage(error) {
  return error?.response?.data?.message ?? error?.data?.message ?? '请求失败，请稍后重试'
}

function normalize(data) {
  return {
    ...data,
    type: typeLabels[data.afterSaleType] || '售后',
    statusLabel: statusLabels[data.status] || '状态未知',
    reason: data.reasonName,
    refundAmount: data.totalRefundAmount,
    items: data.items.map((item) => ({
      ...item,
      originalSku: `${item.colorName} / ${item.sizeName}`,
      targetSku: item.targetSkuId ? '已选择目标规格' : '',
    })),
    timeline: data.events.map((event) => ({
      type: event.type,
      text: event.description,
      time: event.eventAt,
      visibility: event.visibility,
    })),
  }
}

async function loadAfterSale() {
  try {
    afterSale.value = normalize(await getAfterSaleDetail(route.params.afterSaleId))
    document.title = `${afterSale.value.afterSaleNo} · 售后详情`
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

async function loadCouriers() {
  if (couriers.value.length) return
  const rows = await getCustomerDictionaries('COURIER')
  couriers.value = rows
  returnForm.courierId = rows[0]?.id || ''
}

async function openReturn() {
  try {
    await loadCouriers()
    returnOpen.value = true
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

async function cancelApplication() {
  try {
    afterSale.value = normalize(await cancelAfterSale(route.params.afterSaleId))
    cancelOpen.value = false
    showToast('售后申请已取消')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

async function submitReturn() {
  returnError.value = returnForm.trackingNo ? '' : '请输入退货运单号'
  if (returnError.value || !returnForm.courierId) return
  try {
    afterSale.value = normalize(
      await submitAfterSaleShipment({
        afterSaleId: route.params.afterSaleId,
        courierId: returnForm.courierId,
        trackingNo: returnForm.trackingNo,
      }),
    )
    returnOpen.value = false
    showToast('退货运单已提交')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

async function confirmExchange() {
  try {
    afterSale.value = normalize(await confirmExchangeReceipt(route.params.afterSaleId))
    exchangeOpen.value = false
    showToast('换货已确认完成')
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

onMounted(loadAfterSale)
</script>

<style scoped>
.after-sale-detail-main {
  padding-top: 138px;
  padding-bottom: 120px;
}

.simple-breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--portal-muted);
  font-size: 12px;
  overflow-wrap: anywhere;
}

.after-sale-detail-main > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
  margin-top: 28px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--portal-line);
}

.after-sale-detail-main > header > div {
  min-width: 0;
}

.after-sale-detail-main > header .portal-title,
.after-sale-detail-main > header .portal-lead {
  overflow-wrap: anywhere;
}

.after-sale-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 30px;
  align-items: start;
  margin-top: 30px;
}

.after-sale-content {
  display: grid;
  gap: 22px;
}

.detail-section {
  padding: 26px;
}

.detail-section .portal-section-head span {
  color: var(--portal-muted);
  font-size: 12px;
}

.after-sale-product {
  display: grid;
  grid-template-columns: 86px 1fr;
  gap: 18px;
  align-items: center;
  padding: 18px 0;
}

.after-sale-product img {
  width: 86px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.after-sale-product p {
  margin: 0;
  color: var(--portal-orange-ink);
  font-size: 12px;
}

.after-sale-product h3 {
  margin: 7px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.after-sale-product span {
  display: block;
  margin-top: 7px;
  color: var(--portal-muted);
  font-size: 12px;
}

.application-info {
  margin: 20px 0 0;
}

.application-info > div {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 20px;
  padding: 13px 0;
  border-top: 1px solid var(--portal-line);
  font-size: 13px;
}

.application-info dt {
  color: var(--portal-muted);
}

.application-info dd {
  margin: 0;
  line-height: 1.7;
}

.timeline {
  padding-top: 12px;
}

.timeline article {
  display: grid;
  grid-template-columns: 16px 1fr;
  gap: 14px;
  padding: 12px 0;
}

.timeline i {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  background: var(--portal-orange);
  border-radius: 50%;
}

.timeline strong {
  font-size: 13px;
}

.timeline p {
  margin: 5px 0 0;
  color: var(--portal-muted);
  font-size: 13px;
}

.timeline span {
  display: block;
  margin-top: 5px;
  color: var(--portal-muted);
  font-size: 12px;
}

.after-sale-actions {
  position: sticky;
  top: 24px;
  padding: 24px;
}

.after-sale-actions h2 {
  margin: 0 0 18px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 28px;
  font-weight: 600;
}

.after-sale-actions .portal-button {
  width: 100%;
  margin-top: 9px;
}

.dialog-copy {
  margin: 22px 0 0;
  color: var(--portal-muted);
  font-size: 14px;
  line-height: 1.75;
}

.return-form {
  margin-top: 22px;
}

@media (max-width: 900px) {
  .after-sale-detail-main {
    padding-top: 106px;
    padding-bottom: 80px;
  }

  .after-sale-detail-main > header {
    align-items: flex-start;
    flex-direction: column;
  }

  .after-sale-detail-main > header > div {
    width: 100%;
  }

  .after-sale-detail-grid {
    grid-template-columns: 1fr;
  }

  .after-sale-actions {
    position: static;
  }
}
</style>
