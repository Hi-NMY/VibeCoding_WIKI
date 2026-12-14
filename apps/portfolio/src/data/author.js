import authorAvatar from '../assets/images/author/hi-nmy-github-avatar.png'

export const AUTHOR_PENDING_LABEL = '待补充'

export const AUTHOR_OPTIONAL_FIELDS = Object.freeze([
  { key: 'displayName', label: '显示名称' },
  { key: 'introduction', label: '简介' },
  { key: 'location', label: '所在地' },
  { key: 'contact', label: '联系方式' },
])

export const portfolioAuthor = Object.freeze({
  account: 'Hi-NMY',
  displayName: '',
  role: '项目作者 / 独立开发',
  focusAreas: Object.freeze(['多商家电商', '品牌与内容型商城', '社区与经营流程']),
  introduction: '',
  location: '',
  contact: '',
  avatar: authorAvatar,
  githubUrl: 'https://github.com/Hi-NMY',
})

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
