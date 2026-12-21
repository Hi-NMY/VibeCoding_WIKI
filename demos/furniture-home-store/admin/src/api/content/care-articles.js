import { get, post } from '@/utils/http'

export function listAdminCareArticles(params) {
  return get('/admin/careArticles', params)
}

export function getAdminCareArticleDetail(articleId) {
  return get('/admin/careArticles/detail', { articleId })
}

export function saveAdminCareArticle(payload) {
  return post('/admin/careArticles/save', payload)
}

export function deleteAdminCareArticle(id) {
  return post('/admin/careArticles/delete', { id })
}

export function uploadCareArticleImage(file) {
  return post('/admin/careArticles/image', { file })
}
