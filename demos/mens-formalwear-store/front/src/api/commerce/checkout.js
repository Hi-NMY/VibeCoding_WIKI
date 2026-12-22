import { post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function previewCheckout(payload) {
  return unwrap(await post('/customer/checkout/preview', payload))
}
