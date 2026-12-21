import { get } from '@/utils/http'

export function getAdminDashboard() {
  return get('/admin/dashboard')
}
