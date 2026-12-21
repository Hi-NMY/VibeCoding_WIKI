import { get } from '@/utils/http'

export function listConsumerCareArticles(params) {
  return get('/user/careArticles', params)
}

export function getConsumerCareArticleDetail(articleId) {
  return get('/user/careArticles/detail', { articleId })
}
