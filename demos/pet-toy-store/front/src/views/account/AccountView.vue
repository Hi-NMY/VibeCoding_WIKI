<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Heart,
  MapPin,
  Package,
  PawPrint,
  RotateCw,
  Sparkles,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { useAccountStore } from '@/store/modules/account'
import { getFavorites } from '@/api/notification/favorites'
import { getStockAlerts } from '@/api/notification/stock-alerts'
import { getMemberAccount, getPointRecords } from '@/api/member/membership'
import { getOrders } from '@/api/trade/orders'
import { getAfterSales } from '@/api/trade/aftersales'
import { formatMoney } from '@/utils/format'
import { resolveProductImage } from '@/utils/product-image'

const accountStore = useAccountStore()
const favoriteCount = ref(null)
const waitingStockCount = ref(null)
const memberAccount = ref(null)
const orders = ref([])
const pointRecords = ref([])
const afterSales = ref([])
const recentOrders = computed(() => orders.value.slice(0, 3))
const pendingCount = computed(
  () => afterSales.value.filter((item) => [1, 2].includes(Number(item.status))).length,
)

const shortcuts = computed(() => [
  {
    label: '待支付',
    value: orders.value.filter((order) => Number(order.status) === 1).length,
    icon: Sparkles,
    tone: 'yellow',
  },
  {
    label: '待收货',
    value: orders.value.filter((order) => Number(order.status) === 3).length,
    icon: Package,
    tone: 'blue',
  },
  {
    label: '待自提',
    value: orders.value.filter((order) => Number(order.status) === 5).length,
    icon: MapPin,
    tone: 'mint',
  },
  { label: '售后中', value: pendingCount.value, icon: RotateCw, tone: 'coral' },
])

const petTypeLabels = {
  1: '猫',
  2: '狗',
  3: '仓鼠',
  4: '兔',
  5: '鸟',
}
const chewLabels = {
  1: '轻咬',
  2: '中等',
  3: '强咬',
}

onMounted(async () => {
  const [
    _accountResult,
    favoriteResult,
    alertResult,
    memberResult,
    orderResult,
    pointResult,
    afterSaleResult,
  ] = await Promise.allSettled([
    Promise.all([
      accountStore.loadProfile(),
      accountStore.loadPets(),
      accountStore.loadAddresses(),
    ]),
    getFavorites(),
    getStockAlerts(),
    getMemberAccount(),
    getOrders(),
    getPointRecords(),
    getAfterSales(),
  ])
  if (favoriteResult.status === 'fulfilled') {
    favoriteCount.value = favoriteResult.value.length
  }
  if (alertResult.status === 'fulfilled') {
    waitingStockCount.value = alertResult.value.filter(
      (alert) => Number(alert.status) === 1,
    ).length
  }
  if (memberResult.status === 'fulfilled') memberAccount.value = memberResult.value
  if (orderResult.status === 'fulfilled') orders.value = orderResult.value || []
  if (pointResult.status === 'fulfilled') pointRecords.value = pointResult.value || []
  if (afterSaleResult.status === 'fulfilled') afterSales.value = afterSaleResult.value || []
})

const memberLevelName = computed(
  () => memberAccount.value?.memberLevelName || '会员',
)
const pointsBalance = computed(() => Number(memberAccount.value?.pointsBalance || 0))
const totalNetPaid = computed(() =>
  formatMoney(memberAccount.value?.totalNetPaidAmount || 0),
)
const pointsMultiplier = computed(() =>
  Number(memberAccount.value?.pointsMultiplier || 1).toFixed(1),
)

function orderSummary(order) {
  const items = order.items || []
  if (items.length === 1) return items[0].productName
  return items.length ? `${items[0].productName} 等 ${items.length} 件` : '订单商品'
}

function orderFulfillment(order) {
  return Number(order.fulfillmentType) === 2 ? '门店自提' : '快递配送'
}

function orderStatusLabel(status) {
  return (
    {
      1: '待支付',
      2: '待发货',
      3: '待收货',
      4: '备货中',
      5: '待自提',
      6: '已完成',
      7: '已取消',
      8: '售后暂停',
    }[Number(status)] || '状态未知'
  )
}

function pointType(changePoints) {
  return Number(changePoints) >= 0 ? 'income' : 'expense'
}

function pointChange(changePoints) {
  const value = Number(changePoints)
  return `${value >= 0 ? '+' : ''}${value}`
}
</script>

