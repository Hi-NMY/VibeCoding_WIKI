import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ProjectCase from '../apps/portfolio/src/components/ProjectCase.vue'
import ProjectCatalog from '../apps/portfolio/src/components/ProjectCatalog.vue'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'

const RouterLinkStub = {
  props: ['to'],
  template: '<a :data-to="String(to)"><slot /></a>',
}

function mountCatalog(projects = portfolioProjects) {
  return mount(ProjectCatalog, {
    props: { projects },
    global: {
      stubs: { RouterLink: RouterLinkStub },
    },
  })
}

function entryPath(project, side = 'front') {
  return `/demos/${project.slug}/${side}/`
}

describe('portfolio catalog', () => {
  it('renders all seven confirmed projects with required metadata', () => {
    const wrapper = mountCatalog()

    expect(wrapper.findAll('.project-card')).toHaveLength(7)
    for (const project of portfolioProjects) {
      expect(wrapper.text()).toContain(project.title)
      expect(wrapper.text()).toContain(project.summary)
      expect(wrapper.text()).toContain(project.updatedAt.slice(0, 4))
      expect(wrapper.text()).toContain('暂未开放')
    }
    for (const excludedTitle of [
      '全屋装修咨询商城',
      '男士正装商城',
      '家具家居商城',
    ]) {
      expect(wrapper.text()).not.toContain(excludedTitle)
    }
    expect(wrapper.text()).toContain('线上演示仅使用前端 mock 数据')
  })

  it('lets narrow-screen users expand and collapse the filter panel', async () => {
    const wrapper = mountCatalog()
    const toggle = wrapper.find('.filter-toggle')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#project-filters').isVisible()).toBe(false)
  })

  it('combines and clears search and filters', async () => {
    const wrapper = mountCatalog()
    const inputs = wrapper.findAll('input')
    const selects = wrapper.findAll('select')

    await inputs[0].setValue('宠物')
    await selects[0].setValue('宠物零售')
    await selects[1].setValue('Vue 3')
    expect(wrapper.findAll('.project-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('宠物玩具商城')

    await selects[2].setValue('front')
    expect(wrapper.findAll('.project-card')).toHaveLength(0)
    expect(wrapper.text()).toContain('没有匹配的项目')

    await wrapper.find('.clear-button').trigger('click')
    expect(wrapper.findAll('.project-card')).toHaveLength(7)
  })

  it('filters by declared preview-side availability', async () => {
    const withAvailableSides = portfolioProjects.map((project, index) => ({
      ...project,
      front: { ...project.front, available: index === 0 },
      admin: { ...project.admin, available: index === 1 },
    }))
    const wrapper = mountCatalog(withAvailableSides)
    const sideSelect = wrapper.findAll('select')[2]

    await sideSelect.setValue('front')
    expect(wrapper.findAll('.project-card')).toHaveLength(1)
    expect(wrapper.text()).toContain(withAvailableSides[0].title)

    await sideSelect.setValue('admin')
    expect(wrapper.findAll('.project-card')).toHaveLength(1)
    expect(wrapper.text()).toContain(withAvailableSides[1].title)
  })
})

describe('project case', () => {
  it('shows active entries only for available sides', () => {
    const source = portfolioProjects.find((project) => project.slug === 'home-textile-factory-store')
    const project = {
      ...source,
      front: {
        available: true,
        entryPath: entryPath(source),
        resetSupported: true,
      },
    }
    const wrapper = mount(ProjectCase, {
      props: { project },
      global: {
        stubs: { RouterLink: RouterLinkStub },
      },
    })

    expect(wrapper.text()).toContain('打开用户端')
    expect(wrapper.text()).toContain('暂未开放')
    expect(wrapper.findAll('.primary-button')).toHaveLength(1)
  })

  it('identifies both unavailable sides without active entries', () => {
    const project = portfolioProjects.find(
      (candidate) => candidate.slug === 'travel-gear-store',
    )
    const wrapper = mount(ProjectCase, {
      props: { project },
      global: {
        stubs: { RouterLink: RouterLinkStub },
      },
    })

    expect(wrapper.findAll('.primary-button')).toHaveLength(0)
    expect(wrapper.findAll('.unavailable-entry')).toHaveLength(2)
    expect(wrapper.text()).toContain('线上演示仅使用前端 mock 数据')
  })
})
