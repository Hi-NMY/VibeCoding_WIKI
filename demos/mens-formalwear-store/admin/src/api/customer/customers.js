import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getCustomers(params) {
  return unwrap(await get('/admin/customers', params))
}

export async function getCustomerDetail(id) {
  return unwrap(await get(`/admin/customers/${id}`))
}

export async function updateCustomer(payload) {
  return unwrap(await post('/admin/customers', payload))
}

export async function updateCustomerStatus(payload) {
  return unwrap(await post('/admin/customers/status', payload))
}
