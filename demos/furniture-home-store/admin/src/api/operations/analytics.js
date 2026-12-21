import { get } from '@/utils/http'

export function getAdminAnalytics(days) {
  return get('/admin/analytics', { days })
}
