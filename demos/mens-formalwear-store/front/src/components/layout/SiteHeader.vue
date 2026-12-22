<template>
  <header class="site-header">
    <div class="site-header-bar">
      <router-link class="wordmark" to="/" aria-label="正式男士正装首页">
        <span>正式</span>
        <small>男士正装</small>
      </router-link>

      <nav class="desktop-nav" aria-label="主导航">
        <router-link
          v-for="item in navigation"
          :key="item.label"
          :to="item.to"
          :class="{ 'is-active': isNavigationActive(item) }"
        >
          {{ item.label }}
        </router-link>
      </nav>

      <div class="nav-tools">
        <button class="icon-button" type="button" aria-label="搜索商品" @click="goToProducts">
          <Search :size="18" :stroke-width="1.6" />
        </button>
        <div class="desktop-account-actions">
          <router-link v-if="!authStore.isAuthenticated" class="account-entry" to="/login">
            <LogIn :size="17" :stroke-width="1.6" />
            <span>登录</span>
          </router-link>
          <router-link v-else class="account-entry is-user" to="/account/profile">
            <UserRound :size="17" :stroke-width="1.6" />
            <span>{{ authStore.customer?.nickname || '个人中心' }}</span>
          </router-link>
        </div>
        <button class="bag-button" type="button" aria-label="前往购物袋" @click="goToCart">
          <span>购物袋</span>
          <ShoppingBag :size="17" :stroke-width="1.6" />
          <i>{{ cartStore.itemCount }}</i>
        </button>
        <button
          ref="menuButton"
          class="mobile-menu-button"
          type="button"
          aria-label="打开导航菜单"
          :aria-expanded="mobileNav"
          aria-controls="mobile-navigation"
          @click="toggleMobileNav"
        >
          <Menu :size="21" :stroke-width="1.6" />
        </button>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="mobileNav"
          id="mobile-navigation"
          class="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="移动端主导航"
        >
          <div class="mobile-menu-head">
            <span>正式 · 男士正装</span>
            <button
              ref="closeButton"
              type="button"
              aria-label="关闭导航菜单"
              @click="closeMobileNav(true)"
            >
              <X :size="24" :stroke-width="1.5" />
            </button>
          </div>
          <nav aria-label="移动端主导航">
            <router-link
              v-for="(item, index) in navigation"
              :key="item.label"
              :to="item.to"
              @click="closeMobileNav(false)"
            >
              <small>0{{ index + 1 }}</small>
              <span>{{ item.label }}</span>
            </router-link>
          </nav>
          <div class="mobile-account-links">
            <router-link
              v-if="!authStore.isAuthenticated"
              to="/login"
              @click="closeMobileNav(false)"
            >
              <LogIn :size="19" :stroke-width="1.6" />
              <span>登录</span>
            </router-link>
            <router-link v-else to="/account/profile" @click="closeMobileNav(false)">
              <UserRound :size="19" :stroke-width="1.6" />
              <span>{{ authStore.customer?.nickname || '个人中心' }}</span>
            </router-link>
          </div>
          <button class="mobile-bag" type="button" @click="goToCart">
            <ShoppingBag :size="18" :stroke-width="1.6" />
            购物袋（{{ cartStore.itemCount }}）
          </button>
        </div>
      </Transition>
    </Teleport>
  </header>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LogIn, Menu, Search, ShoppingBag, UserRound, X } from '@lucide/vue'
import { useCartStore } from '@/store/modules/cart'
import { useAuthStore } from '@/store/modules/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const cartStore = useCartStore()
const menuButton = ref(null)
const closeButton = ref(null)
const mobileNav = ref(false)

const navigation = [
  { label: '首页', to: '/' },
  { label: '本季系列', to: '/products' },
  { label: '场景指南', to: '/scenes/meeting' },
  { label: '品牌理念', to: '/philosophy' },
  { label: '会员礼遇', to: '/coupons' },
]

function goToProducts() {
  router.push('/products')
}

function goToCart() {
  closeMobileNav(false)
  router.push('/cart')
}

function isNavigationActive(item) {
  if (item.to === '/') {
    return route.path === '/'
  }
  if (item.to === '/products') {
    return route.path.startsWith('/products')
  }
  if (item.to === '/scenes/meeting') {
    return route.path.startsWith('/scenes')
  }
  if (item.to === '/coupons') {
    return route.path === '/coupons'
  }
  if (item.to === '/philosophy') {
    return route.path === '/philosophy'
  }
  return false
}

function toggleMobileNav() {
  mobileNav.value = !mobileNav.value
}

function closeMobileNav(returnFocus) {
  mobileNav.value = false
  if (returnFocus) {
    nextTick(() => menuButton.value?.focus())
  }
}

function handleEscape(event) {
  if (event.key === 'Escape' && mobileNav.value) {
    closeMobileNav(true)
  }
}

watch(mobileNav, async (isOpen) => {
  document.body.style.overflow = isOpen ? 'hidden' : ''
  if (isOpen) {
    await nextTick()
    closeButton.value?.focus()
  }
})

