import { get } from '@/utils/http'

export function getStoreInfo() {
  return get('/store')
}
