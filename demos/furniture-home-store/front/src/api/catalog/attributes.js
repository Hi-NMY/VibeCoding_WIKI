import { get } from '@/utils/http'

export function listConsumerCategories() {
  return get('/user/catalog/categories')
}

export function listConsumerStyles() {
  return get('/user/catalog/styles')
}

export function listConsumerMaterials() {
  return get('/user/catalog/materials')
}
