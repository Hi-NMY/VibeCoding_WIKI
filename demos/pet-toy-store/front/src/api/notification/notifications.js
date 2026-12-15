import { get, post } from '@/utils/http'

export function getNotifications(params) {
  return get('/notifications', params)
}

export function getNotification(notificationId) {
  return get(`/notifications/${notificationId}`)
}

export function markNotificationRead(notificationId) {
  return post(`/notifications/${notificationId}/read`)
}

export function markAllNotificationsRead() {
  return post('/notifications/read-all')
}
