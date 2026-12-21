import { get, post } from '@/utils/http'

export function listAfterSaleReasons() {
  return get('/user/aftersales/reasons')
}

export function createConsumerAfterSale(payload) {
  return post('/user/aftersales/create', payload)
}

export function listConsumerAfterSales(params) {
  return get('/user/aftersales', params)
}

export function getConsumerAfterSaleDetail(afterSaleId) {
  return get('/user/aftersales/detail', { afterSaleId })
}

export function markConsumerAfterSaleReturned(payload) {
  return post('/user/aftersales/return', payload)
}

export function listDiagnosisIssues(categoryId) {
  return get('/user/diagnoses/issues', { categoryId })
}
