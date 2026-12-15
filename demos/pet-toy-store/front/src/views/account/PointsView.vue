<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgePercent,
  Coins,
  Crown,
  Sparkles,
  TrendingUp,
} from '@lucide/vue'
import AccountShell from '@/components/account/AccountShell.vue'
import { getMemberAccount, getPointRecords } from '@/api/member/membership'
import { showToast } from '@/composables/useToast'
import { formatMoney } from '@/utils/format'

const activeRecordType = ref('ALL')
const memberAccount = ref(null)
const records = ref([])
const loading = ref(false)
const recordTypeOptions = [
  { value: 'ALL', label: '全部流水' },
  { value: 'income', label: '积分收入' },
  { value: 'expense', label: '积分支出' },
]

const activeRules = computed(() => {
  if (activeRecordType.value === 'ALL') return records.value
  return records.value.filter((record) => record.type === activeRecordType.value)
})

const memberLevels = [
  { name: '普通会员', mark: '01', threshold: '¥0', pointRate: '1.0×', discount: '20%' },
  { name: '银卡会员', mark: '02', threshold: '¥500', pointRate: '1.2×', discount: '25%' },
  { name: '金卡会员', mark: '03', threshold: '¥2,000', pointRate: '1.5×', discount: '30%' },
]

const pointsBalance = computed(() => Number(memberAccount.value?.pointsBalance || 0))
const pointsMultiplier = computed(() =>
  Number(memberAccount.value?.pointsMultiplier || 1),
)
const discountPercent = computed(() =>
  Math.round(Number(memberAccount.value?.pointsDiscountRate || 0) * 100),
)
const memberLevel = computed(() => Number(memberAccount.value?.memberLevel || 1))
const memberLevelName = computed(
  () => memberAccount.value?.memberLevelName || '普通会员',
)
const totalNetPaid = computed(() =>
  formatMoney(memberAccount.value?.totalNetPaidAmount || 0),
)
const summaryMetrics = computed(() => [
  {
    icon: Coins,
    label: '可用积分',
    value: pointsBalance.value.toLocaleString('zh-CN'),
    hint: `约可抵扣 ${formatMoney(pointsBalance.value / 100)}`,
  },
  {
    icon: TrendingUp,
    label: '累计净实付',
    value: totalNetPaid.value,
    hint: '退款后实时重算',
  },
  {
    icon: BadgePercent,
    label: '积分倍率',
    value: `${pointsMultiplier.value.toFixed(1)}×`,
    hint: `${memberLevelName.value}权益`,
  },
  {
    icon: Sparkles,
    label: '抵扣上限',
    value: `${discountPercent.value}%`,
    hint: '每笔订单最高抵扣比例',
  },
])

async function loadMember() {
  loading.value = true
  try {
    const [account, pointRecords] = await Promise.all([
      getMemberAccount(),
      getPointRecords(),
    ])
    memberAccount.value = account
    records.value = (pointRecords || []).map((record) => {
      const change = Number(record.changePoints || 0)
      return {
        id: record.id,
        title: record.description || pointTypeLabel(record.bizType),
        time: record.createdAt,
        change: `${change >= 0 ? '+' : ''}${change}`,
        type: change >= 0 ? 'income' : 'expense',
      }
    })
  } catch (error) {
    showToast(error?.message || '积分与会员信息加载失败')
  } finally {
    loading.value = false
  }
}

function pointTypeLabel(type) {
  return (
    {
      1: '购物积分抵扣',
      2: '订单取消返还',
      3: '订单完成奖励',
      4: '售后退款返还',
      5: '退款后积分调整',
    }[Number(type)] || '积分变动'
  )
}

onMounted(loadMember)
</script>