watch(
  () => authStore.isAuthenticated,
  (isAuthenticated) => {
    if (isAuthenticated) {
      cartStore.loadCart().catch(() => {})
    } else {
      cartStore.reset()
    }
  },
  { immediate: true },
)

window.addEventListener('keydown', handleEscape)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleEscape)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.site-header {
  --ink: #02173e;
  --paper: #f8f6f1;
  --orange: #f99418;
  position: absolute;
  z-index: 20;
  top: clamp(22px, 2.2vw, 38px);
  left: 50%;
  width: min(1680px, calc(100% - clamp(40px, 6vw, 128px)));
  transform: translateX(-50%);
}

.site-header-bar {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  min-height: 72px;
  padding: 9px 12px 9px 26px;
  color: var(--ink);
  background: rgba(255, 255, 255, 0.94);
  border-radius: 999px;
  box-shadow: 0 16px 42px rgba(1, 15, 40, 0.14);
  backdrop-filter: blur(18px);
}

.wordmark {
  display: flex;
  align-items: baseline;
  gap: 10px;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}

.wordmark span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.wordmark small {
  color: var(--text-secondary);
  font-size: var(--type-caption);
  letter-spacing: 0.18em;
}

.desktop-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(22px, 2vw, 38px);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.desktop-nav a {
  color: inherit;
  text-decoration: none;
  transition: color 180ms ease;
}

.desktop-nav a:hover,
.desktop-nav a.is-active {
  color: var(--text-accent-readable);
}

.nav-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.desktop-account-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.account-entry {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 10px;
  color: inherit;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 180ms ease;
}

.account-entry:hover {
  background: rgba(2, 23, 62, 0.06);
}

.account-entry.is-user {
  background: rgba(2, 23, 62, 0.055);
}

.icon-button,
.mobile-menu-button {
  display: grid;
  width: 44px;
  height: 44px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  place-items: center;
}

.mobile-menu-button:active {
  transform: scale(0.94);
}

.icon-button:active {
  transform: scale(0.94);
}

.bag-button {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 0 14px 0 19px;
  color: #fff;
  background: var(--ink);
  border: 0;
  border-radius: 999px;
  font-size: var(--type-compact);
  font-weight: 600;
  cursor: pointer;
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bag-button:active {
  transform: scale(0.97);
}

.bag-button i {
  display: grid;
  width: 20px;
  height: 20px;
  color: var(--ink);
  background: var(--orange);
  border-radius: 50%;
  font-size: var(--type-caption);
  font-style: normal;
  place-items: center;
}

.mobile-menu-button {
  display: none;
}

.mobile-menu {
  --ink: #02173e;
  --paper: #f8f6f1;
  --orange: #f99418;
  position: fixed;
  z-index: 40;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 28px 24px 36px;
  color: var(--paper);
  background: var(--ink);
}

.mobile-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 26px;
  border-bottom: 1px solid rgba(248, 246, 241, 0.2);
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 20px;
}

.mobile-menu-head button {
  display: grid;
  width: 42px;
  height: 42px;
  padding: 0;
  color: var(--paper);
  background: transparent;
  border: 1px solid rgba(248, 246, 241, 0.2);
  border-radius: 50%;
  place-items: center;
}

.mobile-menu nav {
  display: flex;
  flex-direction: column;
  margin-top: 42px;
}

.mobile-menu nav a {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 18px;
  align-items: center;
  padding: 19px 0;
  color: inherit;
  text-decoration: none;
  border-bottom: 1px solid rgba(248, 246, 241, 0.16);
}

.mobile-menu nav small {
  color: var(--orange);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: var(--type-caption);
}

.mobile-menu nav span {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: clamp(28px, 8vw, 42px);
}

.mobile-account-links {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  margin-top: 28px;
}

.mobile-account-links a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 50px;
  color: var(--paper);
  border: 1px solid rgba(248, 246, 241, 0.24);
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.mobile-bag {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 52px;
  margin-top: auto;
  color: var(--ink);
  background: var(--paper);
  border: 0;
  border-radius: 999px;
  font-size: var(--type-compact);
  font-weight: 700;
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity 220ms ease,
    transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-16px);
}

.menu-leave-active {
  transition-duration: 160ms;
}

@media (max-width: 900px) {
  .site-header {
    top: 16px;
    width: calc(100% - 28px);
  }

  .site-header-bar {
    min-height: 62px;
    padding: 8px 8px 8px 18px;
  }

  .wordmark span {
    font-size: 21px;
  }

  .wordmark small,
  .desktop-nav,
  .icon-button,
  .desktop-account-actions,
  .bag-button {
    display: none;
  }

  .mobile-menu-button {
    display: grid;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-enter-active,
  .menu-leave-active {
    transition: opacity 160ms ease;
  }

  .menu-enter-from,
  .menu-leave-to {
    opacity: 0;
    transform: none;
  }

  .mobile-menu-button,
  .mobile-menu-button:active,
  .icon-button,
  .icon-button:active,
  .bag-button,
  .bag-button:active {
    transform: none;
    transition: none;
  }
}
</style>
