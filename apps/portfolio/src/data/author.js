import portfolioAuthorManifest from './portfolioAuthor.json'

export const AUTHOR_PENDING_LABEL = '待补充'

export const AUTHOR_OPTIONAL_FIELDS = Object.freeze([
  { key: 'displayName', label: '显示名称' },
  { key: 'introduction', label: '简介' },
  { key: 'location', label: '所在地' },
])

export const portfolioAuthor = Object.freeze({ ...portfolioAuthorManifest })

const CONFIRMED_CONTACT_TYPES = new Set(['wechat', 'xiaohongshu'])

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

export function getAuthorContactRows(author = portfolioAuthor) {
  if (!Array.isArray(author.contacts)) {
    return []
  }
  return author.contacts
    .filter(
      (contact) =>
        CONFIRMED_CONTACT_TYPES.has(contact?.type) &&
        typeof contact.label === 'string' &&
        contact.label.trim() &&
        typeof contact.value === 'string' &&
        contact.value.trim(),
    )
    .map((contact) => ({
      type: contact.type,
      label: contact.label.trim(),
      value: contact.value.trim(),
    }))
}

export function getAuthorAvatarAlt(author = portfolioAuthor) {
  return `${getAuthorDisplayName(author)} 的头像`
}
