<template>
  <div class="coupons-page">
    <SiteHeader />

    <main>
      <section class="coupons-intro" aria-labelledby="coupons-title">
        <div class="coupons-intro-meta">
          <p>PRIVILEGE / MEMBER OFFERS</p>
          <span>优惠按领取时规则锁定</span>
        </div>
        <div class="coupons-title-row">
          <h1 id="coupons-title">
            <span>把礼遇</span>
            <em>留给下一次选择。</em>
          </h1>
          <div>
            <p>
              公开券可登录后领取，我的优惠券会展示使用与过期状态。优惠金额与适用范围以领取时的规则为准。
            </p>
            <div class="coupon-summary">
              <span>{{ activeCoupons.length }}</span>
              <small>当前筛选下的有效券</small>
            </div>
          </div>
        </div>
      </section>

      <section class="coupon-center">
        <header class="coupon-center-header">
          <div class="coupon-view-tabs" role="tablist" aria-label="优惠券视图">
            <button
              type="button"
              role="tab"
              :aria-selected="activeView === 'public'"
              :class="{ active: activeView === 'public' }"
              @click="switchView('public')"
            >
              公开券
              <small>{{ publicCoupons.length }}</small>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeView === 'mine'"
              :class="{ active: activeView === 'mine' }"
              @click="switchView('mine')"
            >
              我的优惠券
              <small>{{ myCoupons.length }}</small>
            </button>
          </div>
          <button
            v-if="activeView === 'mine'"
            class="login-entry"
            type="button"
            @click="promptLogin"
          >
            登录查看完整权益
            <ArrowUpRight :size="15" :stroke-width="1.6" />
          </button>
        </header>

        <div class="coupon-filters">
          <div class="filter-row">
            <span>适用范围</span>
            <div>
              <button
                v-for="option in scopeOptions"
                :key="option.value"
                type="button"
                :class="{ active: scopeFilter === option.value }"
                @click="setScopeFilter(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
          <div class="filter-row">
            <span>有效期</span>
            <div>
              <button
                v-for="option in validityOptions"
                :key="option.value"
                type="button"
                :class="{ active: validityFilter === option.value }"
                @click="setValidityFilter(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="coupon-result-meta">
          <p>
            {{ activeView === 'public' ? '公开券' : '我的优惠券' }} /
            {{ currentCoupons.length }} 个结果
          </p>
          <button v-if="hasFilters" type="button" @click="resetFilters">清除筛选</button>
        </div>

        <div v-if="loading" class="coupon-empty">
          <span>LOADING</span>
          <h2>正在读取优惠券</h2>
        </div>
        <div v-else-if="loadError" class="coupon-empty">
          <span>REQUEST FAILED</span>
          <h2>{{ loadError }}</h2>
          <button type="button" @click="fetchCoupons">重新加载</button>
        </div>
        <div v-else-if="currentCoupons.length" class="coupon-grid">
          <article
            v-for="coupon in currentCoupons"
            :key="coupon.id"
            class="coupon-card"
            :class="`status-${couponState(coupon)}`"
          >
            <div class="coupon-value">
              <span>¥</span>
              <strong>{{ coupon.amount }}</strong>
              <small>满 {{ coupon.threshold }} 可用</small>
            </div>
            <div class="coupon-detail">
              <div class="coupon-detail-head">
                <div>
                  <p>{{ coupon.scopeLabel }}</p>
                  <h2>{{ coupon.name }}</h2>
                </div>
                <span>{{ coupon.badge }}</span>
              </div>
              <div class="coupon-rules">
                <span>{{ coupon.validity }}</span>
                <span>{{ scopeTypeLabel(coupon.scopeType) }}</span>
              </div>
              <div class="coupon-action">
                <button
                  v-if="activeView === 'public'"
                  type="button"
                  :disabled="couponState(coupon) !== 'available'"
                  @click="claimCoupon(coupon)"
                >
                  {{ publicButtonLabel(coupon) }}
                </button>
                <router-link
                  v-else-if="
                    couponState(coupon) === 'available' || couponState(coupon) === 'expiring'
                  "
                  to="/products"
                >
                  去使用
                  <ArrowUpRight :size="14" :stroke-width="1.6" />
                </router-link>
                <span v-else>{{ mineStatusText(coupon) }}</span>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="coupon-empty">
          <span>NO COUPON</span>
          <h2>没有符合当前条件的优惠券</h2>
          <p>可以清除筛选，或留意后续公开券与场景活动。</p>
          <button type="button" @click="resetFilters">清除筛选</button>
        </div>
      </section>

      <section class="coupon-rules-section">
        <div>
          <p class="section-kicker">HOW IT WORKS</p>
          <h2>领取之前，先看清规则。</h2>
        </div>
        <div class="coupon-rule-list">
          <article>
            <span>01</span>
            <div>
              <h3>登录后领取</h3>
              <p>公开券需要登录后领取，每个账户受到模板限领数量约束。</p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h3>规则随券锁定</h3>
              <p>领取后适用范围、门槛、抵扣金额和有效期按领取时的规则保留。</p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h3>一单限用一张</h3>
              <p>结算时只可选择一张符合当前商品范围的优惠券。</p>
            </div>
          </article>
          <article>
            <span>04</span>
            <div>
              <h3>状态实时更新</h3>
              <p>订单占用、使用与过期状态会在“我的优惠券”中实时体现。</p>
            </div>
          </article>
        </div>
      </section>

      <section class="coupon-closing">
        <p>READY FOR THE NEXT WORKDAY</p>
        <h2>先选择适合的场合，<br />再使用你的礼遇。</h2>
        <div>
          <router-link to="/products">
            浏览本季正装
            <ArrowUpRight :size="18" :stroke-width="1.6" />
          </router-link>
          <router-link to="/scenes/meeting">查看场景指南</router-link>
        </div>
      </section>
    </main>

    <AppFooter />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { useRouter } from 'vue-router'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { useToast } from '@/composables/useToast'
