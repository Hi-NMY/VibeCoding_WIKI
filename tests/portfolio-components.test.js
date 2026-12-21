import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { routerKey } from 'vue-router'

import ProjectCase from '../apps/portfolio/src/components/ProjectCase.vue'
import ProjectCatalog from '../apps/portfolio/src/components/ProjectCatalog.vue'
import { resetCatalogMemory } from '../apps/portfolio/src/data/catalogMemory.js'
import { catalogRailCopy } from '../apps/portfolio/src/data/catalogOptions.js'
import {
  createCatalogSnapshot,
  createPortfolioEntry,
} from '../apps/portfolio/src/data/portfolioNavigation.js'
import { getProjectScreenshot } from '../apps/portfolio/src/data/projectScreenshots.js'
import {
  getProjectFrameworkSummary,
  getProjectSupportedSides,
  portfolioProjects,
} from '../apps/portfolio/src/data/projects.js'
import {
  prefersReducedMotion,
  resetCatalogFirstPresentation,
  restoreCatalogFocus,
  restoreCatalogPosition,
} from '../apps/portfolio/src/utils/catalogMotion.js'
import {
  getProjectMaskPolygon,
  isProjectImageReady,
  isSameProjectGeometry,
  prepareProjectImage,
  readProjectMaskAnchor,
  rememberProjectMaskAnchor,
  resetProjectImagePreparation,
  resetProjectMaskNavigationForTests,
} from '../apps/portfolio/src/utils/projectVisualMotion.js'

const portfolioStyles = readFileSync(resolve(process.cwd(), 'apps/portfolio/src/style.css'), 'utf8')

