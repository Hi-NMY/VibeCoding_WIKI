<template>
  <div class="portal-page account-page">
    <SiteHeader />
    <main class="portal-container account-main">
      <header class="account-heading">
        <p class="portal-kicker">{{ eyebrow }}</p>
        <h1 class="portal-title is-compact">{{ title }}</h1>
        <p class="portal-lead">{{ description }}</p>
      </header>

      <div class="account-layout">
        <aside class="account-sidebar">
          <div class="account-user">
            <div class="account-avatar">{{ accountName.slice(0, 1) }}</div>
            <div>
              <strong>{{ accountName }}</strong>
              <span>{{ authStore.customer?.phone || '已登录会员' }}</span>
            </div>
          </div>
          <nav aria-label="个人中心导航">
            <router-link
              v-for="item in accountNavigation"
              :key="item.to"
              :to="item.to"
              :class="{ active: route.path === item.to }"
            >
              <component :is="item.icon" :size="17" :stroke-width="1.6" />
              <span>{{ item.label }}</span>
            </router-link>
          </nav>
          <button class="account-logout" type="button" @click="logout">
            <LogOut :size="17" :stroke-width="1.6" />
            <span>退出登录</span>
          </button>
        </aside>

        <section class="account-content">
          <slot />
        </section>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import {
  Bookmark,
  ClipboardList,
  Heart,
  House,
  LogOut,
  MapPin,
  MessageSquareText,
  Ruler,
  UserRound,
} from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'

import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import { logoutCustomerSession } from '@/api/auth/session'
import { useAuthStore } from '@/store/modules/auth'

defineProps({
  eyebrow: {
    type: String,
    default: 'MEMBER SPACE / 个人中心',
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const accountName = authStore.customer?.nickname || '正装会员'
const accountNavigation = [
  { label: '个人资料', to: '/account/profile', icon: UserRound },
  { label: '地址簿', to: '/account/addresses', icon: MapPin },
  { label: '正装偏好', to: '/account/preferences', icon: Ruler },
  { label: '商品收藏', to: '/account/product-favorites', icon: Heart },
  { label: '搭配收藏', to: '/account/outfit-favorites', icon: Bookmark },
  { label: '我的订单', to: '/account/orders', icon: ClipboardList },
  { label: '我的评价', to: '/account/reviews', icon: MessageSquareText },
]

async function logout() {
  await logoutCustomerSession().catch(() => undefined)
  authStore.clearSession()
  await router.push('/')
}
</script>

<style scoped>
.account-main {
  padding-top: 142px;
  padding-bottom: 120px;
}

.account-heading {
  max-width: 900px;
}

.account-layout {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: clamp(48px, 6vw, 110px);
  align-items: start;
  min-width: 0;
  margin-top: 54px;
}

.account-sidebar {
  position: sticky;
  top: 24px;
  min-width: 0;
  border-top: 1px solid var(--portal-line);
}

.account-user {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 22px 0;
  border-bottom: 1px solid var(--portal-line);
}

.account-avatar {
  display: grid;
  width: 46px;
  height: 46px;
  color: #fff;
  background: var(--portal-ink);
  border-radius: 50%;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 21px;
  place-items: center;
}

.account-user strong {
  display: block;
  font-size: 14px;
}

.account-user span {
  display: block;
  margin-top: 5px;
  color: var(--portal-muted);
  font-size: 12px;
}

.account-sidebar nav {
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  margin-top: 12px;
}

.account-sidebar nav a {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 48px;
  padding: 0 12px;
  color: var(--portal-muted);
  border-left: 2px solid transparent;
  font-size: 13px;
  transition:
    color 160ms ease,
    background-color 160ms ease,
    border-color 160ms ease;
}

.account-sidebar nav a:hover,
.account-sidebar nav a.active {
  color: var(--portal-ink);
  background: #fff;
  border-left-color: var(--portal-orange);
}

.account-logout {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 46px;
  margin-top: 18px;
  padding: 0 12px;
  color: #8f3f30;
  background: transparent;
  border: 0;
  border-top: 1px solid var(--portal-line);
  font-size: 13px;
  cursor: pointer;
}

.account-content {
  min-width: 0;
}

@media (max-width: 900px) {
  .account-main {
    padding-top: 106px;
    padding-bottom: 82px;
  }

  .account-layout {
    grid-template-columns: 1fr;
    gap: 30px;
    margin-top: 38px;
  }

  .account-sidebar {
    position: static;
    width: 100%;
    min-width: 0;
  }

  .account-user {
    display: none;
  }

  .account-sidebar nav {
    width: 100%;
    max-width: 100%;
    flex-direction: row;
    gap: 8px;
    overflow-x: auto;
    margin-top: 0;
    padding-bottom: 8px;
  }

  .account-sidebar nav a {
    flex: 0 0 auto;
    min-height: 40px;
    padding: 0 13px;
    background: #fff;
    border: 1px solid var(--portal-line);
    border-left-width: 1px;
  }

  .account-sidebar nav a.active {
    color: #fff;
    background: var(--portal-ink);
    border-color: var(--portal-ink);
  }
}
</style>
