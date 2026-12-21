import portfolioAuthorManifest from './portfolioAuthor.json'

export const portfolioAuthor = Object.freeze({ ...portfolioAuthorManifest })

const CONFIRMED_CONTACT_TYPES = new Set(['wechat', 'xiaohongshu'])

export function getAuthorDisplayName(author = portfolioAuthor) {
  return author.account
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
