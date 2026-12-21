<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, LogOut, Menu, Search, ShoppingBag, UserRound, X } from '@lucide/vue'
import { consumerLogout } from '@/api/auth/session'
import { getRefreshToken } from '@/services/auth-session'
import { useCommerceStore } from '@/store/modules/commerce'

defineProps({
  transparent: {
    type: Boolean,
    default: false,
  },
})

const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const navOpen = ref(false)
const menuToggle = ref(null)
const mobileMenu = ref(null)

const navItems = [
  { label: '首页', to: '/', match: (path) => path === '/' },
  { label: '空间', to: '/scenes', match: (path) => path.startsWith('/scenes') },
  { label: '家具', to: '/products', match: (path) => path.startsWith('/products') },
  {
    label: '搭配',
    to: '/space-collections',
    match: (path) => path.startsWith('/space-collections'),
  },
  { label: '养护', to: '/care-guides', match: (path) => path.startsWith('/care-guides') },
  { label: '关于栖居', to: '/about', match: (path) => path.startsWith('/about') },
]

function isActive(item) {
  return item.match(route.path)
}

function openSearch() {
  navOpen.value = false
  router.push('/products')
}

async function logoutUser() {
  navOpen.value = false
  try {
    const refreshToken = getRefreshToken()
    if (refreshToken) await consumerLogout(refreshToken)
  } catch {
    // 本地登录状态仍应清理，避免服务端会话已失效时无法退出。
  } finally {
    commerce.logout()
    await router.push('/')
  }
}

watch(navOpen, async (isOpen) => {
  document.body.style.overflow = isOpen ? 'hidden' : ''
  await nextTick()
  if (isOpen) {
    mobileMenu.value?.querySelector('a, button')?.focus()
  } else {
    menuToggle.value?.focus()
  }
})