<template>
  <AccountShell
    active="overview"
    eyebrow="MY ACCOUNT"
    title="我的账户。"
    description="宠物、订单和会员信息都在这里，继续完成还没处理的事情。"
  >
    <section class="member-banner">
      <div class="member-banner-copy">
        <p><Sparkles :size="17" aria-hidden="true" />{{ memberLevelName }}</p>
        <h2>让每一次选择，<br />都更懂它一点。</h2>
        <span>累计净实付 {{ totalNetPaid }}，当前消费积分倍率 {{ pointsMultiplier }}×。</span>
      </div>
      <div class="points-orbit">
        <span>积分余额</span>
        <strong>{{ pointsBalance.toLocaleString('zh-CN') }}</strong>
        <small>100 积分 = ¥1</small>
      </div>
      <RouterLink class="member-link" to="/account/points">
        查看会员权益
        <ArrowRight :size="15" aria-hidden="true" />
      </RouterLink>
    </section>

    <section class="shortcut-grid" aria-label="订单快捷状态">
      <article v-for="shortcut in shortcuts" :key="shortcut.label">
        <span class="shortcut-icon" :class="shortcut.tone">
          <component :is="shortcut.icon" :size="19" aria-hidden="true" />
        </span>
        <div>
          <strong>{{ shortcut.value }}</strong>
          <span>{{ shortcut.label }}</span>
        </div>
      </article>
    </section>

    <section class="dashboard-section">
      <header class="section-heading">
        <div>
          <p>RECENT ORDERS</p>
          <h2>最近的订单</h2>
        </div>
        <RouterLink to="/account/orders">查看全部 {{ orders.length }} 笔 →</RouterLink>
      </header>
      <div class="recent-orders">
        <RouterLink
          v-for="order in recentOrders"
          :key="order.id"
          :to="`/account/orders/${order.id}`"
        >
          <div class="order-thumbs">
            <img
              v-for="item in order.items.slice(0, 2)"
              :key="item.id"
              :src="resolveProductImage(item.productName, item.imageUrl)"
              :alt="item.productName"
            />
          </div>
          <div class="recent-copy">
            <span>{{ orderStatusLabel(order.status) }} · {{ orderFulfillment(order) }}</span>
            <strong>{{ orderSummary(order) }}</strong>
            <small>{{ order.createdAt }}</small>
          </div>
          <div class="recent-price">
            <strong>{{ formatMoney(order.cashPayableAmount) }}</strong>
            <ChevronRight :size="16" aria-hidden="true" />
          </div>
        </RouterLink>
      </div>
    </section>

    <div class="lower-grid">
      <section class="dashboard-section pets-section">
        <header class="section-heading">
          <div>
            <p>MY PETS</p>
            <h2>家里的毛孩子</h2>
          </div>
          <RouterLink to="/account/pets">管理档案 →</RouterLink>
        </header>
        <div class="pet-list">
          <RouterLink v-for="pet in accountStore.pets" :key="pet.id" to="/account/pets">
            <span class="pet-avatar">{{ pet.petName.slice(0, 1) }}</span>
            <span>
              <strong>{{ pet.petName }}</strong>
              <small>
                {{ petTypeLabels[pet.petType] || '宠物' }} ·
                {{ pet.breedName || '品种未填写' }} ·
                {{ chewLabels[pet.chewLevel] || '咀嚼强度未记录' }}
              </small>
            </span>
            <b v-if="pet.isCurrent">当前</b>
            <PawPrint :size="15" aria-hidden="true" />
          </RouterLink>
          <p v-if="!accountStore.pets.length" class="pet-empty">
            还没有宠物档案，建立后可以获得更准确的商品推荐。
          </p>
        </div>
      </section>

      <section class="dashboard-section points-section">
        <header class="section-heading">
          <div>
            <p>POINTS ACTIVITY</p>
            <h2>积分流水</h2>
          </div>
          <RouterLink to="/account/points">全部流水 →</RouterLink>
        </header>
        <ul>
          <li v-for="record in pointRecords.slice(0, 3)" :key="record.id">
            <span>
              <strong>{{ record.description }}</strong>
              <small>{{ record.createdAt }}</small>
            </span>
            <b :class="pointType(record.changePoints)">{{ pointChange(record.changePoints) }}</b>
          </li>
        </ul>
      </section>
    </div>

    <section class="dashboard-section services-section">
      <header class="section-heading">
        <div>
          <p>QUICK ACCESS</p>
          <h2>继续处理</h2>
        </div>
      </header>
      <div class="service-links">
        <RouterLink to="/account/addresses">
          <span><MapPin :size="19" aria-hidden="true" /></span>
          <strong>收货地址</strong>
          <small>{{ accountStore.addresses.length }} 个常用地址</small>
        </RouterLink>
        <RouterLink to="/account/favorites">
          <span><Heart :size="19" aria-hidden="true" /></span>
          <strong>我的收藏</strong>
          <small>{{ favoriteCount ?? '—' }} 件喜欢的玩具</small>
        </RouterLink>
        <RouterLink to="/account/stock-alerts">
          <span><Bell :size="19" aria-hidden="true" /></span>
          <strong>到货提醒</strong>
          <small>{{ waitingStockCount ?? '—' }} 个款式待补货</small>
        </RouterLink>
        <RouterLink to="/account/aftersales">
          <span><RotateCw :size="19" aria-hidden="true" /></span>
          <strong>售后中心</strong>
          <small>{{ pendingCount }} 笔售后处理中</small>
        </RouterLink>
      </div>
    </section>
  </AccountShell>
