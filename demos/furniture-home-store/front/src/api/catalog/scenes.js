import { get } from '@/utils/http'

export function listConsumerScenes() {
  return get('/user/catalog/scenes')
}
