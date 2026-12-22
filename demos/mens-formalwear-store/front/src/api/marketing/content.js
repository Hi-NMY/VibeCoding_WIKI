import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getScene(slug) {
  return unwrap(await get(`/customer/catalog/content/scenes/${slug}`))
}

export async function getHomeContent() {
  return unwrap(await get('/customer/catalog/content/home'))
}

export async function getOutfit(id) {
  return unwrap(await get(`/customer/catalog/content/outfits/${id}`))
}

export async function getSceneOutfits(slug) {
  return unwrap(await get(`/customer/catalog/content/scenes/${slug}/outfits`))
}

export async function getAnnouncements() {
  return unwrap(await get('/customer/catalog/content/announcements'))
}

export async function getAnnouncementHistory() {
  return unwrap(await get('/customer/catalog/content/announcements/history'))
}

export async function getAnnouncement(id) {
  return unwrap(await get(`/customer/catalog/content/announcements/${id}`))
}

export async function markAnnouncementRead(id) {
  return unwrap(
    await post(`/customer/catalog/content/announcements/${id}/read`),
  )
}

export async function getUnreadAnnouncementCount() {
  return unwrap(await get('/customer/catalog/content/unreadCount'))
}

export async function getReadAnnouncementIds() {
  return unwrap(await get('/customer/catalog/content/readAnnouncementIds'))
}
