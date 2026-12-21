import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  addCartItem,
  listCartItems,
  removeCartItem as removeServerCartItem,
  updateCartItemQuantity,
} from '@/api/commerce/cart'
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead as markAllServerNotificationsRead,
  markNotificationRead as markServerNotificationRead,
} from '@/api/commerce/notifications'
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  saveAuthSession,
  saveStoredUser,
} from '@/services/auth-session'

function guestUser() {
  return {
    username: '',
    nickname: '',
    mobile: '',
    bio: '',
    avatarUrl: '',
    avatarText: '',
    status: 0,
  }
}

function normalizeUser(user) {
  if (!user) return guestUser()
  const nickname = user.nickname || user.username || ''
  return {
    ...guestUser(),
    ...user,
    nickname,
    avatarText: nickname.charAt(0) || '栖',
  }
}

export const useCommerceStore = defineStore('commerce', () => {
  const isLoggedIn = ref(Boolean(getAccessToken()))
  const user = ref(normalizeUser(getStoredUser()))
  const serverCart = ref([])
  const cartLoading = ref(false)
  const cartLoaded = ref(false)
  const cartError = ref('')
  let cartRequest = null
  const addresses = ref([])
  const favoriteIds = ref([])
  const browseIds = ref([])
  const notifications = ref([])
  const notificationsTotal = ref(0)
  const notificationsLoading = ref(false)
  const notificationsLoaded = ref(false)
  const notificationsError = ref('')
  const unreadCount = ref(0)

  const cartCount = computed(() =>
    serverCart.value.reduce((total, item) => total + Number(item.quantity || 0), 0),
  )

  function resetAuthenticatedState() {
    serverCart.value = []
    cartLoaded.value = false
    cartError.value = ''
    addresses.value = []
    favoriteIds.value = []
    browseIds.value = []
    notifications.value = []
    notificationsTotal.value = 0
    notificationsLoaded.value = false
    notificationsError.value = ''
    unreadCount.value = 0
  }

  function logout() {
    isLoggedIn.value = false
    user.value = guestUser()
    resetAuthenticatedState()
    clearAuthSession()
  }

  function setSession(session) {
    saveAuthSession(session.tokens, session.user)
    isLoggedIn.value = true
    user.value = normalizeUser(session.user)
    loadUnreadCount().catch(() => {})
  }

  function updateUser(patch) {
    user.value = normalizeUser({ ...user.value, ...patch })
    saveStoredUser(user.value)
  }

  function replaceAddresses(items) {
    addresses.value = Array.isArray(items) ? [...items] : []
  }

  function mergeServerCartItem(item) {
    const index = serverCart.value.findIndex(
      (entry) => String(entry.cartItemId) === String(item.cartItemId),
    )
    if (index >= 0) {
      serverCart.value[index] = item
    } else {
      serverCart.value.unshift(item)
    }
  }

  async function loadCart({ force = false } = {}) {
    if (!isLoggedIn.value) {
      serverCart.value = []
      cartLoaded.value = true
      return []
    }
    if (cartRequest) return cartRequest
    if (cartLoaded.value && !force) return serverCart.value
    cartLoading.value = true
    cartError.value = ''
    cartRequest = listCartItems()
      .then((result) => {
        serverCart.value = Array.isArray(result) ? result : []
        cartLoaded.value = true
        return serverCart.value
      })
      .catch((error) => {
        cartError.value = error?.message || '购物车加载失败'
        throw error
      })
      .finally(() => {
        cartLoading.value = false
        cartRequest = null
      })
    return cartRequest
  }

  async function addToCart({ skuId, quantity }) {
    const item = await addCartItem({
      skuId,
      quantity: Math.max(1, Number(quantity || 1)),
    })
    mergeServerCartItem(item)
    cartLoaded.value = true
    return item
  }

  async function updateCartQuantity(cartItemId, quantity) {
    const item = await updateCartItemQuantity({
      cartItemId,
      quantity: Math.max(1, Number(quantity || 1)),
    })
    mergeServerCartItem(item)
    return item
  }

  async function removeCartItem(cartItemId) {
    await removeServerCartItem(cartItemId)
    serverCart.value = serverCart.value.filter(
      (item) => String(item.cartItemId) !== String(cartItemId),
    )
  }

  function setFavoriteState(productId, favorited) {
    favoriteIds.value = favorited
      ? [productId, ...favoriteIds.value.filter((id) => id !== productId)]
      : favoriteIds.value.filter((id) => id !== productId)
  }

  function replaceFavoriteIds(ids) {
    favoriteIds.value = [...new Set(ids)]
  }

  function replaceBrowseIds(ids) {
    browseIds.value = [...new Set(ids)].slice(0, 20)
  }

  async function loadNotifications({ pageNum = 1, status = null, category = null } = {}) {
    if (!isLoggedIn.value) {
      notifications.value = []
      notificationsTotal.value = 0
      notificationsLoaded.value = true
      return
    }
    notificationsLoading.value = true
    notificationsError.value = ''
    try {
      const params = { pageNum }
      if (status) params.status = status
      if (category) params.category = category
      const result = await listNotifications(params)
      notifications.value = result.content || []
      notificationsTotal.value = Number(result.totalSize || 0)
      notificationsLoaded.value = true
    } catch (error) {
      notifications.value = []
      notificationsTotal.value = 0
      notificationsError.value = error?.message || '通知加载失败'
      throw error
    } finally {
      notificationsLoading.value = false
    }
  }

  async function loadUnreadCount() {
    if (!isLoggedIn.value) {
      unreadCount.value = 0
      return 0
    }
    const count = await getUnreadNotificationCount()
    unreadCount.value = Number(count || 0)
    return unreadCount.value
  }

  async function markNotificationRead(notificationId) {
    const notification = await markServerNotificationRead(notificationId)
    const index = notifications.value.findIndex(
      (item) => String(item.notificationId) === String(notificationId),
    )
    if (index >= 0) notifications.value[index] = notification
    await loadUnreadCount()
    return notification
  }

  async function markAllNotificationsRead() {
    await markAllServerNotificationsRead()
    notifications.value = notifications.value.map((notification) => ({
      ...notification,
      read: true,
      readAt: notification.readAt || new Date().toISOString(),
    }))
    unreadCount.value = 0
  }

  return {
    isLoggedIn,
    user,
    serverCart,
    cartLoading,
    cartLoaded,
    cartError,
    addresses,
    favoriteIds,
    browseIds,
    notifications,
    notificationsTotal,
    notificationsLoading,
    notificationsLoaded,
    notificationsError,
    cartCount,
    unreadCount,
    logout,
    setSession,
    updateUser,
    replaceAddresses,
    addToCart,
    updateCartQuantity,
    removeCartItem,
    loadCart,
    setFavoriteState,
    replaceFavoriteIds,
    replaceBrowseIds,
    loadNotifications,
    loadUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  }
})
