import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { routerKey } from 'vue-router'

import ProjectCase from '../apps/portfolio/src/components/ProjectCase.vue'
import ProjectCatalog from '../apps/portfolio/src/components/ProjectCatalog.vue'
import { resetCatalogMemory } from '../apps/portfolio/src/data/catalogMemory.js'
import { projectScreenshots } from '../apps/portfolio/src/data/projectScreenshots.js'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import {
  prefersReducedMotion,
  restoreCatalogFocus,
  restoreCatalogPosition,
} from '../apps/portfolio/src/utils/catalogMotion.js'
import { isSameProjectGeometry } from '../apps/portfolio/src/utils/projectVisualMotion.js'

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

function mountCatalog(projects = portfolioProjects) {
  const router = createRouterDouble()
  const wrapper = mount(ProjectCatalog, {
    props: { projects },
    global: {
      provide: { [routerKey]: router },
      stubs: { RouterLink: RouterLinkStub },
    },
  })
  return { wrapper, router }
}

function entryPath(project, side = 'front') {
  return `/demos/${project.slug}/${side}/`
}

beforeEach(() => {
  resetCatalogMemory()
})

describe('portfolio catalog', () => {
  it('renders seven confirmed projects with the concise Signal Desk copy', () => {
    const { wrapper } = mountCatalog()
    const cards = wrapper.findAll('.project-sample')

    expect(cards).toHaveLength(7)
    for (const project of portfolioProjects) {
      const card = wrapper.find(`[data-project-slug="${project.slug}"]`)
      expect(card.exists()).toBe(true)
      expect(card.text()).toContain(project.title)
      expect(card.text()).toContain(project.cardSummary)
      expect(card.text()).toContain(project.frameworkSummary)
      expect(card.text()).toContain(project.updatedAt.replaceAll('-', '.'))
      expect(card.findAll('.project-open')).toHaveLength(1)
      expect(card.find('.project-open').text()).toContain('查看项目')
      expect(card.find('img').attributes('src')).toBe(projectScreenshots[project.slug])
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
    expect(wrapper.text()).toContain('线上演示仅使用前端 mock 数据')
    expect(wrapper.text()).not.toContain('PORTFOLIO INDEX')
  })

  it('combines search, business, framework, and preview-side filters and clears them', async () => {
    const { wrapper } = mountCatalog()
    const search = wrapper.find('input[type="search"]')
    const selects = wrapper.findAll('.rail-field select')
    const sideButton = (label) =>
      wrapper.findAll('.side-option').find((button) => button.text() === label)

    await search.setValue('宠物')
    await selects[0].setValue('宠物零售')
    await selects[1].setValue('Vue 3')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.text()).toContain('宠物玩具商城')

    await sideButton('用户端').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.find('.catalog-empty').exists()).toBe(false)

    await wrapper.find('.rail-clear-button').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(7)
    expect(wrapper.find('.result-summary').text()).toContain('共 7 个项目')
  })

  it('filters by declared preview-side availability and moves the segmented indicator', async () => {
    const withAvailableSides = portfolioProjects.map((project, index) => ({
      ...project,
      front: { ...project.front, available: index === 0 },
      admin: { ...project.admin, available: index === 1 },
    }))
    const { wrapper } = mountCatalog(withAvailableSides)
    const sideFilter = wrapper.find('.side-filter')
    const sideButton = (label) =>
      wrapper.findAll('.side-option').find((button) => button.text() === label)

    await sideButton('用户端').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.text()).toContain(withAvailableSides[0].title)
    expect(sideFilter.attributes('style')).toContain('--side-index: 1')

    await sideButton('管理端').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.text()).toContain(withAvailableSides[1].title)
    expect(sideFilter.attributes('style')).toContain('--side-index: 2')
  })

  it('reflows the same waterfall container as filters remove and restore projects', async () => {
    const { wrapper } = mountCatalog()
    const waterfall = wrapper.find('[data-motion="project-flow"]')
    const businessSelect = wrapper.findAll('.rail-field select')[0]

    expect(waterfall.exists()).toBe(true)
    await businessSelect.setValue('户外露营')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.find('.project-sample').attributes('data-project-slug')).toBe(
      'camping-gear-marketplace',
    )

    await businessSelect.setValue('')
    expect(wrapper.findAll('.project-sample')).toHaveLength(7)
    expect(
      wrapper.findAll('.project-sample').map((card) => card.attributes('data-project-slug')),
    ).toEqual(portfolioProjects.map((project) => project.slug))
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

  it('restores the exact saved scroll position and returns focus without another scroll', () => {
    const card = document.createElement('article')
    card.className = 'project-sample'
    const link = document.createElement('a')
    card.dataset.projectSlug = 'travel-gear-store'
    link.className = 'project-open'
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
    expect(cssBlock('.project-visual-host')).toMatch(/contain:\s*paint/)
    expect(cssBlock('.project-visual-host')).toMatch(/transform-origin:\s*0\s+0/)
    expect(cssBlock('.project-visual-host')).not.toMatch(/transition:\s*width|transition:\s*height/)
    expect(portfolioStyles).not.toMatch(/transition-duration:\s*0\.01ms/)
    expect(cssBlock('.author-layer')).toMatch(/visibility 0s linear/)
    expect(cssBlock('.author-panel')).toMatch(/opacity:\s*0/)
    expect(cssBlock('.project-flow-leave-active')).toMatch(/var\(--motion-exit\)/)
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

  it('uses the persistent visual host instead of route-level View Transition snapshots', () => {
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
    expect(`${catalogSource}\n${caseSource}\n${motionSource}`).not.toMatch(
      /startViewTransition|viewTransitionName|project-shot/,
    )
    expect(portfolioStyles).not.toMatch(/::view-transition-/)
  })
})

describe('project case', () => {
  it('shows active entries only for available sides and keeps the shared screenshot', () => {
    const source = portfolioProjects.find(
      (project) => project.slug === 'home-textile-factory-store',
    )
    const project = {
      ...source,
      front: {
        available: true,
        entryPath: entryPath(source),
        resetSupported: true,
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
      projectScreenshots[project.slug],
    )
    expect(wrapper.find('.case-screenshot img').attributes('data-project-visual')).toBe('detail')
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
    expect(wrapper.text()).toContain('线上演示仅使用前端 mock 数据')
  })
})
