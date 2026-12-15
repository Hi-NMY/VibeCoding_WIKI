import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/api/notification/notifications'

const typeMap = {
  1: { type: 'ORDER', typeLabel: '订单' },
  2: { type: 'AFTERSALE', typeLabel: '售后' },
  3: { type: 'STOCK', typeLabel: '到货提醒' },
  4: { type: 'SYSTEM', typeLabel: '系统' },
}

const relatedTypeMap = {
  1: 'order',
  2: 'aftersale',
  3: 'product',
}

function normalizeNotification(notification) {
  const type = typeMap[notification.notificationType] || typeMap[4]
  return {
    id: notification.id,
    type: type.type,
    typeLabel: type.typeLabel,
    title: notification.title,
    content: notification.content,
    time: notification.createdAt,
    read: Boolean(notification.read),
    readAt: notification.readAt,
    relatedType: relatedTypeMap[notification.relatedType] || '',
    relatedId: notification.relatedId || '',
  }
}

export const useMessageStore = defineStore('messages', () => {
  const messages = ref([])
  const unreadCount = ref(0)
  const loading = ref(false)
  const loaded = ref(false)
  let loadPromise = null

  async function loadMessages({ force = false, pageSize = 50 } = {}) {
    if (loaded.value && !force) return messages.value
    if (loadPromise) return loadPromise
    loading.value = true
    loadPromise = getNotifications({ page: 1, pageSize })
      .then((data) => {
        messages.value = (data.records || []).map(normalizeNotification)
        unreadCount.value = Number(data.unreadCount || 0)
        loaded.value = true
        return messages.value
      })
      .finally(() => {
        loading.value = false
        loadPromise = null
      })
    return loadPromise
  }

  async function markRead(messageId) {
    const target = messages.value.find((message) => message.id === messageId)
    if (!target || target.read) return target
    const updated = await markNotificationRead(messageId)
    target.read = true
    target.readAt = updated.readAt
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    return target
  }

  async function markAllRead() {
    if (!unreadCount.value) return
    await markAllNotificationsRead()
    messages.value = messages.value.map((message) => ({ ...message, read: true }))
    unreadCount.value = 0
  }

  function clear() {
    messages.value = []
    unreadCount.value = 0
    loading.value = false
    loaded.value = false
  }

  return {
    messages,
    unreadCount,
    loading,
    loaded,
    loadMessages,
    markRead,
    markAllRead,
    clear,
  }
})