<template>
  <AccountShell
    active="points"
    eyebrow="POINTS & MEMBERSHIP"
    title="积分会员。"
    description="每一笔净实付都会累积会员成长，积分可以在结算时按规则抵扣。"
  >
    <section class="points-hero">
      <div class="points-hero-copy">
        <span class="level-chip"
          ><Crown :size="15" aria-hidden="true" />{{ memberLevelName }}</span
        >
        <h2>{{ pointsBalance.toLocaleString('zh-CN') }}</h2>
        <p>可用积分</p>
        <small>
          100 积分 = ¥1，当前每笔订单最高抵扣 {{ discountPercent }}%。
        </small>
      </div>
      <div class="level-track" aria-label="会员等级">
        <div
          v-for="(level, index) in memberLevels"
          :key="level.name"
          :class="{ active: index + 1 === memberLevel }"
        >
          <span>{{ level.mark }}</span>
          <strong>{{ level.name }}</strong>
          <small>{{ level.threshold }}</small>
        </div>
      </div>
      <div class="gold-note">
        <Sparkles :size="22" aria-hidden="true" />
        <div>
          <strong>{{ memberLevel === 3 ? '已达到最高会员等级' : '继续积累会员成长' }}</strong>
          <span>
            后续订单按 {{ pointsMultiplier.toFixed(1) }} 倍发放积分，退款后只影响后续权益。
          </span>
        </div>
      </div>
    </section>

    <section class="metric-grid">
      <article v-for="metric in summaryMetrics" :key="metric.label">
        <span><component :is="metric.icon" :size="19" aria-hidden="true" /></span>
        <p>{{ metric.label }}</p>
        <strong>{{ metric.value }}</strong>
        <small>{{ metric.hint }}</small>
      </article>
    </section>

    <div class="points-layout">
      <section class="aw-panel point-records">
        <header class="aw-panel-head">
          <div>
            <p>POINTS ACTIVITY</p>
            <h3>积分流水</h3>
          </div>
          <div class="record-filter">
            <button
              v-for="option in recordTypeOptions"
              :key="option.value"
              type="button"
              :class="{ active: activeRecordType === option.value }"
              @click="activeRecordType = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </header>

        <div v-if="activeRules.length" class="record-list">
          <article v-for="record in activeRules" :key="record.id">
            <span class="record-icon" :class="record.type">
              <ArrowDownLeft v-if="record.type === 'income'" :size="17" aria-hidden="true" />
              <ArrowUpRight v-else :size="17" aria-hidden="true" />
            </span>
            <div>
              <strong>{{ record.title }}</strong>
              <small>{{ record.time }}</small>
            </div>
            <b :class="record.type">{{ record.change }}</b>
          </article>
        </div>
        <div v-else class="record-empty">当前筛选下暂无积分流水</div>
      </section>

      <aside class="member-rules">
        <section class="gold-card">
          <p>{{ memberLevelName }}</p>
          <h3>{{ memberLevelName }}</h3>
          <span>积分 {{ pointsMultiplier.toFixed(1) }} 倍</span>
          <strong>订单最高抵扣 {{ discountPercent }}%</strong>
          <div class="card-ring" aria-hidden="true">MEMBER</div>
        </section>

        <section class="aw-panel rule-panel">
          <header class="aw-panel-head">
            <div>
              <p>MEMBER RULES</p>
              <h3>等级规则</h3>
            </div>
          </header>
          <div class="rule-list">
            <div
              v-for="rule in memberLevels"
              :key="rule.name"
              :class="{ current: rule.name === memberLevelName }"
            >
              <strong>{{ rule.name }}</strong>
              <span>累计实付 {{ rule.threshold }}</span>
              <small>{{ rule.pointRate }} · 抵扣 {{ rule.discount }}</small>
            </div>
          </div>
        </section>
      </aside>
    </div>
  </AccountShell>
</template>

<style scoped>
.points-hero {
  background: var(--ink);
  border-radius: 18px;
  color: #fff;
  display: grid;
  gap: 28px;
  grid-template-columns: 0.78fr 1.22fr;
  overflow: hidden;
  padding: 30px;
  position: relative;
}

.points-hero::after {
  background: rgba(104, 201, 190, 0.14);
  border-radius: 50%;
  content: '';
  height: 300px;
  position: absolute;
  right: -110px;
  top: -160px;
  width: 300px;
}

.level-chip {
  align-items: center;
  color: var(--sun);
  display: inline-flex;
  font-size: 11px;
  font-weight: 900;
  gap: 7px;
  letter-spacing: 1.5px;
}

.points-hero-copy h2 {
  color: var(--sun);
  font-size: clamp(60px, 5.2vw, 106px);
  letter-spacing: -4px;
  line-height: 1;
  margin: 22px 0 0;
}

.points-hero-copy p {
  font-size: 15px;
  font-weight: 900;
  margin: 8px 0 0;
}

.points-hero-copy small {
  color: rgba(255, 255, 255, 0.58);
  display: block;
  font-size: 11px;
  line-height: 1.6;
  margin-top: 16px;
}

.level-track {
  align-self: end;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, 1fr);
  position: relative;
  z-index: 1;
}

.level-track div {
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.62);
  padding-top: 12px;
}

.level-track div.active {
  border-color: var(--sun);
  color: #fff;
}

.level-track span,
.level-track strong,
.level-track small {
  display: block;
}

.level-track span {
  color: var(--sun);
  font-size: 11px;
  margin-bottom: 6px;
}

.level-track strong {
  font-size: 14px;
}

