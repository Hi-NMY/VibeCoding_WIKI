<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowUpRight,
  Bell,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  PawPrint,
  RotateCw,
  Sparkles,
  UserRound,
} from '@lucide/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { showToast } from '@/composables/useToast'
import { getMemberAccount } from '@/api/member/membership'
import { getOrders } from '@/api/trade/orders'
import { useAuthStore } from '@/store/modules/auth'
import { useAccountStore } from '@/store/modules/account'

const props = defineProps({
  active: {
    type: String,
    required: true,
  },
  eyebrow: {
    type: String,
    default: 'MY ACCOUNT',
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
})

const accountNav = [
  { id: 'overview', label: '账户概览', to: '/account', icon: LayoutDashboard },
  { id: 'orders', label: '我的订单', to: '/account/orders', icon: Package },
  { id: 'profile', label: '个人资料', to: '/account/profile', icon: UserRound },
  { id: 'addresses', label: '收货地址', to: '/account/addresses', icon: MapPin },
  { id: 'pets', label: '宠物档案', to: '/account/pets', icon: PawPrint },
  { id: 'points', label: '积分会员', to: '/account/points', icon: Sparkles },
  { id: 'favorites', label: '我的收藏', to: '/account/favorites', icon: Heart },
  { id: 'stock-alerts', label: '到货提醒', to: '/account/stock-alerts', icon: Bell },
  { id: 'aftersales', label: '售后中心', to: '/account/aftersales', icon: RotateCw },
  { id: 'messages', label: '消息中心', to: '/messages', icon: MessageCircle },
]

const router = useRouter()
const authStore = useAuthStore()
const accountStore = useAccountStore()
const accountNavElement = ref(null)
const memberAccount = ref(null)
const orderCount = ref(0)

const nickname = computed(
  () => authStore.profile?.nickname || authStore.profile?.username || '账户用户',
)
const avatarText = computed(() => nickname.value.slice(0, 1))
const memberLevelName = computed(
  () => memberAccount.value?.memberLevelName || '会员',
)
const currentPetName = computed(
  () => accountStore.pets.find((pet) => pet.isCurrent)?.petName || '未选择',
)

onMounted(async () => {
  const [memberResult, orderResult] = await Promise.allSettled([
    getMemberAccount(),
    getOrders(),
  ])
  if (memberResult.status === 'fulfilled') {
    memberAccount.value = memberResult.value
  }
  if (orderResult.status === 'fulfilled') {
    orderCount.value = orderResult.value.length
  }
  await Promise.allSettled([accountStore.loadPets()])
})

watch(
  () => props.active,
  async (activeId) => {
    await nextTick()
    if (window.innerWidth > 900) return
    accountNavElement.value
      ?.querySelector(`[data-nav-id="${activeId}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  },
  { immediate: true },
)

async function logout() {
  await authStore.logout()
  showToast('已退出登录')
  router.push('/')
}
</script>

<template>
  <div class="account-page">
    <AppHeader />
    <main class="account-main">
      <header class="account-topbar">
        <RouterLink class="back-shop" to="/products">
          继续逛逛
          <ArrowUpRight :size="17" aria-hidden="true" />
        </RouterLink>
      </header>

      <div class="account-layout">
        <aside class="account-side">
          <div class="member-summary">
            <span class="avatar">{{ avatarText }}</span>
            <div>
              <small>你好，又见面了</small>
              <strong>{{ nickname }}</strong>
              <span>{{ memberLevelName }} · 当前宠物「{{ currentPetName }}」</span>
            </div>
          </div>
          <div class="member-metrics">
            <div>
              <strong>{{ memberAccount?.pointsBalance ?? '—' }}</strong
              ><span>积分</span>
            </div>
            <div>
              <strong>{{ orderCount }}</strong
              ><span>订单</span>
            </div>
            <div>
              <strong>{{ accountStore.pets.length }}</strong
              ><span>宠物</span>
            </div>
          </div>
          <nav ref="accountNavElement" class="account-nav" aria-label="个人中心导航">
            <RouterLink
              v-for="item in accountNav"
              :key="item.id"
              :to="item.to"
              :data-nav-id="item.id"
              :class="{ active: props.active === item.id }"
            >
              <component :is="item.icon" :size="17" aria-hidden="true" />
              {{ item.label }}
            </RouterLink>
          </nav>
          <button class="logout-button" type="button" @click="logout">
            <LogOut :size="17" aria-hidden="true" />
            退出登录
          </button>
        </aside>
        <section class="account-content">
          <slot />
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.account-page {
  background: var(--canvas);
  min-height: 100vh;
}

.account-main {
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 34px var(--page-gutter) 110px;
}

.account-topbar {
  align-items: center;
  display: flex;
  justify-content: flex-end;
}

.back-shop {
  align-items: center;
  border-bottom: 1px solid var(--ink);
  color: var(--ink);
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 900;
  gap: 5px;
  padding-bottom: 4px;
  text-decoration: none;
}

.account-layout {
  align-items: start;
  display: grid;
  gap: clamp(36px, 4vw, 72px);
  grid-template-columns: 280px minmax(0, 1fr);
  margin-top: 18px;
  min-width: 0;
}

.account-side {
  min-width: 0;
  position: sticky;
  top: 110px;
}

.member-summary {
  align-items: center;
  display: flex;
  gap: 13px;
}

.avatar {
  align-items: center;
  background: var(--ink);
  border-radius: 16px;
  color: var(--sun);
  display: flex;
  flex-shrink: 0;
  font-size: 22px;
  font-weight: 900;
  height: 52px;
  justify-content: center;
  transform: rotate(-3deg);
  width: 52px;
}

.member-summary small,
.member-summary strong,
.member-summary div > span {
  display: block;
}

.member-summary small {
  color: var(--muted-ink);
  font-size: 11px;
}

.member-summary strong {
  font-size: 18px;
  margin: 3px 0;
}

.member-summary div > span {
  color: var(--coral-ink);
  font-size: 11px;
  font-weight: 800;
}

.member-metrics {
  background: #fffdf8;
  border-radius: 12px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 20px;
  padding: 14px 8px;
}

.member-metrics div {
  text-align: center;
}

.member-metrics div + div {
  border-left: 1px solid var(--line);
}

.member-metrics strong,
.member-metrics span {
  display: block;
}

.member-metrics strong {
  font-size: 17px;
}

.member-metrics span {
  color: var(--muted-ink);
  font-size: 11px;
  margin-top: 3px;
}

.account-nav {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 24px;
}

.account-nav a {
  align-items: center;
  border-radius: 9px;
  color: var(--muted-ink);
  display: flex;
  font-size: 13px;
  font-weight: 800;
  gap: 10px;
  padding: 11px 12px;
  text-decoration: none;
  transition:
    background 160ms ease,
    color 160ms ease,
    transform 160ms ease;
}

.account-nav a:hover {
  background: #fffdf8;
  color: var(--ink);
}

.account-nav a.active {
  background: var(--ink);
  color: #fff;
  transform: translateX(5px);
}

.logout-button {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--muted-ink);
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 12px;
  gap: 9px;
  margin-top: 22px;
  padding: 9px 12px;
}

.account-content {
  min-width: 0;
}

@media (max-width: 900px) {
  .account-main {
    padding: 24px 20px 72px;
  }

  .account-layout {
    grid-template-columns: 1fr;
  }

  .account-side {
    position: static;
  }

  .account-nav {
    flex-direction: row;
    margin-left: -20px;
    margin-right: -20px;
    max-width: calc(100% + 40px);
    overflow-x: auto;
    padding: 2px 20px 10px;
    width: calc(100% + 40px);
  }

  .account-nav a {
    flex-shrink: 0;
    white-space: nowrap;
  }

  .account-nav a.active {
    transform: none;
  }

  .logout-button {
    display: none;
  }
}
</style>
