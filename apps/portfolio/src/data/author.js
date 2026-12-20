import portfolioAuthorManifest from './portfolioAuthor.json'

export const AUTHOR_PENDING_LABEL = '待补充'

export const AUTHOR_OPTIONAL_FIELDS = Object.freeze([
  { key: 'displayName', label: '显示名称' },
  { key: 'introduction', label: '简介' },
  { key: 'location', label: '所在地' },
  { key: 'contact', label: '联系方式' },
])

export const portfolioAuthor = Object.freeze({ ...portfolioAuthorManifest })

export function getAuthorDisplayName(author = portfolioAuthor) {
  return author.displayName?.trim() || author.account
}

export function getAuthorFieldValue(author, field) {
  return author[field]?.trim() || AUTHOR_PENDING_LABEL
}

export function getAuthorFieldRows(author = portfolioAuthor) {
  return AUTHOR_OPTIONAL_FIELDS.map(({ key, label }) => ({
    key,
    label,
    value: getAuthorFieldValue(author, key),
    pending: !author[key]?.trim(),
  }))
}