function handleKeydown(event) {
  if (event.key === 'Escape' && navOpen.value) {
    navOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  if (commerce.isLoggedIn) {
    commerce.loadCart().catch(() => {})
    commerce.loadUnreadCount().catch(() => {})
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="store-header" :class="{ 'is-open': navOpen, 'is-transparent': transparent }">
    <RouterLink class="store-brand" to="/" aria-label="栖居家居首页">
      <span>栖居</span>
      <small>FURNITURE &amp; LIVING</small>
    </RouterLink>

    <nav class="store-nav" aria-label="主导航">
      <RouterLink
        v-for="item in navItems"
        :key="item.label"
        :to="item.to"
        :class="{ 'is-active': isActive(item) }"
      >
        {{ item.label }}
      </RouterLink>
    </nav>

    <div class="store-header-actions">
      <button type="button" aria-label="搜索家具" @click="openSearch">
        <Search :size="19" :stroke-width="1.6" />
      </button>
      <RouterLink class="header-icon-link" to="/cart" aria-label="购物车">
        <ShoppingBag :size="18" :stroke-width="1.6" />
        <small v-if="commerce.cartCount">{{ commerce.cartCount }}</small>
      </RouterLink>
      <RouterLink class="header-icon-link" to="/account/notifications" aria-label="通知中心">
        <Bell :size="18" :stroke-width="1.6" />
        <small v-if="commerce.unreadCount">{{ commerce.unreadCount }}</small>
      </RouterLink>
      <RouterLink
        class="account-action"
        :to="commerce.isLoggedIn ? '/account' : '/login'"
        @click="navOpen = false"
      >
        <UserRound :size="17" :stroke-width="1.6" />
        <span>{{ commerce.isLoggedIn ? commerce.user.nickname : '登录' }}</span>
      </RouterLink>
      <button
        v-if="commerce.isLoggedIn"
        class="logout-action"
        type="button"
        aria-label="退出登录"
        @click="logoutUser"
      >
        <LogOut :size="17" :stroke-width="1.6" />
        <span>退出</span>
      </button>
      <button
        ref="menuToggle"
        class="menu-toggle"
        type="button"
        :aria-expanded="navOpen"
        :aria-label="navOpen ? '关闭导航' : '打开导航'"
        @click="navOpen = !navOpen"
      >
        <X v-if="navOpen" :size="22" :stroke-width="1.6" />
        <Menu v-else :size="22" :stroke-width="1.6" />
      </button>
    </div>

    <div
      ref="mobileMenu"
      class="store-mobile-menu"
      :class="{ 'is-open': navOpen }"
      :aria-hidden="!navOpen"
    >
      <nav aria-label="移动端主导航">
        <RouterLink
          v-for="(item, index) in navItems"
          :key="item.label"
          :to="item.to"
          @click="navOpen = false"
        >
          <span>{{ item.label }}</span>
          <small>0{{ index + 1 }}</small>
        </RouterLink>
      </nav>
      <p>家具、空间与长久生活。</p>
    </div>
  </header>
</template>

<style scoped>
.store-header {
  position: sticky;
  z-index: 50;
  top: 0;
  display: grid;
  grid-template-columns: minmax(190px, 1fr) auto minmax(190px, 1fr);
  align-items: center;
  height: 84px;
  min-height: 84px;
  padding: 0 max(28px, calc((100vw - 1680px) / 2));
  color: #2d2318;
  background: rgb(244 240 236 / 94%);
  border-bottom: 1px solid rgb(45 35 24 / 10%);
  backdrop-filter: blur(16px);
}

.store-header.is-transparent {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  background: transparent;
  border-bottom-color: transparent;
  backdrop-filter: none;
}

.store-brand {
  display: inline-flex;
  flex-direction: column;
  justify-self: start;
  color: inherit;
  text-decoration: none;
}

.store-brand span {
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 25px;
  font-weight: 600;
  line-height: 1;
}

.store-brand small {
  margin-top: 7px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.18em;
}

.store-nav {
  display: flex;
  gap: 32px;
  justify-self: center;
}

.store-nav a {
  position: relative;
  color: inherit;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}

.store-nav a::after {
  position: absolute;
  right: 0;
  bottom: -8px;
  left: 0;
  height: 1px;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.store-nav a:hover::after,
.store-nav a:focus-visible::after,
.store-nav a.is-active::after {
  transform: scaleX(1);
  transform-origin: left;
}

.store-header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  justify-self: end;
}

.store-header-actions button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  min-height: 38px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.header-icon-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  min-height: 38px;
  color: inherit;
  text-decoration: none;
}

.header-icon-link small {
  position: absolute;
  top: 1px;
  right: 0;
  display: grid;
  min-width: 16px;
  height: 16px;
  padding: 0 3px;
  place-items: center;
  color: var(--store-porcelain);
  background: var(--store-walnut);
  border-radius: 50%;
  font-size: 8px;
}

.account-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 38px;
  min-height: 38px;
  color: inherit;
  text-decoration: none;
  font: inherit;
  font-size: 13px;
}

.logout-action {
  gap: 5px;
  color: #6e6258;
  font: inherit;
  font-size: 12px;
}

.logout-action:hover {
  color: #9c3936;
}

.store-header-actions .menu-toggle {
  display: none;
}

.store-mobile-menu {
  position: fixed;
  z-index: -1;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 112px 24px calc(34px + env(safe-area-inset-bottom));
  background: #f4f0ec;
  clip-path: inset(0 0 100% 0);
  visibility: hidden;
  pointer-events: none;
  transition:
    clip-path 220ms cubic-bezier(0.22, 1, 0.36, 1),
    visibility 0s linear 220ms;
}

.store-mobile-menu.is-open {
  clip-path: inset(0);
  visibility: visible;
  pointer-events: auto;
  transition:
    clip-path 220ms cubic-bezier(0.22, 1, 0.36, 1),
    visibility 0s;
}

.store-mobile-menu nav {
  display: flex;
  flex-direction: column;
}

.store-mobile-menu nav a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 18px 0;
  color: #2d2318;
  border-bottom: 1px solid rgb(45 35 24 / 14%);
  font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif;
  font-size: 32px;
  text-decoration: none;
}

.store-mobile-menu nav small {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 11px;
  letter-spacing: 0.1em;
}

.store-mobile-menu > p {
  margin: 0;
  color: #66594d;
  font-size: 13px;
}

@media (max-width: 1080px) {
  .store-header {
    grid-template-columns: 1fr auto;
    height: 76px;
    min-height: 76px;
    padding: 0 24px;
  }

  .store-nav,
  .store-header-actions .account-action {
    display: none;
  }

  .store-header-actions .logout-action span {
    display: none;
  }

  .store-header-actions .menu-toggle {
    display: inline-flex;
  }
}

@media (max-width: 760px) {
  .store-header {
    padding: 0 20px;
  }

  .store-brand span {
    font-size: 23px;
  }

  .store-header-actions {
    gap: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .store-mobile-menu {
    clip-path: none;
    opacity: 0;
    transition:
      opacity 160ms ease,
      visibility 0s linear 160ms;
  }

  .store-mobile-menu.is-open {
    clip-path: none;
    opacity: 1;
    transition:
      opacity 160ms ease,
      visibility 0s;
  }
}
</style>