function cssBlock(selector) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = portfolioStyles.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`))
  expect(match, `Expected CSS block for ${selector}`).not.toBeNull()
  return match[1]
}

const RouterLinkStub = {
  props: ['to'],
  template: '<a :data-to="String(to)"><slot /></a>',
}

function createRouterDouble(name = 'projects') {
  return {
    push: vi.fn(() => Promise.resolve()),
    currentRoute: {
      value: { name },
    },
  }
}

function mountCatalog(projects = portfolioProjects, options = {}) {
  const router = createRouterDouble()
  const wrapper = mount(ProjectCatalog, {
    props: { projects },
    attachTo: options.attachTo,
    global: {
      provide: { [routerKey]: router },
      stubs: { RouterLink: RouterLinkStub },
    },
  })
  return { wrapper, router }
}

beforeEach(() => {
  resetCatalogMemory()
  resetCatalogFirstPresentation()
  resetProjectMaskNavigationForTests()
})

describe('portfolio catalog', () => {
  it('centralizes the exact simulation notice and inquiry entry copy', () => {
    expect(catalogRailCopy.simulationNotice).toBe(
      '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
    )
    expect(catalogRailCopy.demandEntryLabel).toBe('若没有你中意的项目，请点击 说出需求')
    expect(catalogRailCopy.consultationEntryLabel).toBe('对项目有疑问？想咨询？，请点击联系我')
  })

  it('keeps the simulation notice and both inquiry actions in the rail bottom region', () => {
    const { wrapper } = mountCatalog()
    const bottom = wrapper.find('.control-rail > .rail-bottom')
    const buttons = bottom.findAll('.inquiry-entry')

    expect(bottom.find('.rail-simulation-note').text()).toBe(
      '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
    )
    expect(buttons).toHaveLength(2)
    expect(buttons[0].text()).toBe('若没有你中意的项目，请点击 说出需求')
    expect(buttons[1].text()).toBe('对项目有疑问？想咨询？，请点击联系我')
    expect(cssBlock('.control-rail')).toMatch(
      /grid-template-rows:\s*auto auto minmax\(0, 1fr\) auto/,
    )
    expect(cssBlock('.control-rail')).toMatch(/overflow:\s*hidden/)
    expect(cssBlock('.rail-content')).toMatch(/overflow-y:\s*auto/)
  })

  it('limits the rail to search, presence, business category, business subcategory, and clear', async () => {
    const { wrapper } = mountCatalog()
    const rail = wrapper.find('.control-rail')
    const resultSummary = rail.find('.result-summary')
    const clear = rail.find('.rail-clear-button')

    expect(rail.find('input[type="search"]').exists()).toBe(true)
    expect(rail.findAll('.existence-filter-field')).toHaveLength(1)
    expect(rail.find('.existence-filter-field legend').text()).toContain('存在端')
    expect(rail.findAll('.existence-option').map((button) => button.text())).toEqual([
      'C端',
      '管理后台',
      '小程序',
    ])
    expect(
      rail.findAll('label.rail-field > span:first-child').map((label) => label.text()),
    ).toEqual(['业务大类', '业务小类'])
    expect(rail.findAll('select')).toHaveLength(2)
    expect(rail.find('#catalog-business-category').findAll('option')[0].text()).toBe('全部大类')
    expect(rail.find('#catalog-business-subcategory').findAll('option')[0].text()).toBe('全部小类')
    expect(rail.text()).not.toContain('技术框架')
    expect(rail.text()).not.toContain('预览端')
    expect(clear.attributes('disabled')).toBeDefined()
    expect(resultSummary.text()).toBe('共 7 个项目')

    await rail.find('[data-presence-option="front"]').trigger('click')
    expect(clear.attributes('disabled')).toBeUndefined()
    expect(resultSummary.text()).toBe('显示 7 个项目')
    await clear.trigger('click')
    expect(clear.attributes('disabled')).toBeDefined()
    expect(resultSummary.text()).toBe('共 7 个项目')
  })

  it('keeps keyboard focus and accessible pressed state stable during filter updates', async () => {
    const { wrapper } = mountCatalog(portfolioProjects, { attachTo: document.body })
    const search = wrapper.find('input[type="search"]')
    const presence = wrapper.find('[data-presence-option="front"]')
    const searchElement = search.element
    const presenceElement = presence.element

    searchElement.focus()
    await search.setValue('宠')
    await search.setValue('宠物')
    expect(document.activeElement).toBe(searchElement)

    presenceElement.focus()
    expect(presenceElement.tabIndex).toBe(0)
    await presence.trigger('click')
    expect(document.activeElement).toBe(presenceElement)
    expect(presence.attributes('aria-pressed')).toBe('true')
    expect(presence.find('.existence-check').exists()).toBe(true)
    expect(presence.attributes('type')).toBe('button')

    expect(cssBlock('.existence-option')).toMatch(/overflow-wrap:\s*anywhere/)
    expect(cssBlock('.existence-option')).toMatch(/white-space:\s*normal/)
    expect(cssBlock('.existence-option')).toMatch(/min-height:\s*44px/)
    expect(portfolioStyles).toMatch(
      /@media \(max-width: 900px\)[\s\S]*?\.rail-input-shell,\s*\.rail-clear-button\s*\{[^}]*min-height:\s*44px/,
    )
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('reports catalog restoration only when a saved history snapshot was read', () => {
    const catalog = createCatalogSnapshot({
      search: '宠物',
      presence: ['front'],
      businessCategoryId: 'commerce',
      businessSubcategoryId: 'pet-retail',
      scrollY: 0,
      sourceSlug: '',
      sourceViewport: { width: 0, height: 0 },
      hasEnteredCatalog: true,
    })
    const snapshot = createPortfolioEntry({
      route: { name: 'projects' },
      documentId: 'component-test',
      entryId: 'component-test-entry',
      catalog,
    })
    window.history.replaceState({ portfolioEntry: snapshot }, '', window.location.href)
    const stage = vi.fn()
    window.__VCW_INITIAL_LOAD__ = { version: 1, stage, ready: vi.fn() }

    const { wrapper } = mountCatalog()

    expect(stage).toHaveBeenCalledOnce()
    expect(stage).toHaveBeenCalledWith('catalog')
    expect(wrapper.find('input[type="search"]').element.value).toBe('宠物')
    wrapper.unmount()
    delete window.__VCW_INITIAL_LOAD__
    resetCatalogMemory()
  })

  it('claims the entrance once per document at first committed presentation', async () => {
    const first = mountCatalog()
    expect(first.wrapper.find('.catalog-shell').classes()).toContain('is-first-entry')
    expect(first.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(7)

    const firstCards = first.wrapper.findAll('.project-sample.is-entry-card')
    for (const card of firstCards) {
      await card.trigger('animationend')
    }
    expect(first.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(0)
    first.wrapper.unmount()

    const second = mountCatalog()
    expect(second.wrapper.find('.catalog-shell').classes()).not.toContain('is-first-entry')
    expect(second.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(0)
  })

  it('holds the first catalog entrance until the initial-load reveal starts', async () => {
    let reveal
    window.__VCW_INITIAL_LOAD__ = {
      version: 1,
      ready: vi.fn(),
      stage: vi.fn(),
      deferReveal(callback) {
        reveal = callback
        return true
      },
    }

    const first = mountCatalog()
    expect(first.wrapper.find('.catalog-shell').classes()).not.toContain('is-first-entry')
    expect(first.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(0)

    await reveal('loader-motion')
    expect(first.wrapper.find('.catalog-shell').classes()).toContain('is-first-entry')
    expect(first.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(7)
    first.wrapper.unmount()

    const second = mountCatalog()
    expect(second.wrapper.find('.catalog-shell').classes()).not.toContain('is-first-entry')
    expect(second.wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(0)
    delete window.__VCW_INITIAL_LOAD__
  })

  it('uses the load-screen fade instead of a second reduced-motion catalog fade', async () => {
    let reveal
    window.__VCW_INITIAL_LOAD__ = {
      version: 1,
      ready: vi.fn(),
      stage: vi.fn(),
      deferReveal(callback) {
        reveal = callback
        return true
      },
    }
    const { wrapper } = mountCatalog()

    await reveal('loader-reduced')

    expect(wrapper.find('.catalog-shell').classes()).not.toContain('is-first-entry')
    expect(wrapper.findAll('.project-sample.is-entry-card')).toHaveLength(0)
    wrapper.unmount()
    delete window.__VCW_INITIAL_LOAD__
  })

  it('renders seven confirmed projects with the concise Signal Desk copy', () => {
    const { wrapper } = mountCatalog()
    const cards = wrapper.findAll('.project-sample')

    expect(cards).toHaveLength(7)
    for (const project of portfolioProjects) {
      const card = wrapper.find(`[data-project-slug="${project.slug}"]`)
      expect(card.exists()).toBe(true)
      expect(card.text()).toContain(project.title)
      expect(card.text()).toContain(project.cardSummary)
      expect(card.text()).toContain(getProjectFrameworkSummary(project))
      expect(card.text()).not.toContain(project.slug)
      const supportedSides = getProjectSupportedSides(project).map((side) => side.label)
      const supportedSideList = card.find('.supported-sides')
      expect(supportedSideList.attributes('aria-label')).toBe(`${project.title} 支持端`)
      expect(supportedSideList.findAll('.supported-side-tag').map((tag) => tag.text())).toEqual(
        supportedSides,
      )
      expect(supportedSideList.text()).not.toContain('小程序')
      expect(card.text()).toContain(project.updatedAt.replaceAll('-', '.'))
      expect(card.findAll('.project-card-link')).toHaveLength(1)
      expect(
        card.find('.project-card-link').findAll('a, button, input, select, textarea'),
      ).toHaveLength(0)
      expect(card.findAll('.project-open')).toHaveLength(1)
      expect(card.find('.project-open').text()).toContain('查看项目')
      expect(card.find('.project-card-link').attributes('aria-labelledby')).toBe(
        `catalog-project-title-${project.slug}`,
      )
      expect(card.find('h2').attributes('id')).toBe(`catalog-project-title-${project.slug}`)
      expect(card.find('img').attributes('src')).toBe(getProjectScreenshot(project))
      expect(card.find('img').attributes('data-project-visual')).toBe('catalog')
      expect(card.find('.sample-screen').attributes('data-preview-ratio')).toBe('16:10')
      expect(card.find('.tag-list').exists()).toBe(false)
      expect(card.find('.availability').exists()).toBe(false)
      expect(card.text()).not.toContain('CASE')
      expect(card.text()).not.toContain('技术栈')
    }

    for (const excludedTitle of ['全屋装修咨询商城', '男士正装商城', '家具家居商城']) {
      expect(wrapper.text()).not.toContain(excludedTitle)
    }
    expect(wrapper.text()).toContain(
      '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
    )
    expect(wrapper.text()).not.toContain('PORTFOLIO INDEX')
    expect(wrapper.text()).not.toContain('作品目录')
    expect(wrapper.text()).not.toContain('找到适合你的项目界面')
    expect(wrapper.text()).not.toContain('先看真实页面，再判断业务与实现范围。')
    expect(wrapper.find('.rail-heading').exists()).toBe(false)
    expect(wrapper.find('.waterfall-header').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('项目界面')
    expect(wrapper.text()).not.toContain(
      '真实 C 端首页作为展示样本，项目范围和演示入口放在打开后的详情中。',
    )
  })

  it('combines title search, business category, subcategory, and presence, then clears everything', async () => {
    const { wrapper } = mountCatalog()
    const search = wrapper.find('input[type="search"]')
    const resultSummary = wrapper.find('.result-summary')
    const category = wrapper.find('#catalog-business-category')
    const subcategory = wrapper.find('#catalog-business-subcategory')
    const presence = (id) => wrapper.find(`[data-presence-option="${id}"]`)

    await search.setValue('宠物')
    await category.setValue('commerce')
    await subcategory.setValue('pet-retail')
    await presence('front').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.text()).toContain('宠物玩具商城')
    expect(wrapper.find('label[for="catalog-project-search"]').text()).toBe('搜索项目')
    expect(resultSummary.attributes('role')).toBe('status')
    expect(resultSummary.attributes('aria-live')).toBe('polite')
    expect(resultSummary.attributes('aria-atomic')).toBe('true')
    expect(resultSummary.text()).toContain('显示 1 个项目')
    expect(presence('front').attributes('aria-pressed')).toBe('true')
    expect(presence('front').find('.existence-check').exists()).toBe(true)
    expect(wrapper.find('.side-filter').exists()).toBe(false)
    expect(wrapper.findAll('.rail-field select')).toHaveLength(2)
    expect(wrapper.text()).not.toContain('技术框架')
    expect(wrapper.text()).not.toContain('预览端')

    await wrapper.find('.rail-clear-button').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(7)
    expect(resultSummary.text()).toContain('共 7 个项目')
    expect(search.element.value).toBe('')
    expect(category.element.value).toBe('')
    expect(subcategory.element.value).toBe('')
    expect(presence('front').attributes('aria-pressed')).toBe('false')

    await search.setValue('不存在的项目')
    expect(wrapper.find('.catalog-empty').exists()).toBe(true)
    expect(resultSummary.text()).toContain('显示 0 个项目')
  })

  it('requires all selected presence sides while category and subcategory remain independent AND inputs', async () => {
    const base = portfolioProjects[0]
    const withPresence = [
      {
        ...base,
        slug: 'front-only',
        title: '仅 C 端',
        presence: { front: true, admin: false, miniProgram: false },
      },
      {
        ...base,
        slug: 'front-admin',
        title: 'C 端与管理后台',
        presence: { front: true, admin: true, miniProgram: false },
      },
      {
        ...base,
        slug: 'all-three',
        title: '全端项目',
        businessCategoryIds: ['commerce'],
        businessSubcategoryId: 'pet-retail',
        presence: { front: true, admin: true, miniProgram: true },
      },
      {
        ...base,
        slug: 'mini-only',
        title: '仅小程序',
        presence: { front: false, admin: false, miniProgram: true },
      },
    ]
    const { wrapper } = mountCatalog(withPresence)
    const presence = (id) => wrapper.find(`[data-presence-option="${id}"]`)
    const category = wrapper.find('#catalog-business-category')
    const subcategory = wrapper.find('#catalog-business-subcategory')
    const categoryOptionsBefore = category.findAll('option').map((option) => option.text())
    const subcategoryOptionsBefore = subcategory.findAll('option').map((option) => option.text())

    await presence('front').trigger('click')
    expect(
      wrapper.findAll('.project-sample').map((card) => card.attributes('data-project-slug')),
    ).toEqual(['front-only', 'front-admin', 'all-three'])
    await presence('admin').trigger('click')
    expect(
      wrapper.findAll('.project-sample').map((card) => card.attributes('data-project-slug')),
    ).toEqual(['front-admin', 'all-three'])
    await presence('miniProgram').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.find('.project-sample').attributes('data-project-slug')).toBe('all-three')

    await category.setValue('commerce')
    await subcategory.setValue('pet-retail')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(subcategory.element.value).toBe('pet-retail')
    expect(category.findAll('option').map((option) => option.text())).toEqual(categoryOptionsBefore)
    expect(subcategory.findAll('option').map((option) => option.text())).toEqual(
      subcategoryOptionsBefore,
    )

    await category.setValue('marketplace')
    expect(wrapper.findAll('.project-sample')).toHaveLength(0)
    expect(subcategory.element.value).toBe('pet-retail')
    await category.setValue('')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    await subcategory.setValue('')
    expect(category.findAll('option').map((option) => option.text())).toEqual(categoryOptionsBefore)
    expect(subcategory.findAll('option').map((option) => option.text())).toEqual(
      subcategoryOptionsBefore,
    )
  })

  it('updates the plain result container synchronously as filters remove and restore projects', async () => {
    const { wrapper } = mountCatalog()
    const results = wrapper.find('[data-catalog-results="immediate"]')
    const categorySelect = wrapper.find('#catalog-business-category')
    const subcategorySelect = wrapper.find('#catalog-business-subcategory')
    const resultsElement = results.element

    expect(results.exists()).toBe(true)
    expect(results.findAll('.project-sample')).toHaveLength(7)
    await categorySelect.setValue('installation')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.find('.project-sample').attributes('data-project-slug')).toBe('smart-home-mall')
    expect(wrapper.find('[data-catalog-results="immediate"]').element).toBe(resultsElement)

    await subcategorySelect.setValue('outdoor-camping')
    expect(wrapper.findAll('.project-sample')).toHaveLength(0)
    expect(wrapper.find('.catalog-empty').exists()).toBe(true)
    expect(wrapper.find('.project-flow-leave-active').exists()).toBe(false)
    expect(wrapper.find('.project-flow-enter-active').exists()).toBe(false)
    expect(wrapper.find('.catalog-empty-enter-active').exists()).toBe(false)

    await categorySelect.setValue('')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(
      wrapper.findAll('.project-sample').map((card) => card.attributes('data-project-slug')),
    ).toEqual(['camping-gear-marketplace'])
    await wrapper.find('.rail-clear-button').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(7)
    expect(wrapper.emitted('filters-change')).toBeTruthy()
  })

  it('allows narrow-screen users to expand and collapse filters', async () => {
    const { wrapper } = mountCatalog()
    const toggle = wrapper.find('.mobile-filter-toggle')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.rail-content').classes()).not.toContain('is-open')
  })

  it('detects reduced motion before starting a spatial route transition', () => {
    const reducedMotion = { matches: true }
    expect(prefersReducedMotion(reducedMotion)).toBe(true)
    expect(prefersReducedMotion({ matches: false })).toBe(false)
  })

  it('settles synchronously when source and destination rectangles already match', () => {
    const rectangle = { x: 24, y: 48, width: 640, height: 400 }
    expect(isSameProjectGeometry(rectangle, { ...rectangle })).toBe(true)
    expect(isSameProjectGeometry(rectangle, { ...rectangle, width: 641 })).toBe(false)
  })

  it('maps exact source rectangles to a viewport-bounded mask polygon', () => {
    const viewport = { innerWidth: 1000, innerHeight: 800 }
    expect(getProjectMaskPolygon({ x: -20, y: 80, width: 140, height: 120 }, viewport)).toEqual([
      [0, 80],
      [120, 80],
      [120, 200],
      [0, 200],
    ])
    expect(getProjectMaskPolygon({ x: 1200, y: 0, width: 100, height: 100 }, viewport)).toBeNull()
    expect(getProjectMaskPolygon({ x: 0, y: 0, width: 0, height: 100 }, viewport)).toBeNull()
  })

  it('remembers decoded pixels and exact anchors without serializing stale geometry', async () => {
    const image = {
      complete: true,
      naturalWidth: 640,
      decode: vi.fn(() => Promise.resolve()),
    }
    await expect(prepareProjectImage('pet-toy-store', image)).resolves.toBe(true)
    expect(isProjectImageReady('pet-toy-store')).toBe(true)
    await expect(prepareProjectImage('pet-toy-store', image)).resolves.toBe(true)
    expect(image.decode).toHaveBeenCalledTimes(1)

    const rect = { x: 420, y: 180, width: 520, height: 325 }
    const viewport = { innerWidth: 2560, innerHeight: 1440 }
    rememberProjectMaskAnchor('pet-toy-store', rect, viewport)
    expect(readProjectMaskAnchor('pet-toy-store', viewport)).toEqual(rect)
    expect(readProjectMaskAnchor('pet-toy-store', { innerWidth: 390, innerHeight: 844 })).toBeNull()

    resetProjectImagePreparation('pet-toy-store')
    expect(isProjectImageReady('pet-toy-store')).toBe(false)
  })

  it('restores the exact saved scroll position and returns focus without another scroll', () => {
    const card = document.createElement('article')
    card.className = 'project-sample'
    const link = document.createElement('a')
    card.dataset.projectSlug = 'travel-gear-store'
    link.className = 'project-card-link'
    link.href = '#'
    const visual = document.createElement('img')
    visual.dataset.projectVisual = 'catalog'
    visual.dataset.projectSlug = 'travel-gear-store'
    card.append(visual, link)
    document.body.append(card)

    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const scrollIntoView = vi.fn()
    card.scrollIntoView = scrollIntoView

    restoreCatalogPosition('travel-gear-store', 420)
    expect(scrollTo).toHaveBeenCalledWith({ top: 420, left: 0, behavior: 'auto' })
    expect(scrollIntoView).not.toHaveBeenCalled()

    restoreCatalogFocus('travel-gear-store')
    expect(document.activeElement).toBe(link)

    document.body.innerHTML = ''
  })
})

describe('Signal Desk visual contract', () => {
  it('uses the independent cool operator palette and square controls', () => {
    expect(portfolioStyles).toMatch(/--rail:\s*#171a1f/i)
    expect(portfolioStyles).toMatch(/--rail-raised:\s*#242a31/i)
    expect(portfolioStyles).toMatch(/--canvas:\s*#f1f3f4/i)
    expect(portfolioStyles).toMatch(/--surface:\s*#e3e7ea/i)
    expect(portfolioStyles).toMatch(/--ink:\s*#171a1f/i)
    expect(portfolioStyles).toMatch(/--brand:\s*#2c5dff/i)
    expect(portfolioStyles).toMatch(/--selected:\s*#dce5ff/i)

    expect(cssBlock('.control-rail')).toMatch(/background:\s*var\(--rail\)/)
    expect(cssBlock('.waterfall-main')).toMatch(/background:\s*var\(--canvas\)/)
    expect(cssBlock('.author-entry')).toMatch(/border-radius:\s*0/)
    expect(cssBlock('.sample-screen')).toMatch(/border-radius:\s*0/)
    expect(cssBlock('.author-panel')).toMatch(/border-radius:\s*0/)
    expect(cssBlock('.case-screenshot')).toMatch(/border-radius:\s*0/)

    const radii = [...portfolioStyles.matchAll(/border-radius:\s*([^;]+);/g)].map((match) =>
      match[1].trim().toLowerCase(),
    )
    expect(radii.length).toBeGreaterThan(0)
    expect(radii.every((value) => value === '0' || value === '0px' || value === '50%')).toBe(true)
    expect(portfolioStyles.match(/border-radius:\s*50%/g)).toHaveLength(1)
    expect(cssBlock('.availability-dot')).toMatch(/border-radius:\s*50%/)
  })

  it('keeps every project screenshot at 16:10 with contain and no alternate crop ratios', () => {
    expect(cssBlock('.sample-screen')).toMatch(/aspect-ratio:\s*16\s*\/\s*10/)
    expect(cssBlock('.sample-screen img')).toMatch(/object-fit:\s*contain/)
    expect(cssBlock('.sample-screen img')).not.toMatch(/object-fit:\s*cover/)
    expect(cssBlock('.case-screenshot')).toMatch(/aspect-ratio:\s*16\s*\/\s*10/)
    expect(cssBlock('.case-screenshot img')).toMatch(/object-fit:\s*contain/)
    expect(cssBlock('.case-screenshot img')).not.toMatch(/object-fit:\s*cover/)
    expect(portfolioStyles).not.toMatch(/project-sample\.is-(?:tall|wide)/)
    expect(portfolioStyles).not.toMatch(/aspect-ratio:\s*4\s*\/\s*3/)
    expect(portfolioStyles).not.toMatch(/aspect-ratio:\s*16\s*\/\s*8\.7/)
    expect(portfolioStyles).not.toContain('.project-visual-host')
    expect(portfolioStyles).toMatch(/::view-transition-new\(root\)/)
    expect(portfolioStyles).toMatch(/@keyframes portfolio-mask-forward/)
    expect(portfolioStyles).toMatch(/@keyframes portfolio-mask-back/)
    expect(portfolioStyles).toMatch(/clip-path:\s*polygon/)
    expect(portfolioStyles).not.toMatch(/portfolio-mask[^}]*scale\(/s)
    expect(portfolioStyles).not.toMatch(/transition-duration:\s*0\.01ms/)
    expect(cssBlock('.author-dialog')).toMatch(/display:\s*none/)
    expect(cssBlock('.author-dialog')).toMatch(/allow-discrete/)
    expect(cssBlock('.author-dialog')).toMatch(/--author-drawer-enter-transform/)
    expect(cssBlock('.author-dialog')).toMatch(
      /inset:\s*var\(--author-dialog-top\)\s+0\s+0\s+var\(--author-dialog-left\)/,
    )
    expect(cssBlock('.author-dialog')).toMatch(/overflow:\s*hidden/)
    expect(cssBlock('.author-dialog')).toMatch(/width:\s*auto/)
    expect(cssBlock('.author-dialog::backdrop')).toMatch(/background:\s*transparent/)
    expect(cssBlock('.author-scrim')).toMatch(/z-index:\s*0/)
    expect(cssBlock('.author-scrim')).toMatch(/inset:\s*0/)
    expect(cssBlock('.author-panel')).toMatch(/opacity:\s*0/)
    expect(cssBlock('.author-panel')).toMatch(/width:\s*min\(440px,\s*calc\(100% - 24px\)\)/)
    expect(cssBlock('.author-panel')).toMatch(/box-shadow:\s*18px\s+0\s+28px\s+-10px/)
    expect(portfolioStyles).not.toContain('.author-focus-list')
    expect(portfolioStyles).toMatch(/\.catalog-shell\s*\{[^}]*min-height:\s*100dvh/s)
    expect(portfolioStyles).toMatch(/\.control-rail\s*\{[^}]*top:\s*0;[^}]*height:\s*100dvh/s)
    expect(portfolioStyles).not.toContain('.project-flow-')
    expect(portfolioStyles).not.toContain('.catalog-empty-enter')
    expect(portfolioStyles).not.toContain('.project-layout-reset')
    const catalogSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/ProjectCatalog.vue'),
      'utf8',
    )
    expect(catalogSource).not.toContain('TransitionGroup')
    expect(catalogSource).not.toContain('<Transition')
    expect(catalogSource).toContain('data-catalog-results="immediate"')
  })

  it('scales a fixed 2560x1440 preview canvas inside a 16:9 stage', () => {
    expect(cssBlock('.preview-shell')).toMatch(/aspect-ratio:\s*16\s*\/\s*9/)
    expect(cssBlock('.preview-shell')).toMatch(/overflow:\s*hidden/)
    expect(cssBlock('.preview-stage')).toMatch(/overflow:\s*hidden/)
    expect(cssBlock('.preview-canvas')).toMatch(/width:\s*2560px/)
    expect(cssBlock('.preview-canvas')).toMatch(/height:\s*1440px/)
    expect(cssBlock('.preview-canvas')).toMatch(/scale\(var\(--preview-scale, 1\)\)/)
    expect(cssBlock('.preview-frame')).toMatch(/width:\s*2560px/)
    expect(cssBlock('.preview-frame')).toMatch(/height:\s*1440px/)
  })

  it('uses mask-only view transition surfaces instead of transformed image geometry', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'apps/portfolio/src/App.vue'), 'utf8')
    const catalogSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/ProjectCatalog.vue'),
      'utf8',
    )
    const caseSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/components/ProjectCase.vue'),
      'utf8',
    )
    const motionSource = readFileSync(
      resolve(process.cwd(), 'apps/portfolio/src/utils/projectVisualMotion.js'),
      'utf8',
    )
    expect(appSource).not.toContain('project-visual-host')
    expect(`${catalogSource}\n${caseSource}\n${motionSource}`).not.toMatch(
      /projectVisualState|setHostGeometry|viewTransitionName|project-shot/,
    )
    expect(motionSource).toContain('document.startViewTransition')
    expect(motionSource).not.toMatch(/\.style\.transform|scale\(/)
    expect(portfolioStyles).toMatch(/::view-transition-new\(root\)/)
    expect(portfolioStyles).toMatch(
      /html\[data-portfolio-mask='back'\]::view-transition-old\(root\)\s*\{[^}]*z-index:\s*2[^}]*animation:\s*portfolio-mask-back/s,
    )
    expect(portfolioStyles).toMatch(
      /html\[data-portfolio-mask='back'\]::view-transition-new\(root\)\s*\{[^}]*z-index:\s*1[^}]*animation:\s*none[^}]*clip-path:\s*none/s,
    )
    const backKeyframeStart = portfolioStyles.indexOf('@keyframes portfolio-mask-back')
    const backKeyframes = portfolioStyles.slice(
      backKeyframeStart,
      portfolioStyles.indexOf('\n.shell {', backKeyframeStart),
    )
    expect(backKeyframes).toContain('clip-path: polygon(-1px -1px')
    expect(backKeyframes).toContain('var(--portfolio-mask-x) var(--portfolio-mask-y)')
    expect(backKeyframes).toContain('opacity: 0')
    expect(portfolioStyles).not.toMatch(/\.project-visual-host/)
    expect(portfolioStyles).not.toContain('.is-first-entry .control-rail')
    expect(portfolioStyles).not.toContain('@keyframes rail-enter')
    const sampleEnter = portfolioStyles.match(/@keyframes sample-enter\s*\{([\s\S]*?)\n\}/)?.[1]
    expect(sampleEnter).toContain('opacity: 0.74')
    expect(sampleEnter).toContain('transform: translateY(8px)')
    expect(sampleEnter).toContain('transform: translateY(0)')
    expect(sampleEnter).not.toContain('scale(')
    expect(portfolioStyles).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.project-sample\.is-entry-card[\s\S]*?animation:\s*catalog-reduced-fade/,
    )

    expect(portfolioStyles).toMatch(/\.rail-select-shell select\s*\{[^}]*appearance:\s*none/s)
    expect(portfolioStyles).toMatch(
      /\.rail-select-shell select\s*\{[^}]*padding:\s*0\s+38px\s+0\s+10px/s,
    )
    expect(cssBlock('.rail-select-arrow')).toMatch(/pointer-events:\s*none/)
    expect(portfolioStyles).toMatch(/\.rail-select-shell select:focus-visible/)
    expect(portfolioStyles).toMatch(/\.rail-select-shell select:open/)
    expect(portfolioStyles).toMatch(/\.rail-select-shell select:disabled/)
  })
})

describe('project case', () => {
  it('renders only true supported sides consistently on the catalog and detail from one projection', () => {
    const source = portfolioProjects.find(
      (project) => project.slug === 'home-textile-factory-store',
    )
    const project = {
      ...source,
      presence: { front: false, admin: true, miniProgram: true },
    }
    const catalog = mountCatalog([project]).wrapper
    const cardSides = catalog.find('.project-sample .supported-sides')
    const detail = mount(ProjectCase, {
      props: { project },
      global: {
        provide: { [routerKey]: createRouterDouble('project') },
        stubs: { RouterLink: RouterLinkStub },
      },
    })
    const detailSides = detail.find('.case-facts .supported-sides')

    expect(cardSides.attributes('aria-label')).toBe(`${project.title} 支持端`)
    expect(detailSides.attributes('aria-label')).toBe(`${project.title} 支持端`)
    expect(cardSides.findAll('.supported-side-tag').map((tag) => tag.text())).toEqual([
      '管理后台',
      '小程序',
    ])
    expect(detailSides.findAll('.supported-side-tag').map((tag) => tag.text())).toEqual([
      '管理后台',
      '小程序',
    ])
    expect(cardSides.text()).not.toContain('C端')
    expect(detailSides.text()).not.toContain('C端')
    catalog.unmount()
  })

  it('shows active entries only for available sides and keeps the shared screenshot', () => {
    const source = portfolioProjects.find(
      (project) => project.slug === 'home-textile-factory-store',
    )
    const project = {
      ...source,
      previews: {
        ...source.previews,
        front: {
          available: true,
          entryPath: `/demos/${source.slug}/front/`,
          resetSupported: true,
        },
      },
    }
    const router = createRouterDouble('project')
    const wrapper = mount(ProjectCase, {
      props: { project },
      global: {
        provide: { [routerKey]: router },
        stubs: { RouterLink: RouterLinkStub },
      },
    })

    expect(wrapper.text()).toContain('打开用户端')
    expect(wrapper.text()).toContain('暂未开放')
    expect(wrapper.findAll('.primary-button')).toHaveLength(1)
    expect(wrapper.find('.case-screenshot img').attributes('src')).toBe(
      getProjectScreenshot(project),
    )
    expect(wrapper.find('.case-screenshot img').attributes('data-project-visual')).toBe('detail')
    expect(wrapper.find('#features-title').text()).toBe('特色功能')
    expect(wrapper.findAll('.feature-list li')).toHaveLength(project.features.length)
    expect(wrapper.text()).toContain(project.features[0])
    expect(wrapper.text()).toContain('电商商城 / 品牌工厂 / 家纺零售')
    expect(wrapper.find('.case-facts .supported-sides').attributes('aria-label')).toBe(
      `${project.title} 支持端`,
    )
    expect(
      wrapper
        .find('.case-facts .supported-sides')
        .findAll('.supported-side-tag')
        .map((tag) => tag.text()),
    ).toEqual(['C端', '管理后台'])
    expect(wrapper.attributes('style')).toBeUndefined()
  })

  it('identifies both unavailable sides without active entries', () => {
    const project = portfolioProjects.find((candidate) => candidate.slug === 'travel-gear-store')
    const wrapper = mount(ProjectCase, {
      props: { project },
      global: {
        provide: { [routerKey]: createRouterDouble('project') },
        stubs: { RouterLink: RouterLinkStub },
      },
    })

    expect(wrapper.findAll('.primary-button')).toHaveLength(0)
    expect(wrapper.findAll('.unavailable-entry')).toHaveLength(2)
    expect(wrapper.find('.case-notice').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('演示边界')
    expect(wrapper.text()).not.toContain('线上演示仅使用前端 mock 数据')
  })
})
