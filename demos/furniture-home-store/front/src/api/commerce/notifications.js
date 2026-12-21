import { get, post } from '@/utils/http'

export function listNotifications(params) {
  return get('/user/notifications', params)
}

export function getUnreadNotificationCount() {
  return get('/user/notifications/unread-count')
}

export function markNotificationRead(notificationId) {
  return post('/user/notifications/read', { notificationId })
}

export function markAllNotificationsRead() {
  return post('/user/notifications/read-all')
}
