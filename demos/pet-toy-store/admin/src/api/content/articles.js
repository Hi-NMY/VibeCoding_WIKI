import { get, post } from '@/utils/http'

export function getAdminArticles(params) {
  return get('/admin/articles', params)
}

export function getAdminArticle(articleId) {
  return get(`/admin/articles/${articleId}`)
}

export function createArticle(payload) {
  return post('/admin/articles', payload)
}

export function updateArticle(articleId, payload) {
  return post(`/admin/articles/${articleId}`, payload)
}

export function updateArticleStatus(articleId, status) {
  return post(`/admin/articles/${articleId}/status`, { status })
}
