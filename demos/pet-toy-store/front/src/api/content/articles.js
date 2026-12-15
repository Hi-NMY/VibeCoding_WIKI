import { get } from '@/utils/http'

export function getArticles() {
  return get('/articles')
}

export function getArticle(articleId) {
  return get(`/articles/${articleId}`)
}
