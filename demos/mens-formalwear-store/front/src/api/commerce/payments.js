import { post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function submitPayment(payload) {
  return unwrap(await post('/customer/payments', payload))
}
