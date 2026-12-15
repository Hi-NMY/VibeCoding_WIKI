import { get } from '@/utils/http'

export function getMemberAccount() {
  return get('/member/account')
}

export function getPointRecords() {
  return get('/member/points')
}
