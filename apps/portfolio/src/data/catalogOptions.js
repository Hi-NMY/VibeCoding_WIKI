export const catalogSideOptions = Object.freeze([
  { value: '', label: '全部' },
  { value: 'front', label: '用户端' },
  { value: 'admin', label: '管理端' },
  { value: 'both', label: '双端' },
])

export const catalogRailCopy = Object.freeze({
  brandMark: 'VCW',
  brandName: 'VibeCoding WIKI',
  searchLabel: '搜索项目',
  searchPlaceholder: '输入项目标题',
  businessLabel: '业务类型',
  allBusinessLabel: '全部业务',
  frameworkLabel: '技术框架',
  allFrameworkLabel: '全部框架',
  previewSideLabel: '预览端',
  clearLabel: '清除筛选',
  noteTitle: '展示说明',
  note:
    '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
})

function sortedUniqueValues(projects, field) {
  return [...new Set(projects.flatMap((project) => project[field] ?? []))].sort()
}

export function getCatalogBusinessTypes(projects) {
  return sortedUniqueValues(projects, 'businessTypes')
}

export function getCatalogFrameworks(projects) {
  return sortedUniqueValues(projects, 'frameworks')
}

export function getCatalogResultSummary(total, hasFilters, filteredCount) {
  return hasFilters ? `显示 ${filteredCount} 个项目` : `共 ${total} 个项目`
}

export function createInitialCatalogFilterData(projects) {
  return projects.map((project) => ({
    slug: project.slug,
    title: project.title,
    businessTypes: [...project.businessTypes],
    frameworks: [...project.frameworks],
    sideAvailability: {
      front: Boolean(project.front?.available),
      admin: Boolean(project.admin?.available),
    },
  }))
}