.level-track small {
  font-size: 11px;
  margin-top: 5px;
}

.gold-note {
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  display: flex;
  gap: 12px;
  grid-column: 1 / -1;
  padding: 13px 15px;
  position: relative;
  z-index: 1;
}

.gold-note svg {
  color: var(--sun);
  flex-shrink: 0;
}

.gold-note strong,
.gold-note span {
  display: block;
}

.gold-note strong {
  font-size: 12px;
}

.gold-note span {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  margin-top: 3px;
}

.metric-grid {
  display: grid;
  gap: 1px;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 16px;
}

.metric-grid article {
  background: #fffdf8;
  min-height: 150px;
  padding: 20px;
}

.metric-grid article:first-child {
  border-radius: 14px 0 0 14px;
}

.metric-grid article:last-child {
  border-radius: 0 14px 14px 0;
}

.metric-grid article > span {
  align-items: center;
  background: var(--canvas);
  border-radius: 50%;
  display: flex;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.metric-grid p {
  color: var(--muted-ink);
  font-size: 11px;
  margin: 14px 0 5px;
}

.metric-grid strong {
  display: block;
  font-size: 24px;
}

.metric-grid small {
  color: var(--muted-ink);
  display: block;
  font-size: 11px;
  margin-top: 4px;
}

.points-layout {
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) 310px;
  margin-top: 16px;
}

.record-filter {
  align-items: center;
  display: flex;
  gap: 4px;
}

.record-filter button {
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  padding: 6px 8px;
}

.record-filter button.active {
  color: var(--coral-ink);
}

.record-list {
  display: flex;
  flex-direction: column;
}

.record-list article {
  align-items: center;
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 12px;
  grid-template-columns: 38px 1fr auto;
  padding: 14px 0;
}

.record-list article:last-child {
  border-bottom: 0;
  padding-bottom: 2px;
}

.record-icon {
  align-items: center;
  border-radius: 50%;
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
}

.record-icon.income {
  background: rgba(104, 201, 190, 0.18);
  color: #2f6f67;
}

.record-icon.expense {
  background: rgba(245, 119, 86, 0.14);
  color: var(--coral-ink);
}

.record-list strong,
.record-list small {
  display: block;
}

.record-list strong {
  font-size: 12px;
}

.record-list small {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 4px;
}

.record-list b {
  font-size: 15px;
}

.record-list b.income {
  color: #2f6f67;
}

.record-list b.expense {
  color: var(--coral-ink);
}

.record-empty {
  color: var(--muted-ink);
  font-size: 12px;
  padding: 38px 0;
  text-align: center;
}

.member-rules {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.gold-card {
  background: linear-gradient(145deg, #f7d266, #e9b93b);
  border-radius: 16px;
  color: var(--ink);
  min-height: 240px;
  overflow: hidden;
  padding: 24px;
  position: relative;
}

.gold-card p {
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
  margin: 0;
}

.gold-card h3 {
  font-size: 31px;
  margin: 14px 0 6px;
}

.gold-card > span,
.gold-card > strong {
  display: block;
  font-size: 11px;
  margin-top: 4px;
}

.card-ring {
  align-items: center;
  border: 1px solid rgba(37, 54, 69, 0.2);
  border-radius: 50%;
  bottom: -38px;
  display: flex;
  font-size: 27px;
  font-weight: 900;
  height: 150px;
  justify-content: center;
  opacity: 0.24;
  position: absolute;
  right: -28px;
  transform: rotate(-13deg);
  width: 150px;
}

.rule-list {
  display: flex;
  flex-direction: column;
}

.rule-list > div {
  border-bottom: 1px solid var(--line);
  display: grid;
  gap: 4px;
  padding: 13px 0;
}

.rule-list > div:last-child {
  border-bottom: 0;
}

.rule-list strong {
  font-size: 12px;
}

.rule-list span,
.rule-list small {
  color: var(--muted-ink);
  font-size: 11px;
}

.rule-list .current strong {
  color: var(--coral-ink);
}

@media (max-width: 1180px) {
  .points-layout {
    grid-template-columns: 1fr;
  }

  .member-rules {
    display: grid;
    grid-template-columns: 0.9fr 1.1fr;
  }
}

@media (max-width: 800px) {
  .points-hero {
    grid-template-columns: 1fr;
    padding: 24px 20px;
  }

  .metric-grid {
    grid-template-columns: 1fr 1fr;
  }

  .metric-grid article,
  .metric-grid article:first-child,
  .metric-grid article:last-child {
    border-radius: 12px;
  }

  .member-rules {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .record-filter {
    flex-wrap: wrap;
  }

  .aw-panel-head {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