import { claimCoupon as claimCouponRequest, getMyCoupons, getPublicCoupons } from '@/api/marketing/coupons'
import { useAuthStore } from '@/store/modules/auth'

const { showToast } = useToast()
const router = useRouter()
const authStore = useAuthStore()
const activeView = ref('public')
const scopeFilter = ref('all')
const validityFilter = ref('all')
const publicCoupons = ref([])
const myCoupons = ref([])
const loading = ref(false)
const loadError = ref('')
const claimedTemplateIds = ref(new Set())

const scopeOptions = [
  { value: 'all', label: '全部' },
  { value: 'full', label: '全场' },
  { value: 'category', label: '分类' },
  { value: 'scene', label: '场景' },
]

const validityOptions = [
  { value: 'all', label: '全部' },
  { value: 'valid', label: '有效' },
  { value: 'expiring', label: '即将到期' },
  { value: 'expired', label: '已失效' },
]

const currentCoupons = computed(() =>
  activeView.value === 'public' ? publicCoupons.value : myCoupons.value,
)

const activeCoupons = computed(() =>
  currentCoupons.value.filter((coupon) =>
    ['available', 'expiring', 'claimed', 'locked'].includes(couponState(coupon)),
  ),
)
const hasFilters = computed(() => scopeFilter.value !== 'all' || validityFilter.value !== 'all')

document.title = '优惠券中心 · 正式男士正装'
onMounted(fetchCoupons)

function switchView(view) {
  if (view === 'mine' && !authStore.isAuthenticated) {
    promptLogin()
    return
  }
  activeView.value = view
  fetchCoupons()
}

function couponState(coupon) {
  return coupon.status
}

function publicButtonLabel(coupon) {
  const state = couponState(coupon)
  if (state === 'claimed') {
    return '已领取'
  }
  if (state === 'expired') {
    return '已失效'
  }
  if (state === 'claimed') {
    return '已达限领'
  }
  if (state === 'soldout') {
    return '已领完'
  }
  return authStore.isAuthenticated ? '立即领取' : '登录领取'
}

function mineStatusText(coupon) {
  const state = couponState(coupon)
  if (state === 'locked') {
    return '待支付订单占用中'
  }
  if (state === 'used') {
    return '已使用'
  }
  if (state === 'expired') {
    return '已过期'
  }
  return '暂不可用'
}

function scopeTypeLabel(type) {
  return Number(type) === 1 ? '全场通用' : Number(type) === 2 ? '指定分类' : '指定场景'
}

async function claimCoupon(coupon) {
  if (couponState(coupon) !== 'available') {
    return
  }
  if (!authStore.isAuthenticated) {
    promptLogin()
    return
  }
  try {
    await claimCouponRequest(coupon.id)
    showToast(`${coupon.name}领取成功`)
    await fetchCoupons()
  } catch {
    loadError.value = '领取失败，请刷新后重试'
  }
}

