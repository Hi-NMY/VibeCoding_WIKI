import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  createInitialCatalogFilterData,
  filterCatalogProjects,
  getCatalogBusinessCategoryOptions,
  getCatalogBusinessSubcategoryOptions,
  getCatalogPresenceOptions,
  getCatalogResultSummary,
} from '../apps/portfolio/src/data/catalogOptions.js'
import {
  BUSINESS_CATEGORIES,
  BUSINESS_SUBCATEGORIES,
  PORTFOLIO_CONFIG,
  PORTFOLIO_CONFIG_VERSION,
  PRESENCE_OPTIONS,
  getPreviewEntry,
  getProjectBusinessLabels,
  getProjectFrameworkSummary,
  getProjectSupportedSides,
  isPreviewPublished,
  portfolioProjects,
} from '../apps/portfolio/src/data/projects.js'
import { getProjectScreenshot } from '../apps/portfolio/src/data/projectScreenshots.js'
import { createPortfolioInitialShellTokens } from '../tools/portfolio-initial-shell.mjs'

const maintainedSlugs = [
  'camping-gear-marketplace',
  'cultural-creative-mall',
  'furniture-home-store',
  'home-textile-factory-store',
  'mens-formalwear-store',
  'pet-toy-store',
  'smart-home-mall',
  'sports-marketplace-community',
  'travel-gear-store',
]

