import { get, post } from '@/utils/http'

export function listAdminDiagnosisIssues(params) {
  return get('/admin/diagnosisIssues', params)
}

export function getAdminDiagnosisIssueDetail(issueId) {
  return get('/admin/diagnosisIssues/detail', { issueId })
}

export function saveAdminDiagnosisIssue(payload) {
  return post('/admin/diagnosisIssues/save', payload)
}

export function deleteAdminDiagnosisIssue(id) {
  return post('/admin/diagnosisIssues/delete', { id })
}

export function uploadDiagnosisImage(file) {
  return post('/admin/diagnosisIssues/image', { file })
}