function promptLogin() {
  router.push(`/login?redirect=${encodeURIComponent('/coupons')}`)
}

function resetFilters() {
  scopeFilter.value = 'all'
  validityFilter.value = 'all'
  fetchCoupons()
}

function setScopeFilter(value) {
  scopeFilter.value = value
  fetchCoupons()
}

function setValidityFilter(value) {
  validityFilter.value = value
  fetchCoupons()
}

async function fetchCoupons() {
  loading.value = true
  loadError.value = ''
  try {
    const params = buildQuery()
    if (authStore.isAuthenticated) {
      myCoupons.value = (await getMyCoupons({})).map(normalizeMine)
      claimedTemplateIds.value = new Set(myCoupons.value.map((item) => item.templateId))
    } else {
      myCoupons.value = []
      claimedTemplateIds.value = new Set()
    }
    publicCoupons.value = (await getPublicCoupons(params)).map(normalizePublic)
    if (activeView.value === 'mine') {
      myCoupons.value = (await getMyCoupons(params)).map(normalizeMine)
    }
  } catch {
    loadError.value = '优惠券加载失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

function buildQuery() {
  const scopeMap = { full: 1, category: 2, scene: 3 }
  const query = {}
  if (scopeMap[scopeFilter.value]) {
    query.scopeType = scopeMap[scopeFilter.value]
  }
  if (validityFilter.value === 'valid') {
    query.status = 1
  } else if (validityFilter.value === 'expiring') {
    query.status = 1
    query.expiring = true
  } else if (validityFilter.value === 'expired') {
    query.status = 4
  }
  return query
}

function normalizePublic(item) {
  const userCount = myCoupons.value.filter(
    (coupon) => coupon.templateId === item.id,
  ).length
  const soldOut = item.claimedQuantity >= item.totalQuantity
  const claimed = userCount >= item.perUserLimit
  return {
    id: item.id,
    name: item.templateName,
    templateId: item.id,
    amount: Number(item.discountAmount).toFixed(0),
    threshold: Number(item.thresholdAmount).toFixed(0),
    scopeType: item.scopeType,
    scopeLabel:
      item.scopeType === 1 ? '全场可用' : item.scopeType === 2 ? '分类专享' : '场景专享',
    validity: `${formatDate(item.validStart)} - ${formatDate(item.validEnd)}`,
    badge:
      item.claimedQuantity >= item.totalQuantity
        ? '已领完'
        : `剩余 ${item.totalQuantity - item.claimedQuantity}`,
    status: claimed ? 'claimed' : soldOut ? 'soldout' : 'available',
  }
}

function normalizeMine(item) {
  const statusMap = { 1: 'available', 2: 'locked', 3: 'used', 4: 'expired' }
  const daysLeft =
    (new Date(item.validEnd.replace(' ', 'T')).getTime() - Date.now()) /
    (24 * 60 * 60 * 1000)
  return {
    id: item.id,
    templateId: item.templateId,
    name: item.name,
    amount: Number(item.discountAmount).toFixed(0),
    threshold: Number(item.thresholdAmount).toFixed(0),
    scopeType: item.scopeType,
    scopeLabel:
      item.scopeType === 1 ? '全场可用' : item.scopeType === 2 ? '分类专享' : '场景专享',
    validity: `${formatDate(item.validStart)} - ${formatDate(item.validEnd)}`,
    badge: statusMap[item.status] === 'available' ? '可使用' : item.unavailableReason || '状态更新',
    status:
      item.status === 1 && daysLeft <= 7 && daysLeft >= 0
        ? 'expiring'
        : statusMap[item.status] || 'expired',
  }
}

function formatDate(value) {
  return value ? value.slice(0, 10).replaceAll('-', '.') : ''
}
</script>

<style scoped>
.coupons-page {
  --ink: #02173e;
  --paper: #f8f6f1;
  --paper-deep: #ece9e1;
  --orange: #f99418;
  --muted: #69717d;
  --line: rgba(2, 23, 62, 0.14);
  min-height: 100vh;
  overflow: clip;
  color: var(--ink);
  background: var(--paper);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.coupons-page * {
  box-sizing: border-box;
}

.coupons-page a {
  color: inherit;
  text-decoration: none;
}

.coupons-page button {
  font: inherit;
  cursor: pointer;
}

.coupons-intro {
  padding: clamp(142px, 10.2vw, 210px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2))
    clamp(64px, 5vw, 96px);
  background:
    linear-gradient(
      90deg,
      transparent calc(50% - 0.5px),
      rgba(2, 23, 62, 0.09) 50%,
      transparent calc(50% + 0.5px)
    ),
    linear-gradient(180deg, #f8f6f1, #f1eee7);
}

.coupons-intro-meta {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line);
}

.coupons-intro-meta p,
.coupons-intro-meta span {
  margin: 0;
  color: rgba(2, 23, 62, 0.48);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.coupons-title-row {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(340px, 0.42fr);
  gap: clamp(60px, 9vw, 170px);
  align-items: end;
  padding-top: clamp(36px, 4vw, 66px);
}

.coupons-title-row h1 {
  display: flex;
  flex-direction: column;
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(66px, 5.8vw, 118px);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.075em;
}

.coupons-title-row h1 em {
  margin: 14px 0 0 clamp(28px, 4vw, 78px);
  color: transparent;
  font-style: normal;
  white-space: nowrap;
  -webkit-text-stroke: 1px rgba(2, 23, 62, 0.72);
}

.coupons-title-row > div > p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.9;
}

.coupon-summary {
  display: flex;
  align-items: baseline;
  gap: 13px;
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

.coupon-summary span {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 29px;
}

.coupon-summary small {
  color: rgba(2, 23, 62, 0.44);
  font-size: 9px;
}

.coupon-center {
  width: min(1680px, calc(100% - clamp(48px, 7.5vw, 192px)));
  margin-inline: auto;
  padding-bottom: clamp(102px, 8vw, 148px);
}

.coupon-center-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
  border-bottom: 1px solid var(--line);
}

.coupon-view-tabs {
  display: flex;
}

.coupon-view-tabs button {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 64px;
  padding: 0 25px;
  color: rgba(2, 23, 62, 0.5);
  background: transparent;
  border: 0;
  border-right: 1px solid var(--line);
  font-size: 11px;
}

.coupon-view-tabs button:first-child {
  border-left: 1px solid var(--line);
}

.coupon-view-tabs button.active {
  color: #fff;
  background: var(--ink);
}

.coupon-view-tabs small {
  display: grid;
  width: 19px;
  height: 19px;
  color: var(--ink);
  background: var(--orange);
  border-radius: 50%;
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 8px;
  place-items: center;
}

.login-entry {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  color: rgba(2, 23, 62, 0.58);
  background: transparent;
  border: 0;
  font-size: 10px;
}

.coupon-filters {
  display: flex;
  gap: 54px;
  padding: 21px 0;
  border-bottom: 1px solid var(--line);
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.filter-row > span {
  color: rgba(2, 23, 62, 0.44);
  font-size: 9px;
  white-space: nowrap;
}

.filter-row > div {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.filter-row button {
  min-height: 32px;
  padding: 0 11px;
  color: rgba(2, 23, 62, 0.55);
  background: transparent;
  border: 1px solid rgba(2, 23, 62, 0.12);
  font-size: 9px;
}

.filter-row button.active {
  color: #fff;
  background: var(--ink);
  border-color: var(--ink);
}

.coupon-result-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin-top: 28px;
}

.coupon-result-meta p {
  margin: 0;
  color: rgba(2, 23, 62, 0.46);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.coupon-result-meta button {
  padding: 0;
  background: transparent;
  border: 0;
  color: rgba(2, 23, 62, 0.55);
  font-size: 9px;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.coupon-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 22px;
}

.coupon-card {
  display: grid;
  grid-template-columns: 235px 1fr;
  min-height: 225px;
  border: 1px solid var(--line);
}

.coupon-value {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: var(--ink);
}

.coupon-value::after {
  position: absolute;
  top: 0;
  right: -1px;
  bottom: 0;
  border-right: 1px dashed rgba(255, 255, 255, 0.26);
  content: '';
}

.coupon-value span {
  align-self: center;
  margin-bottom: -9px;
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 16px;
}

.coupon-value strong {
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 64px;
  font-weight: 400;
  line-height: 1;
}

.coupon-value small {
  margin-top: 10px;
  color: rgba(255, 255, 255, 0.54);
  font-size: 9px;
}

.coupon-detail {
  display: flex;
  flex-direction: column;
  padding: 24px 24px 20px;
  background: #fff;
}

.coupon-detail-head {
  display: flex;
  justify-content: space-between;
  gap: 18px;
}

.coupon-detail-head p {
  margin: 0 0 8px;
  color: var(--orange);
  font-size: 9px;
  letter-spacing: 0.08em;
}

.coupon-detail-head h2 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 25px;
  font-weight: 600;
}

.coupon-detail-head > span {
  align-self: flex-start;
  padding: 6px 8px;
  color: rgba(2, 23, 62, 0.58);
  background: var(--paper-deep);
  font-size: 8px;
  white-space: nowrap;
}

.coupon-rules {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 22px;
  color: var(--muted);
  font-size: 9px;
}

.coupon-action {
  display: flex;
  align-items: center;
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

.coupon-action button,
.coupon-action > a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 17px;
  color: #fff;
  background: var(--ink);
  border: 1px solid var(--ink);
  font-size: 10px;
}

.coupon-action button:disabled {
  color: rgba(2, 23, 62, 0.4);
  background: transparent;
  border-color: rgba(2, 23, 62, 0.14);
  cursor: not-allowed;
}

.coupon-action > span {
  color: rgba(2, 23, 62, 0.46);
  font-size: 9px;
}

.coupon-card.status-expired,
.coupon-card.status-used {
  opacity: 0.56;
}

.coupon-card.status-expired .coupon-value,
.coupon-card.status-used .coupon-value {
  background: #303642;
}

.coupon-empty {
  display: grid;
  min-height: 420px;
  padding: 70px 20px;
  text-align: center;
  place-content: center;
  place-items: center;
}

.coupon-empty > span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.coupon-empty h2 {
  margin: 18px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 40px;
  font-weight: 600;
}

.coupon-empty p {
  margin: 13px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.coupon-empty button {
  min-height: 42px;
  margin-top: 24px;
  padding: 0 18px;
  color: #fff;
  background: var(--ink);
  border: 0;
  font-size: 10px;
}

.coupon-rules-section {
  display: grid;
  grid-template-columns: minmax(330px, 0.8fr) minmax(520px, 1.2fr);
  gap: clamp(70px, 10vw, 170px);
  padding: clamp(94px, 8vw, 142px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2));
  background: var(--paper-deep);
}

.section-kicker {
  margin: 0;
  color: rgba(2, 23, 62, 0.46);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.coupon-rules-section h2 {
  margin: 24px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(52px, 4.4vw, 82px);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -0.06em;
}

.coupon-rule-list article {
  display: grid;
  grid-template-columns: 52px 1fr;
  gap: 18px;
  padding: 22px 0;
  border-top: 1px solid var(--line);
}

.coupon-rule-list article:last-child {
  border-bottom: 1px solid var(--line);
}

.coupon-rule-list article > span {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
}

.coupon-rule-list h3 {
  margin: 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 22px;
  font-weight: 600;
}

.coupon-rule-list p {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.75;
}

.coupon-closing {
  padding: clamp(92px, 8vw, 144px) max(clamp(24px, 3.75vw, 96px), calc((100vw - 1680px) / 2));
  color: #fff;
  background: var(--ink);
}

.coupon-closing > p {
  margin: 0;
  color: rgba(255, 255, 255, 0.4);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.13em;
}

.coupon-closing h2 {
  margin: 25px 0 0;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(64px, 6vw, 112px);
  font-weight: 600;
  line-height: 1.03;
  letter-spacing: -0.07em;
}

.coupon-closing > div {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-top: 40px;
}

.coupon-closing a:first-child {
  display: flex;
  align-items: center;
  gap: 26px;
  min-height: 52px;
  padding: 0 18px;
  color: var(--ink);
  background: var(--orange);
  font-size: 11px;
  font-weight: 650;
}

.coupon-closing a:last-child {
  padding-bottom: 6px;
  color: rgba(255, 255, 255, 0.68);
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
  font-size: 10px;
}

@media (max-width: 1100px) {
  .coupon-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .coupons-intro {
    padding: 126px 20px 58px;
  }

  .coupons-title-row {
    grid-template-columns: 1fr;
    gap: 34px;
  }

  .coupons-title-row h1 {
    font-size: clamp(54px, 15vw, 82px);
  }

  .coupons-title-row h1 em {
    margin-left: 16px;
    white-space: normal;
  }

  .coupon-center {
    width: calc(100% - 40px);
  }

  .coupon-center-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
    padding-bottom: 14px;
  }

  .coupon-view-tabs {
    width: 100%;
  }

  .coupon-view-tabs button {
    flex: 1;
    justify-content: center;
    padding-inline: 10px;
  }

  .coupon-filters {
    flex-direction: column;
    gap: 16px;
  }

  .filter-row {
    align-items: flex-start;
  }

  .coupon-card {
    grid-template-columns: 170px 1fr;
  }

  .coupon-value strong {
    font-size: 52px;
  }

  .coupon-rules-section {
    grid-template-columns: 1fr;
    gap: 42px;
    padding-inline: 20px;
  }

  .coupon-closing {
    padding-inline: 20px;
  }
}

@media (max-width: 560px) {
  .coupons-intro-meta {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .coupon-card {
    grid-template-columns: 1fr;
  }

  .coupon-value {
    min-height: 145px;
  }

  .coupon-value::after {
    right: 0;
    bottom: -1px;
    left: 0;
    border-right: 0;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.26);
  }

  .coupon-detail {
    min-height: 190px;
  }

  .filter-row {
    flex-direction: column;
    gap: 9px;
  }

  .coupon-closing > div {
    align-items: flex-start;
    flex-direction: column;
  }
}

/* Typography and contrast normalization */
.coupons-page {
  --muted: var(--text-secondary);
}

.coupons-intro-meta p,
.coupons-intro-meta span,
.coupon-summary small,
.coupon-view-tabs button,
.coupon-view-tabs small,
.login-entry,
.filter-row > span,
.filter-row button,
.coupon-result-meta p,
.coupon-result-meta button,
.coupon-detail-head p,
.coupon-detail-head > span,
.coupon-rules,
.coupon-action button,
.coupon-action > a,
.coupon-action > span,
.coupon-value small,
.coupon-empty > span,
.section-kicker,
.coupon-rule-list article > span,
.coupon-closing > p,
.coupon-closing a:last-child {
  font-size: var(--type-caption);
}

.coupons-intro-meta p,
.coupons-intro-meta span,
.coupon-summary small,
.login-entry,
.filter-row > span,
.coupon-result-meta p,
.coupon-result-meta button,
.coupon-detail-head > span,
.coupon-rules,
.coupon-action > span,
.coupon-empty p,
.section-kicker,
.coupon-rule-list p {
  color: var(--text-secondary);
}

.coupons-title-row h1 {
  font-size: clamp(60px, 4.5vw, 90px);
  line-height: 1.02;
}

.coupons-title-row > div > p {
  color: var(--text-secondary);
  font-size: var(--type-body);
  line-height: 1.85;
}

.coupon-view-tabs button {
  color: var(--text-secondary);
  font-size: var(--type-compact);
}

.coupon-view-tabs button.active {
  color: #fff;
}

.coupon-view-tabs small {
  width: 22px;
  height: 22px;
}

.filter-row button {
  min-height: 36px;
  color: var(--text-secondary);
  font-size: var(--type-caption);
}

.filter-row button.active {
  color: #fff;
}

.coupon-detail-head p {
  color: var(--text-accent-readable);
}

.coupon-detail-head > span {
  font-size: var(--type-caption);
  color: var(--text-secondary);
}

.coupon-action button,
.coupon-action > a,
.coupon-empty button {
  font-size: var(--type-compact);
}

.coupon-action button:disabled {
  color: #667080;
}

.coupon-card.status-expired,
.coupon-card.status-used {
  opacity: 1;
}

.coupon-empty p {
  font-size: 14px;
}

.coupon-rules-section h2 {
  font-size: clamp(46px, 3.7vw, 70px);
}

.coupon-rule-list article > span {
  color: var(--text-accent-readable);
}

.coupon-rule-list p {
  font-size: 14px;
  line-height: 1.75;
}

.coupon-closing > p,
.coupon-closing a:last-child {
  color: var(--text-on-dark-secondary);
}

.coupon-closing h2 {
  font-size: clamp(60px, 4.8vw, 88px);
}

.coupon-closing a:first-child {
  font-size: 14px;
}

@media (max-width: 900px) {
  .coupons-title-row h1 {
    font-size: clamp(34px, 10.5vw, 52px);
  }

  .coupons-title-row h1 em {
    margin-left: 0;
    white-space: nowrap;
  }

  .coupon-rules-section h2 {
    font-size: clamp(40px, 10vw, 56px);
  }

  .coupon-closing h2 {
    font-size: clamp(48px, 13vw, 72px);
  }
}
</style>
