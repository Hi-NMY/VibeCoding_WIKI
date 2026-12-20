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
  note: '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
  simulationNotice: '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
  demandEntryLabel: '若没有你中意的项目，请点击 说出需求',
  consultationEntryLabel: '对项目有疑问？想咨询？，请点击联系我',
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
