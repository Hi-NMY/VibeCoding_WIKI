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
  runSharedViewTransition,
} from '../apps/portfolio/src/utils/catalogMotion.js'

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
    expect(wrapper.findAll('.project-sample')).toHaveLength(0)
    expect(wrapper.find('.catalog-empty').text()).toContain('没有匹配的项目')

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

  it('skips spatial view transitions when reduced motion is requested', async () => {
    const reducedMotion = { matches: true }
    expect(prefersReducedMotion(reducedMotion)).toBe(true)
    expect(prefersReducedMotion({ matches: false })).toBe(false)

    const originalMatchMedia = window.matchMedia
    const originalStartViewTransition = document.startViewTransition
    window.matchMedia = vi.fn(() => reducedMotion)
    document.startViewTransition = vi.fn()
    const update = vi.fn(() => Promise.resolve())

    await runSharedViewTransition(update)

    expect(update).toHaveBeenCalledOnce()
    expect(document.startViewTransition).not.toHaveBeenCalled()

    window.matchMedia = originalMatchMedia
    document.startViewTransition = originalStartViewTransition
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
    expect(wrapper.attributes('style')).toBeUndefined()
  })

  it('identifies both unavailable sides without active entries', () => {
    const project = portfolioProjects.find(
      (candidate) => candidate.slug === 'travel-gear-store',
    )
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
