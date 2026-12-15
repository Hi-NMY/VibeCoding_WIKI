import { get } from '@/utils/http'

export function getAdminWorkbench() {
  return get('/admin/workbench')
}

export function getAdminAnalytics(days) {
  return get('/admin/analytics', { days })
}
