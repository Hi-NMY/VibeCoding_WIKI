import { get } from '@/utils/http'

export async function getCustomerDictionaries(types) {
  const response = await get('/customer/catalog/dictionaries', { types })
  return response.data
}
