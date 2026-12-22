import { get, post } from '@/utils/http'

function unwrap(response) {
  return response.data
}

export async function getDictionaries(dictType) {
  return unwrap(await get('/admin/dictionaries', dictType ? { dictType } : undefined))
}

export async function saveDictionary(payload) {
  return unwrap(await post('/admin/dictionaries', payload))
}

export async function updateDictionaryStatus(payload) {
  return unwrap(await post('/admin/dictionaries/status', payload))
}

export async function deleteDictionary(id) {
  return unwrap(await post('/admin/dictionaries/delete', { id }))
}
