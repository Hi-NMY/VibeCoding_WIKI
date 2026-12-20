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
import { projectScreenshots } from '../apps/portfolio/src/data/projectScreenshots.js'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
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

  it('reports catalog restoration only when a saved history snapshot was read', () => {
    const catalog = createCatalogSnapshot({
      search: '宠物',
      businessType: '',
      framework: '',
      previewSide: '',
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
      expect(card.text()).toContain(project.frameworkSummary)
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

  it('combines search, business, framework, and preview-side filters and clears them', async () => {
    const { wrapper } = mountCatalog()
    const search = wrapper.find('input[type="search"]')
    const resultSummary = wrapper.find('.result-summary')
    const selects = wrapper.findAll('.rail-field select')
    const sideButton = (label) =>
      wrapper.findAll('.side-option').find((button) => button.text() === label)

    await search.setValue('宠物')
    await selects[0].setValue('宠物零售')
    await selects[1].setValue('Vue 3')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.text()).toContain('宠物玩具商城')
    expect(wrapper.find('label[for="catalog-project-search"]').text()).toBe('搜索项目')
    expect(resultSummary.attributes('role')).toBe('status')
    expect(resultSummary.attributes('aria-live')).toBe('polite')
    expect(resultSummary.attributes('aria-atomic')).toBe('true')
    expect(resultSummary.text()).toContain('显示 1 个项目')

    await sideButton('用户端').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(1)
    expect(wrapper.find('.catalog-empty').exists()).toBe(false)

    await wrapper.find('.rail-clear-button').trigger('click')
    expect(wrapper.findAll('.project-sample')).toHaveLength(7)
    expect(resultSummary.text()).toContain('共 7 个项目')

    await search.setValue('不存在的项目')
    expect(wrapper.find('.catalog-empty').exists()).toBe(true)
    expect(resultSummary.text()).toContain('显示 0 个项目')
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
    expect(wrapper.find('.case-notice').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('演示边界')
    expect(wrapper.text()).not.toContain('线上演示仅使用前端 mock 数据')
  })
})
