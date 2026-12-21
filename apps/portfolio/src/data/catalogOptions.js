import {
  BUSINESS_CATEGORIES,
  BUSINESS_SUBCATEGORIES,
  PRESENCE_OPTIONS,
  portfolioProjects,
} from './projects.js'

export const catalogPresenceOptions = PRESENCE_OPTIONS
export const catalogBusinessCategoryOptions = BUSINESS_CATEGORIES
export const catalogBusinessSubcategoryOptions = BUSINESS_SUBCATEGORIES

export const catalogRailCopy = Object.freeze({
  brandMark: 'VCW',
  brandName: 'VibeCoding WIKI',
  searchLabel: '搜索项目',
  searchPlaceholder: '输入项目标题',
  presenceLabel: '存在端',
  presenceAllHint: '可多选',
  businessCategoryLabel: '业务大类',
  allBusinessCategoryLabel: '全部大类',
  businessSubcategoryLabel: '业务小类',
  allBusinessSubcategoryLabel: '全部小类',
  clearLabel: '清除筛选',
  noteTitle: '展示说明',
  note: '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
  simulationNotice: '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
  demandEntryLabel: '若没有你中意的项目，请点击 说出需求',
  consultationEntryLabel: '对项目有疑问？想咨询？，请点击联系我',
})

const presenceIds = new Set(PRESENCE_OPTIONS.map((option) => option.id))
const categoryIds = new Set(BUSINESS_CATEGORIES.map((option) => option.id))
const subcategoryIds = new Set(BUSINESS_SUBCATEGORIES.map((option) => option.id))

function referencedOptions(projects, definitions, collectIds) {
  const referenced = new Set(collectIds(projects))
  return definitions.filter((option) => referenced.has(option.id)).map((option) => ({ ...option }))
}

export function getCatalogPresenceOptions() {
  return PRESENCE_OPTIONS.map((option) => ({ ...option }))
}

export function getCatalogBusinessCategoryOptions(projects = portfolioProjects) {
  return referencedOptions(projects, BUSINESS_CATEGORIES, (items) =>
    items.flatMap((project) => project.businessCategoryIds ?? []),
  )
}

export function getCatalogBusinessSubcategoryOptions(projects = portfolioProjects) {
  return referencedOptions(projects, BUSINESS_SUBCATEGORIES, (items) =>
    items.map((project) => project.businessSubcategoryId).filter(Boolean),
  )
}

export function createCatalogFilterState(value = {}) {
  const presence = Array.isArray(value.presence)
    ? [...new Set(value.presence.filter((id) => presenceIds.has(id)))]
    : []
  return {
    search: typeof value.search === 'string' ? value.search : '',
    presence,
    businessCategoryId:
      typeof value.businessCategoryId === 'string' &&
      (value.businessCategoryId === '' || categoryIds.has(value.businessCategoryId))
        ? value.businessCategoryId
        : '',
    businessSubcategoryId:
      typeof value.businessSubcategoryId === 'string' &&
      (value.businessSubcategoryId === '' || subcategoryIds.has(value.businessSubcategoryId))
        ? value.businessSubcategoryId
        : '',
  }
}

export function clearCatalogFilterState() {
  return createCatalogFilterState()
}

export function hasCatalogFilters(value = {}) {
  const filters = createCatalogFilterState(value)
  return Boolean(
    filters.search ||
    filters.presence.length ||
    filters.businessCategoryId ||
    filters.businessSubcategoryId,
  )
}

export function matchesCatalogFilters(project, value = {}) {
  const filters = createCatalogFilterState(value)
  const needle = filters.search.trim().toLocaleLowerCase('zh-CN')
  const matchesSearch = !needle || String(project.title).toLocaleLowerCase('zh-CN').includes(needle)
  const matchesPresence =
    !filters.presence.length || filters.presence.every((id) => project.presence?.[id] === true)
  const matchesCategory =
    !filters.businessCategoryId ||
    project.businessCategoryIds?.includes(filters.businessCategoryId) === true
  const matchesSubcategory =
    !filters.businessSubcategoryId ||
    project.businessSubcategoryId === filters.businessSubcategoryId

  return matchesSearch && matchesPresence && matchesCategory && matchesSubcategory
}

export function filterCatalogProjects(projects = portfolioProjects, filters = {}) {
  const normalized = createCatalogFilterState(filters)
  return projects.filter((project) => matchesCatalogFilters(project, normalized))
}

export function getCatalogResultSummary(total, filteredCount, filters = {}) {
  return hasCatalogFilters(filters) ? `显示 ${filteredCount} 个项目` : `共 ${total} 个项目`
}

export function createInitialCatalogFilterData(projects = portfolioProjects) {
  return projects.map((project) => ({
    slug: project.slug,
    title: project.title,
    presence: { ...project.presence },
    businessCategoryIds: [...project.businessCategoryIds],
    businessSubcategoryId: project.businessSubcategoryId,
  }))
}