</template>

<style scoped>
.member-banner {
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 20px;
  grid-template-columns: 1fr auto;
  overflow: hidden;
  padding: 30px;
  position: relative;
}

.member-banner::after {
  background: rgba(245, 200, 76, 0.13);
  border-radius: 50%;
  content: "";
  height: 250px;
  position: absolute;
  right: -80px;
  top: -120px;
  width: 250px;
}

.member-banner-copy {
  position: relative;
  z-index: 1;
}

.member-banner-copy > p {
  align-items: center;
  color: var(--sun);
  display: flex;
  font-size: 11px;
  font-weight: 900;
  gap: 7px;
  letter-spacing: 1.5px;
  margin: 0;
}

.member-banner-copy h2 {
  font-size: clamp(32px, 2.5vw, 52px);
  letter-spacing: -2px;
  line-height: 1.15;
  margin: 18px 0 10px;
}

.member-banner-copy > span {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
}

.points-orbit {
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  height: 160px;
  justify-content: center;
  position: relative;
  width: 160px;
  z-index: 1;
}

.points-orbit span,
.points-orbit small {
  color: rgba(255, 255, 255, 0.58);
  font-size: 11px;
}

.points-orbit strong {
  color: var(--sun);
  font-size: 36px;
  line-height: 1;
  margin: 7px 0;
}

.member-link {
  align-items: center;
  bottom: 28px;
  color: var(--sun);
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 5px;
  position: absolute;
  right: 30px;
  text-decoration: none;
}

.shortcut-grid {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 16px;
}

.shortcut-grid article {
  align-items: center;
  background: #fffdf8;
  display: flex;
  gap: 12px;
  justify-content: center;
  min-height: 92px;
  padding: 17px 20px;
  text-align: center;
}

.shortcut-grid article:first-child {
  border-radius: 13px 0 0 13px;
}

.shortcut-grid article:last-child {
  border-radius: 0 13px 13px 0;
}

.shortcut-icon {
  background: var(--canvas);
  border-radius: 50%;
  display: inline-grid;
  flex-shrink: 0;
  height: 40px;
  line-height: 0;
  place-items: center;
  vertical-align: middle;
  width: 40px;
}

.shortcut-icon svg {
  display: block;
  flex-shrink: 0;
  height: 19px;
  margin: auto;
  width: 19px;
}

