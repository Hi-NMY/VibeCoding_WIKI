<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Bell, Menu, Search, ShoppingBag, UserRound, X } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { useMessageStore } from '@/store/modules/messages'
import { useAuthStore } from '@/store/modules/auth'
import { useAccountStore } from '@/store/modules/account'
import { getCart } from '@/api/trade/cart'

const route = useRoute()
const menuOpen = ref(false)
const messageStore = useMessageStore()
const { unreadCount } = storeToRefs(messageStore)
const authStore = useAuthStore()
const accountStore = useAccountStore()
const cartCount = ref(0)

const navItems = [
  { label: '首页', to: '/' },
  { label: '发现好物', to: '/products' },
  { label: '小知识', to: '/knowledge' },
  { label: '认识我', to: '/about' },
]

const mobileActions = [
  { label: '消息中心', to: '/messages' },
  { label: '我的账户', to: '/account' },
  { label: '购物车', to: '/cart' },
]

watch(
  () => route.fullPath,
  async () => {
    menuOpen.value = false
    await loadCartCount()
  },
)

watch(
  () => authStore.isAuthenticated,
  (authenticated) => {
    if (authenticated) {
      messageStore.loadMessages().catch(() => {})
    } else {
      messageStore.clear()
    }
  },
  { immediate: true },
)

onMounted(() => {
  loadCartCount()
  window.addEventListener("pet-toy-store:cart-updated", loadCartCount)
})

onBeforeUnmount(() => {
  window.removeEventListener("pet-toy-store:cart-updated", loadCartCount)
})

async function loadCartCount() {
  if (!authStore.isAuthenticated) {
    cartCount.value = 0
    return
  }
  try {
    const cart = await getCart()
    cartCount.value = (cart || []).reduce(
      (total, item) => total + Number(item.quantity || 0),
      0,
    )
  } catch {
    cartCount.value = 0
  }
}
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink class="brand" to="/" aria-label="毛球研究所首页">
        <span class="brand-mark" aria-hidden="true">毛</span>
        <span>毛球研究所</span>
      </RouterLink>

      <nav class="desktop-nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          exact-active-class="is-active"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="header-tools">
        <RouterLink class="icon-link" to="/products" aria-label="搜索商品">
          <Search :size="19" aria-hidden="true" />
        </RouterLink>
        <RouterLink
          class="icon-link message-link"
          to="/messages"
          :aria-label="`消息中心，${unreadCount} 条未读消息`"
        >
          <Bell :size="19" aria-hidden="true" />
          <span v-if="unreadCount">{{ unreadCount }}</span>
        </RouterLink>
        <RouterLink class="login-chip" :to="authStore.isAuthenticated ? '/account' : '/login'">
          <UserRound :size="17" aria-hidden="true" />
          {{
            authStore.isAuthenticated
              ? accountStore.profile?.nickname || authStore.profile?.nickname || '我的'
              : '登录'
          }}
        </RouterLink>
        <RouterLink class="bag-chip" to="/cart">
          <ShoppingBag :size="17" aria-hidden="true" />
          我的玩具袋 <b v-if="cartCount">{{ cartCount }}</b>
        </RouterLink>
      </div>

      <button
        class="menu-button"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="mobile-navigation"
        aria-label="打开导航"
        @click="menuOpen = !menuOpen"
      >
        <X v-if="menuOpen" :size="22" aria-hidden="true" />
        <Menu v-else :size="22" aria-hidden="true" />
      </button>
    </div>

    <Transition name="menu">
      <nav v-if="menuOpen" id="mobile-navigation" class="mobile-nav" aria-label="移动导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="mobile-nav-link"
          exact-active-class="is-active"
        >
          {{ item.label }}
        </RouterLink>
        <RouterLink
          v-for="item in mobileActions"
          :key="item.to"
          :to="item.to"
          class="mobile-nav-link mobile-action"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
    </Transition>
  </header>
</template>

<style scoped>
.site-header {
  background: rgba(244, 240, 230, 0.95);
  border-bottom: 1px solid rgba(37, 54, 69, 0.14);
  position: sticky;
  top: 0;
  z-index: 50;
  backdrop-filter: blur(14px);
}