describe('versioned portfolio project configuration', () => {
  it('keeps nine unique maintained project records in configured order', () => {
    expect(PORTFOLIO_CONFIG.version).toBe(1)
    expect(PORTFOLIO_CONFIG_VERSION).toBe(1)
    expect(portfolioProjects.map((project) => project.slug)).toEqual(maintainedSlugs)
    expect(new Set(portfolioProjects.map((project) => project.slug)).size).toBe(9)
  })

  it('defines stable unique taxonomy and presence IDs', () => {
    for (const options of [BUSINESS_CATEGORIES, BUSINESS_SUBCATEGORIES, PRESENCE_OPTIONS]) {
      expect(options.length).toBeGreaterThan(0)
      for (const option of options) {
        expect(option.id).toMatch(/^[a-z][a-zA-Z0-9-]*$/)
        expect(option.label.trim()).toBeTruthy()
      }
      expect(new Set(options.map((option) => option.id)).size).toBe(options.length)
    }
    expect(PRESENCE_OPTIONS).toEqual([
      { id: 'front', label: 'C端' },
      { id: 'admin', label: '管理后台' },
      { id: 'miniProgram', label: '小程序' },
    ])
  })

  it('describes every project without deriving product existence from previews', () => {
    const categoryIds = new Set(BUSINESS_CATEGORIES.map((option) => option.id))
    const subcategoryIds = new Set(BUSINESS_SUBCATEGORIES.map((option) => option.id))

    for (const project of portfolioProjects) {
      expect(project.title.trim()).toBeTruthy()
      expect(project.summary.trim()).toBeTruthy()
      expect(project.cardSummary.trim()).toBeTruthy()
      expect(project.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(project.frameworks.length).toBeGreaterThan(0)
      expect(project.features.length).toBeGreaterThan(0)
      expect(project.businessCategoryIds.length).toBeGreaterThan(0)
      expect(project.businessCategoryIds.every((id) => categoryIds.has(id))).toBe(true)
      expect(subcategoryIds.has(project.businessSubcategoryId)).toBe(true)
      expect(project.presence).toEqual({ front: true, admin: true, miniProgram: false })
      expect(project.screenshot).toBe(`/assets/images/projects/${project.slug}.png`)
      expect(
        existsSync(
          resolve(process.cwd(), 'apps/portfolio/public', project.screenshot.replace(/^\//, '')),
        ),
      ).toBe(true)
    }
  })

  it('publishes menswear, furniture, and pet toy previews while preserving explicit existence', () => {
    const published = portfolioProjects.flatMap((project) =>
      Object.entries(project.previews)
        .filter(([, preview]) => preview.available)
        .map(([side]) => `${project.slug}:${side}`),
    )

    expect(published).toEqual([
      'furniture-home-store:front',
      'furniture-home-store:admin',
      'mens-formalwear-store:front',
      'mens-formalwear-store:admin',
      'pet-toy-store:front',
      'pet-toy-store:admin',
    ])
    expect(portfolioProjects.every((project) => project.presence.front === true)).toBe(true)
    expect(portfolioProjects.every((project) => project.presence.admin === true)).toBe(true)
    expect(portfolioProjects.every((project) => project.presence.miniProgram === false)).toBe(true)
  })

  it('publishes the source-grounded furniture record at both exact entries', () => {
    const project = portfolioProjects.find((item) => item.slug === 'furniture-home-store')

    expect(project).toMatchObject({
      slug: 'furniture-home-store',
      title: '栖居家居｜家具商城独立网站',
      updatedAt: '2026-12-22',
      businessCategoryIds: ['commerce'],
      businessSubcategoryId: 'furniture-retail',
      presence: { front: true, admin: true, miniProgram: false },
      previews: {
        front: {
          available: true,
          entryPath: '/demos/furniture-home-store/front/',
          resetSupported: true,
        },
        admin: {
          available: true,
          entryPath: '/demos/furniture-home-store/admin/',
          resetSupported: true,
        },
      },
      screenshot: '/assets/images/projects/furniture-home-store.png',
      screenshotAlt: '栖居家居真实 C 端首页',
      theme: { accent: '#7A563D', surface: '#F4F0EC', ink: '#2D2318' },
    })
    expect(project.frameworks).toEqual(
      expect.arrayContaining(['Vue 3', 'Element Plus', 'Spring Boot 3', 'MySQL 8', 'Redis']),
    )
    expect(project.features).toEqual(
      expect.arrayContaining(['空间场景选品', 'SKU 尺寸与库存', '普通配送与送装一体']),
    )
  })

  it('publishes the source-grounded menswear record at both exact entries', () => {
    const project = portfolioProjects.find((item) => item.slug === 'mens-formalwear-store')

    expect(project).toMatchObject({
      slug: 'mens-formalwear-store',
      title: '男士正装独立站',
      updatedAt: '2026-12-22',
      businessCategoryIds: ['commerce'],
      businessSubcategoryId: 'mens-formalwear',
      presence: { front: true, admin: true, miniProgram: false },
      previews: {
        front: {
          available: true,
          entryPath: '/demos/mens-formalwear-store/front/',
          resetSupported: true,
        },
        admin: {
          available: true,
          entryPath: '/demos/mens-formalwear-store/admin/',
          resetSupported: true,
        },
      },
      screenshot: '/assets/images/projects/mens-formalwear-store.png',
      screenshotAlt: '男士正装独立站真实 C 端首页',
      theme: { accent: '#F99418', surface: '#F8F6F1', ink: '#02173E' },
    })
    expect(project.frameworks).toEqual(
      expect.arrayContaining(['Vue 3', 'Tailwind CSS', 'Element Plus', 'Spring Boot 3', 'MySQL 8']),
    )
    expect(project.features).toEqual(
      expect.arrayContaining(['结构化尺码表与尺码助手', '版本化成套搭配收藏', '颜色尺码 SKU 库存']),
    )
    expect(getProjectBusinessLabels(project)).toEqual(['电商商城', '男士正装'])
    expect(getProjectSupportedSides(project)).toEqual([
      { id: 'front', label: 'C端' },
      { id: 'admin', label: '管理后台' },
    ])
  })

  it('projects one changed configured fact into every consumer without a second list', () => {
    const source = portfolioProjects[0]
    const changed = {
      ...source,
      title: '配置变更后的露营商城',
      cardSummary: '由单一配置投影的卡片文案',
      frameworks: ['Changed Framework', 'Second Framework', ...source.frameworks.slice(2)],
      features: ['单一来源特色'],
      businessCategoryIds: ['brand-factory'],
      businessSubcategoryId: 'smart-home',
      presence: { front: false, admin: true, miniProgram: true },
      previews: {
        front: {
          available: true,
          entryPath: `/demos/${source.slug}/front/`,
          resetSupported: true,
        },
        admin: { available: false, entryPath: null, resetSupported: false },
      },
      screenshot: '/assets/images/projects/smart-home-mall.png',
      theme: { accent: '#112233', surface: '#F4F5F6', ink: '#101112' },
    }
    const projects = portfolioProjects.map((project) =>
      project.slug === source.slug ? changed : project,
    )
    const filters = {
      search: '配置变更',
      presence: ['miniProgram'],
      businessCategoryId: 'brand-factory',
      businessSubcategoryId: 'smart-home',
    }

    expect(getProjectFrameworkSummary(changed)).toBe('Changed Framework / Second Framework')
    expect(getProjectBusinessLabels(changed)).toEqual(['品牌工厂', '智能家居'])
    expect(getProjectSupportedSides(changed)).toEqual([
      { id: 'admin', label: '管理后台' },
      { id: 'miniProgram', label: '小程序' },
    ])
    expect(getProjectScreenshot(changed)).toBe(changed.screenshot)
    expect(isPreviewPublished(changed, 'front')).toBe(true)
    expect(getPreviewEntry(changed, 'front')).toBe(changed.previews.front.entryPath)
    expect(changed.presence.front).toBe(false)
    expect(filterCatalogProjects(projects, filters).map((project) => project.slug)).toEqual([
      source.slug,
    ])
    expect(getCatalogResultSummary(projects.length, 1, filters)).toBe('显示 1 个项目')
    expect(getCatalogPresenceOptions()).toEqual([...PRESENCE_OPTIONS])
    expect(getCatalogBusinessCategoryOptions(projects).map((option) => option.id)).toContain(
      'brand-factory',
    )
    expect(getCatalogBusinessSubcategoryOptions(projects).map((option) => option.id)).toContain(
      'smart-home',
    )
    expect(
      createInitialCatalogFilterData(projects).find((item) => item.slug === source.slug),
    ).toMatchObject({
      title: changed.title,
      presence: changed.presence,
      businessCategoryIds: changed.businessCategoryIds,
      businessSubcategoryId: changed.businessSubcategoryId,
    })
    const tokens = createPortfolioInitialShellTokens({ projects })
    expect(tokens.PORTFOLIO_INITIAL_CATALOG_DATA).toContain(changed.title)
    expect(tokens.PORTFOLIO_INITIAL_CATALOG_DATA).toContain('"miniProgram":true')
    expect(tokens.PORTFOLIO_RAIL_CATEGORY_OPTIONS).toContain('value="brand-factory"')
    expect(tokens.PORTFOLIO_RAIL_SUBCATEGORY_OPTIONS).toContain('value="smart-home"')
  })
})
