import { get } from '@/utils/http'

export function listConsumerSpaceCollections(params) {
  return get('/user/spaceCollections', params)
}

export function getConsumerSpaceCollectionDetail(collectionId) {
  return get('/user/spaceCollections/detail', { collectionId })
}