.header-inner {
  align-items: center;
  display: flex;
  gap: clamp(34px, 4vw, 84px);
  height: 86px;
  margin: 0 auto;
  max-width: var(--content-max);
  padding: 0 var(--page-gutter);
}

.brand {
  align-items: center;
  display: inline-flex;
  flex-shrink: 0;
  font-size: clamp(21px, 1.55vw, 30px);
  font-weight: 900;
  gap: 12px;
  letter-spacing: -1.2px;
  text-decoration: none;
}

.brand-mark {
  align-items: center;
  background: var(--ink);
  border-radius: 10px;
  color: var(--sun);
  display: inline-flex;
  font-size: 0.72em;
  height: 1.55em;
  justify-content: center;
  transform: rotate(-6deg);
  width: 1.55em;
}

.desktop-nav {
  align-items: center;
  display: flex;
  gap: clamp(26px, 2.4vw, 48px);
}

.nav-link {
  font-size: clamp(13px, 0.82vw, 16px);
  font-weight: 800;
  padding: 32px 0 27px;
  position: relative;
  text-decoration: none;
  white-space: nowrap;
}

.nav-link::after {
  background: var(--coral);
  border-radius: 999px;
  bottom: 18px;
  content: '';
  height: 3px;
  left: 50%;
  position: absolute;
  transform: translateX(-50%) scaleX(0);
  transition: transform 180ms ease;
  width: 100%;
}

.nav-link.is-active::after {
  transform: translateX(-50%) scaleX(1);
}

.header-tools {
  align-items: center;
  display: flex;
  gap: 10px;
  margin-left: auto;
}

.icon-link,
.login-chip {
  align-items: center;
  color: var(--ink);
  display: inline-flex;
  font-size: 13px;
  font-weight: 800;
  gap: 7px;
  text-decoration: none;
}

.icon-link {
  border: 1px solid rgba(37, 54, 69, 0.18);
  border-radius: 50%;
  height: 40px;
  justify-content: center;
  position: relative;
  width: 40px;
}

.message-link > span {
  align-items: center;
  background: var(--coral);
  border: 2px solid var(--canvas);
  border-radius: 999px;
  color: var(--ink);
  display: flex;
  font-size: 9px;
  height: 17px;
  justify-content: center;
  min-width: 17px;
  position: absolute;
  right: -3px;
  top: -3px;
}

.login-chip {
  padding: 11px 4px;
}

.bag-chip {
  align-items: center;
  background: var(--ink);
  border-radius: 999px;
  color: #fff;
  display: inline-flex;
  font-size: 13px;
  font-weight: 800;
  gap: 10px;
  padding: 12px 17px;
  text-decoration: none;
  white-space: nowrap;
}

.bag-chip b {
  align-items: center;
  background: var(--coral);
  border-radius: 50%;
  color: var(--ink);
  display: inline-flex;
  height: 21px;
  justify-content: center;
  width: 21px;
}

.menu-button {
  align-items: center;
  background: transparent;
  border: 1px solid rgba(37, 54, 69, 0.22);
  border-radius: 999px;
  cursor: pointer;
  display: none;
  height: 44px;
  justify-content: center;
  margin-left: auto;
  width: 44px;
}

.mobile-nav {
  background: var(--canvas);
  border-bottom: 1px solid var(--line);
  display: none;
  padding: 8px 24px 22px;
}

.mobile-nav-link {
  border-bottom: 1px solid var(--line);
  display: block;
  font-size: 16px;
  font-weight: 800;
  padding: 16px 4px;
  text-decoration: none;
}

.mobile-nav-link.is-active {
  color: var(--coral-ink);
}

.mobile-action {
  color: var(--muted-ink);
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 860px) {
  .header-inner {
    height: 74px;
    padding-inline: 20px;
  }

  .desktop-nav,
  .header-tools {
    display: none;
  }

  .menu-button,
  .mobile-nav {
    display: flex;
  }

  .mobile-nav {
    flex-direction: column;
  }
}
</style>
