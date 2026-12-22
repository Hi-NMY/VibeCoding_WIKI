import { describe, expect, it } from 'vitest'

import {
  clearCatalogFilterState,
  createCatalogFilterState,
  filterCatalogProjects,
  getCatalogBusinessCategoryOptions,
  getCatalogBusinessSubcategoryOptions,
  getCatalogPresenceOptions,
  hasCatalogFilters,
} from '../apps/portfolio/src/data/catalogOptions.js'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'

const presenceIds = ['front', 'admin', 'miniProgram']
const searches = ['', '宠物', '不存在的项目']

function subsets(values) {
  return values.reduce((sets, value) => sets.flatMap((set) => [set, [...set, value]]), [[]])
}

function expectedMatches(project, filters) {
  const needle = filters.search.trim().toLocaleLowerCase('zh-CN')
  return (
    (!needle || project.title.toLocaleLowerCase('zh-CN').includes(needle)) &&
    (!filters.presence.length || filters.presence.every((id) => project.presence[id] === true)) &&
    (!filters.businessCategoryId ||
      project.businessCategoryIds.includes(filters.businessCategoryId)) &&
    (!filters.businessSubcategoryId ||
      project.businessSubcategoryId === filters.businessSubcategoryId)
  )
}

describe('catalog filter helpers', () => {
  it('matches exhaustive presence set inclusion, dimension AND, and search combinations', () => {
    const categories = ['', ...getCatalogBusinessCategoryOptions().map((option) => option.id)]
    const subcategories = ['', ...getCatalogBusinessSubcategoryOptions().map((option) => option.id)]
    let combinations = 0

    for (const search of searches) {
      for (const presence of subsets(presenceIds)) {
        for (const businessCategoryId of categories) {
          for (const businessSubcategoryId of subcategories) {
            const filters = {
              search,
              presence,
              businessCategoryId,
              businessSubcategoryId,
            }
            const expected = portfolioProjects
              .filter((project) => expectedMatches(project, filters))
              .map((project) => project.slug)
            expect(
              filterCatalogProjects(portfolioProjects, filters).map((project) => project.slug),
            ).toEqual(expected)
            combinations += 1
          }
        }
      }
    }

    expect(combinations).toBe(3 * 8 * 7 * 10)
  })

  it('requires every selected presence side and rejects OR-style partial matches', () => {
    const base = portfolioProjects[0]
    const presenceProjects = [
      {
        ...base,
        slug: 'front-only',
        title: '仅 C 端项目',
        presence: { front: true, admin: false, miniProgram: false },
      },
      {
        ...base,
        slug: 'front-admin',
        title: '双端项目',
        presence: { front: true, admin: true, miniProgram: false },
      },
      {
        ...base,
        slug: 'all-three',
        title: '全端项目',
        presence: { front: true, admin: true, miniProgram: true },
      },
      {
        ...base,
        slug: 'mini-only',
        title: '仅小程序项目',
        presence: { front: false, admin: false, miniProgram: true },
      },
    ]
    const slugs = (presence) =>
      filterCatalogProjects(presenceProjects, { presence }).map((project) => project.slug)

    expect(slugs([])).toEqual(['front-only', 'front-admin', 'all-three', 'mini-only'])
    expect(slugs(['front'])).toEqual(['front-only', 'front-admin', 'all-three'])
    expect(slugs(['admin'])).toEqual(['front-admin', 'all-three'])
    expect(slugs(['miniProgram'])).toEqual(['all-three', 'mini-only'])
    expect(slugs(['front', 'admin'])).toEqual(['front-admin', 'all-three'])
    expect(slugs(['front', 'admin', 'miniProgram'])).toEqual(['all-three'])
    expect(slugs(['front', 'miniProgram'])).toEqual(['all-three'])

    expect(
      filterCatalogProjects(presenceProjects, {
        search: '全端',
        presence: ['front', 'admin', 'miniProgram'],
        businessCategoryId: 'marketplace',
        businessSubcategoryId: 'outdoor-camping',
      }).map((project) => project.slug),
    ).toEqual(['all-three'])
    expect(
      filterCatalogProjects(presenceProjects, {
        presence: ['front', 'admin', 'miniProgram'],
        businessCategoryId: 'commerce',
      }),
    ).toEqual([])
    expect(
      filterCatalogProjects(portfolioProjects, {
        presence: ['front', 'admin', 'miniProgram'],
      }),
    ).toEqual([])
  })

  it('keeps complete options independent from current selections and from each other', () => {
    const categories = getCatalogBusinessCategoryOptions(portfolioProjects)
    const subcategories = getCatalogBusinessSubcategoryOptions(portfolioProjects)
    const states = [
      {},
      { businessCategoryId: 'commerce' },
      { businessSubcategoryId: 'pet-retail' },
      {
        businessCategoryId: 'installation',
        businessSubcategoryId: 'pet-retail',
      },
      { presence: ['miniProgram'] },
    ]

    for (const state of states) {
      const normalized = createCatalogFilterState(state)
      expect(getCatalogBusinessCategoryOptions(portfolioProjects)).toEqual(categories)
      expect(getCatalogBusinessSubcategoryOptions(portfolioProjects)).toEqual(subcategories)
      expect(normalized.businessCategoryId).toBe(state.businessCategoryId ?? '')
      expect(normalized.businessSubcategoryId).toBe(state.businessSubcategoryId ?? '')
    }

    expect(getCatalogPresenceOptions()).toEqual([
      { id: 'front', label: 'C端' },
      { id: 'admin', label: '管理后台' },
      { id: 'miniProgram', label: '小程序' },
    ])
    expect(categories.map((option) => option.id)).toEqual([
      'commerce',
      'marketplace',
      'community',
      'brand-factory',
      'installation',
      'outdoor-commerce',
    ])
    expect(subcategories).toHaveLength(9)
    expect(subcategories).toContainEqual({ id: 'furniture-retail', label: '家具零售' })
    expect(subcategories).toContainEqual({ id: 'mens-formalwear', label: '男士正装' })
  })

  it('clears every filter as one neutral state and restores all projects', () => {
    const active = {
      search: '宠物',
      presence: ['front', 'admin'],
      businessCategoryId: 'commerce',
      businessSubcategoryId: 'pet-retail',
    }

    expect(hasCatalogFilters(active)).toBe(true)
    expect(filterCatalogProjects(portfolioProjects, active)).toHaveLength(1)
    const clear = clearCatalogFilterState()
    expect(clear).toEqual({
      search: '',
      presence: [],
      businessCategoryId: '',
      businessSubcategoryId: '',
    })
    expect(hasCatalogFilters(clear)).toBe(false)
    expect(filterCatalogProjects(portfolioProjects, clear)).toHaveLength(9)
  })

  it('sanitizes unknown IDs without translating the independent business fields', () => {
    expect(
      createCatalogFilterState({
        presence: ['front', 'front', 'removed-side'],
        businessCategoryId: 'removed-category',
        businessSubcategoryId: 'pet-retail',
      }),
    ).toEqual({
      search: '',
      presence: ['front'],
      businessCategoryId: '',
      businessSubcategoryId: 'pet-retail',
    })
    expect(
      createCatalogFilterState({
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'removed-subcategory',
      }),
    ).toMatchObject({
      businessCategoryId: 'commerce',
      businessSubcategoryId: '',
    })
  })
})
