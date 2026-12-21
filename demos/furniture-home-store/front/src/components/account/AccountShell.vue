<script setup>
import {
  Bell,
  Heart,
  MapPin,
  Package,
  RotateCcw,
  Star,
  UserRound,
} from '@lucide/vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import SiteHeader from '@/components/site/SiteHeader.vue'
import { useCommerceStore } from '@/store/modules/commerce'

defineProps({
  active: {
    type: String,
    required: true,
  },
  eyebrow: {
    type: String,
    default: 'MY QIJU / 个人空间',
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

const commerce = useCommerceStore()

const tabs = [
  { id: 'profile', label: '个人中心', to: '/account', icon: UserRound },
  { id: 'addresses', label: '地址管理', to: '/account/addresses', icon: MapPin },
  { id: 'orders', label: '我的订单', to: '/account/orders', icon: Package },
  {
    id: 'after-sales',
    label: '售后服务',
    to: '/account/after-sales',
    icon: RotateCcw,
  },
  { id: 'reviews', label: '我的评价', to: '/account/reviews', icon: Star },
  { id: 'favorites', label: '收藏与足迹', to: '/account/favorites', icon: Heart },
  {
    id: 'notifications',
    label: '通知中心',
    to: '/account/notifications',
    icon: Bell,
  },
]
</script>

<template>
  <div class="storefront-page account-page">
    <SiteHeader />

    <main class="inner-main">
      <section class="account-intro storefront-shell">
        <div>
          <p class="storefront-eyebrow">{{ eyebrow }}</p>
          <h1>{{ title }}</h1>
          <p v-if="description">{{ description }}</p>
        </div>
        <div class="account-intro-user">
          <span>{{ commerce.user.avatarText }}</span>
          <div>
            <strong>{{ commerce.user.nickname }}</strong>
            <small>@{{ commerce.user.username }}</small>
          </div>
        </div>
      </section>

      <div class="account-layout storefront-shell">
        <aside class="account-sidebar">
          <p>我的栖居</p>
          <nav aria-label="个人空间导航">
            <RouterLink
              v-for="tab in tabs"
              :key="tab.id"
              :to="tab.to"
              :class="{ 'is-active': active === tab.id }"
            >
              <component :is="tab.icon" :size="17" :stroke-width="1.5" />
              <span>{{ tab.label }}</span>
              <small v-if="tab.id === 'notifications' && commerce.unreadCount">
                {{ commerce.unreadCount }}
              </small>
            </RouterLink>
          </nav>
        </aside>

        <section class="account-content">
          <slot />
        </section>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.account-page {
  background:
    linear-gradient(180deg, var(--store-sand) 0%, var(--store-porcelain) 22%, var(--store-porcelain) 82%, var(--store-sand) 100%);
}

.account-intro {
  display: flex;
  gap: 48px;
  align-items: flex-end;
  justify-content: space-between;
  padding-block: 64px 48px;
}

.account-intro h1 {
  margin: 14px 0 0;
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: clamp(42px, 4vw, 68px);
  font-weight: 500;
  line-height: 1.1;
}

.account-intro > div:first-child > p:last-child {
  max-width: 650px;
  margin: 18px 0 0;
  color: var(--store-ink-soft);
  font-size: 13px;
  line-height: 1.8;
}

.account-intro-user {
  display: flex;
  gap: 14px;
  align-items: center;
  padding-bottom: 6px;
}

.account-intro-user > span {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 22px;
}

.account-intro-user strong,
.account-intro-user small {
  display: block;
}

.account-intro-user strong {
  font-size: 14px;
}

.account-intro-user small {
  margin-top: 5px;
  color: var(--store-ink-soft);
  font-size: 11px;
}

.account-layout {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: 64px;
  align-items: start;
  padding-bottom: 120px;
}

.account-sidebar {
  position: sticky;
  top: 112px;
}

.account-sidebar > p {
  margin: 0 0 16px;
  color: var(--store-walnut);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.account-sidebar nav {
  display: grid;
  border-top: 1px solid var(--store-line);
}

.account-sidebar a {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  min-height: 50px;
  padding: 0 4px;
  color: var(--store-ink-soft);
  border-bottom: 1px solid var(--store-line);
  font-size: 12px;
  text-decoration: none;
}

.account-sidebar a:hover,
.account-sidebar a.is-active {
  color: var(--store-ink);
}

.account-sidebar a.is-active {
  padding-left: 12px;
  background: linear-gradient(90deg, rgb(122 86 61 / 9%), transparent);
}

.account-sidebar a small {
  display: grid;
  min-width: 20px;
  height: 20px;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  border-radius: 50%;
  font-size: 9px;
}

.account-content {
  min-width: 0;
}

@media (max-width: 1080px) {
  .account-layout {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .account-sidebar {
    position: static;
    overflow-x: auto;
  }

  .account-sidebar > p {
    display: none;
  }

  .account-sidebar nav {
    display: flex;
    gap: 6px;
    border-top: 0;
  }

  .account-sidebar a {
    display: inline-flex;
    flex: 0 0 auto;
    min-height: 40px;
    padding: 0 13px;
    border: 1px solid var(--store-line);
  }

  .account-sidebar a.is-active {
    padding-left: 13px;
    color: var(--store-porcelain);
    background: var(--store-ink);
  }
}

@media (max-width: 760px) {
  .account-intro {
    align-items: flex-start;
    flex-direction: column;
    gap: 24px;
    padding-block: 50px 30px;
  }

  .account-intro h1 {
    font-size: 42px;
  }

  .account-layout {
    padding-bottom: 80px;
  }

  .account-sidebar {
    width: calc(100vw - 40px);
  }
}
</style>