.shortcut-icon.yellow { background: #f8e7b3; }
.shortcut-icon.blue { background: #dce8ef; }
.shortcut-icon.mint { background: #d9efeb; }
.shortcut-icon.coral { background: #f8ded6; }

.shortcut-grid strong,
.shortcut-grid article > div > span {
  display: block;
}

.shortcut-grid strong {
  font-size: 21px;
}

.shortcut-grid div > span {
  color: var(--muted-ink);
  font-size: 11px;
}

.dashboard-section {
  margin-top: 32px;
}

.section-heading {
  align-items: end;
  display: flex;
  justify-content: space-between;
}

.section-heading p {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0 0 5px;
}

.section-heading h2 {
  font-size: 26px;
  margin: 0;
}

.section-heading a {
  color: var(--ink);
  font-size: 11px;
  font-weight: 900;
  text-decoration: none;
}

.recent-orders {
  background: #fffdf8;
  border-radius: 14px;
  margin-top: 14px;
  overflow: hidden;
}

.recent-orders > a {
  align-items: center;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  display: grid;
  gap: 14px;
  grid-template-columns: 104px 1fr auto;
  padding: 13px 16px;
  text-decoration: none;
}

.recent-orders > a:last-child {
  border-bottom: 0;
}

.order-thumbs {
  display: flex;
  gap: 5px;
}

.order-thumbs img {
  aspect-ratio: 1;
  border-radius: 7px;
  height: 48px;
  object-fit: cover;
  width: 48px;
}

.recent-copy > span {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 900;
}

.recent-copy strong {
  display: block;
  font-size: 13px;
  margin-top: 4px;
}

.recent-copy small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin-top: 5px;
}

.recent-price {
  align-items: center;
  display: flex;
  gap: 8px;
}

.recent-price strong {
  font-size: 16px;
}

.lower-grid {
  display: grid;
  gap: 24px;
  grid-template-columns: 1fr 1fr;
  margin-top: 32px;
}

.lower-grid .dashboard-section {
  margin-top: 0;
}

.pet-list,
.points-section ul {
  background: #fffdf8;
  border-radius: 14px;
  margin: 14px 0 0;
  overflow: hidden;
  padding: 0;
}

.pet-list a {
  align-items: center;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  display: grid;
  gap: 10px;
  grid-template-columns: auto 1fr auto auto;
  padding: 13px 15px;
  text-decoration: none;
}

.pet-list a:last-child {
  border-bottom: 0;
}

.pet-empty {
  color: var(--muted-ink);
  font-size: 12px;
  line-height: 1.7;
  margin: 0;
  padding: 24px 18px;
}

.pet-avatar {
  align-items: center;
  background: var(--sun);
  border-radius: 50%;
  display: flex;
  font-size: 12px;
  font-weight: 900;
  height: 35px;
  justify-content: center;
  width: 35px;
}

.pet-list strong,
.pet-list small {
  display: block;
}

.pet-list strong {
  font-size: 12px;
}

.pet-list small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 3px;
}

.pet-list b {
  background: rgba(104, 201, 190, 0.16);
  border-radius: 999px;
  color: #2f6f67;
  font-size: 11px;
  padding: 5px 7px;
}

.points-section ul {
  list-style: none;
}

.points-section li {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  padding: 13px 15px;
}

.points-section li:last-child {
  border-bottom: 0;
}

.points-section strong,
.points-section small {
  display: block;
}

.points-section strong {
  font-size: 12px;
}

.points-section small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 3px;
}

.points-section b {
  font-size: 13px;
}

.points-section b.income {
  color: #2f6f67;
}

.points-section b.expense {
  color: var(--coral-ink);
}

.service-links {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 14px;
}

.service-links a {
  background: #fffdf8;
  border-radius: 13px;
  color: var(--ink);
  padding: 18px;
  text-decoration: none;
}

.service-links a > span {
  background: var(--canvas);
  border-radius: 50%;
  display: inline-grid;
  height: 38px;
  line-height: 0;
  margin-bottom: 16px;
  place-items: center;
  width: 38px;
}

.service-links a > span svg {
  display: block;
  margin: auto;
}

.service-links strong,
.service-links small {
  display: block;
}

.service-links strong {
  font-size: 13px;
}

.service-links small {
  color: var(--muted-ink);
  font-size: 11px;
  line-height: 1.5;
  margin-top: 4px;
}

@media (max-width: 1000px) {
  .shortcut-grid,
  .service-links {
    grid-template-columns: repeat(2, 1fr);
  }

  .lower-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .member-banner {
    grid-template-columns: 1fr;
  }

  .points-orbit {
    height: 130px;
    width: 130px;
  }

  .member-link {
    bottom: auto;
    position: static;
  }

  .shortcut-grid,
  .service-links {
    grid-template-columns: 1fr 1fr;
  }

  .shortcut-grid article:first-child,
  .shortcut-grid article:last-child {
    border-radius: 12px;
  }

  .recent-orders > a {
    grid-template-columns: 84px 1fr auto;
  }

  .order-thumbs img {
    height: 39px;
    width: 39px;
  }
}
</style>
