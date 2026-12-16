import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

import DemoPreview from '../apps/portfolio/src/components/DemoPreview.vue'
import { portfolioProjects } from '../apps/portfolio/src/data/projects.js'
import { createPreviewReady } from '../apps/portfolio/src/lib/previewMessages.js'

const RouterLinkStub = {
  props: ['to'],
  template: '<a :data-to="String(to)"><slot /></a>',
}

const sourceProject = portfolioProjects.find((project) => project.slug === 'pet-toy-store')
const availableProject = {
  ...sourceProject,
  front: {
    available: true,
    entryPath: '/demos/pet-toy-store/front/',
    resetSupported: true,
  },
  admin: {
    available: true,
    entryPath: '/demos/pet-toy-store/admin/',
    resetSupported: true,
  },
}

const wrappers = []

async function signalPreviewReady(wrapper, overrides = {}) {
  const iframe = wrapper.find('iframe').element
  const src = new URL(iframe.getAttribute('src'), 'http://localhost')
  const data = createPreviewReady({
    projectSlug: 'pet-toy-store',
    side: src.pathname.includes('/admin/') ? 'admin' : 'front',
    requestId: src.searchParams.get('previewRequest'),
    ...overrides,
  })
  const event = new MessageEvent('message', { data })
  Object.defineProperty(event, 'source', { configurable: true, value: iframe.contentWindow })
  window.dispatchEvent(event)
  await nextTick()
}

function mountPreview(project = availableProject, options = {}) {
  const wrapper = mount(DemoPreview, {
    props: {
      project,
      initialSide: options.initialSide ?? 'front',
      autoStart: options.autoStart ?? false,
    },
    global: {
      stubs: { RouterLink: RouterLinkStub },
    },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => null,
  })
  while (wrappers.length) {
    wrappers.pop().unmount()
  }
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('demo preview host', () => {
  it('does not create an iframe before the visitor requests it', async () => {
    const wrapper = mountPreview()
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.text()).toContain('演示应用会在你确认后按需加载')

    await wrapper.find('.primary-button').trigger('click')
    const iframe = wrapper.find('iframe')
    expect(iframe.exists()).toBe(true)
    expect(iframe.attributes('src')).toContain('/demos/pet-toy-store/front/')

    wrapper.unmount()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('mounts only one iframe while switching sides', async () => {
    const wrapper = mountPreview(availableProject, { autoStart: true })
    await nextTick()
    await signalPreviewReady(wrapper)
    expect(wrapper.findAll('iframe')).toHaveLength(1)

    await wrapper.findAll('.side-switcher button')[1].trigger('click')
    expect(wrapper.findAll('iframe')).toHaveLength(1)
    expect(wrapper.find('iframe').attributes('src')).toContain('/demos/pet-toy-store/admin/')
  })

  it('mounts the active demo on a fixed logical 2560x1440 canvas', async () => {
    const wrapper = mountPreview(availableProject, { autoStart: true })
    await nextTick()

    const iframe = wrapper.find('iframe')
    const canvas = wrapper.find('.preview-canvas')
    expect(iframe.attributes('width')).toBe('2560')
    expect(iframe.attributes('height')).toBe('1440')
    expect(canvas.attributes('data-logical-width')).toBe('2560')
    expect(canvas.attributes('data-logical-height')).toBe('1440')
    expect(canvas.attributes('style')).toContain('--preview-scale: 1')
    expect(wrapper.find('.preview-project-cover').attributes('data-project-visual')).toBe('cover')
    expect(wrapper.find('.preview-project-cover').attributes('data-project-slug')).toBe(
      'pet-toy-store',
    )
  })

  it('never assigns a source to an unavailable side', async () => {
    const wrapper = mountPreview(
      portfolioProjects.find((project) => project.slug === 'travel-gear-store'),
    )

    await wrapper.findAll('.side-switcher button')[1].trigger('click')
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.text()).toContain('管理端演示暂未开放')
  })

  it('shows loading and recoverable runtime failure states', async () => {
    const wrapper = mountPreview(availableProject, { autoStart: true })
    await nextTick()
    expect(wrapper.text()).toContain('正在加载演示')

    await wrapper.find('iframe').trigger('error')
    expect(wrapper.text()).toContain('演示运行失败')
    expect(wrapper.text()).toContain('重新加载')
    expect(wrapper.text()).toContain('返回项目详情')

    await wrapper.find('.failure-actions .primary-button').trigger('click')
    expect(wrapper.text()).toContain('正在加载演示')
  })

  it('requires matching readiness and keeps a missing first frame recoverable', async () => {
    vi.useFakeTimers()
    const wrapper = mountPreview(availableProject, { autoStart: true })
    await nextTick()

    await wrapper.find('iframe').trigger('load')
    expect(wrapper.text()).toContain('正在加载演示')

    await signalPreviewReady(wrapper, { requestId: 'stale-request' })
    expect(wrapper.text()).toContain('正在加载演示')

    await signalPreviewReady(wrapper)
    expect(wrapper.text()).not.toContain('正在加载演示')
    expect(wrapper.find('.preview-overlay').exists()).toBe(false)

    await wrapper.findAll('.side-switcher button')[1].trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('正在加载演示')
    vi.advanceTimersByTime(10_000)
    await nextTick()
    expect(wrapper.text()).toContain('演示运行失败')
    expect(wrapper.text()).toContain('重新加载')
  })

  it('omits reset for unsupported demos and shows the assistive reason', () => {
    const project = {
      ...availableProject,
      front: { ...availableProject.front, resetSupported: false },
    }
    const wrapper = mountPreview(project)

    expect(wrapper.text()).toContain('当前演示不支持重置')
    expect(wrapper.findAll('.toolbar-button').map((button) => button.text())).not.toContain(
      '重置数据',
    )
  })

  it('preserves side context while entering and exiting fullscreen', async () => {
    let fullscreenElement = null
    const requestFullscreen = vi.fn(async function () {
      fullscreenElement = this
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    const exitFullscreen = vi.fn(async () => {
      fullscreenElement = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })

    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
      configurable: true,
      value: requestFullscreen,
    })
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: exitFullscreen,
    })
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fullscreenElement,
    })

    const wrapper = mountPreview(availableProject, {
      initialSide: 'admin',
      autoStart: true,
    })
    await nextTick()
    const fullscreenButton = wrapper
      .findAll('.toolbar-button')
      .find((button) => button.text().includes('全屏预览'))
    await fullscreenButton.trigger('click')
    await flushPromises()
    expect(requestFullscreen).toHaveBeenCalledOnce()
    const previewStage = wrapper.find('.preview-stage').element
    expect(requestFullscreen.mock.contexts[0]).toBe(previewStage)
    expect(fullscreenElement).toBe(previewStage)
    expect(fullscreenElement).not.toBe(wrapper.find('.preview-page').element)
    expect(fullscreenElement).not.toBe(document.documentElement)
    expect(wrapper.text()).toContain('退出全屏')
    const fullscreenControls = wrapper.findAll(
      '.preview-fullscreen-controls .fullscreen-control-button',
    )
    expect(fullscreenControls).toHaveLength(2)
    expect(fullscreenControls.map((button) => button.text())).toEqual(['重置数据', '退出全屏'])
    expect(previewStage.contains(fullscreenControls[1].element)).toBe(true)

    await fullscreenControls[1].trigger('click')
    await flushPromises()
    expect(exitFullscreen).toHaveBeenCalledOnce()
    expect(wrapper.text()).toContain('全屏预览')
    expect(wrapper.find('iframe').attributes('src')).toContain('/admin/')
  })

  it('uses Escape to exit fullscreen without changing preview context', async () => {
    const wrapper = mountPreview(availableProject, {
      initialSide: 'admin',
      autoStart: true,
    })
    await nextTick()
    const previewStage = wrapper.find('.preview-stage').element
    const exitFullscreen = vi.fn(async () => {})
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => previewStage,
    })
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: exitFullscreen,
    })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()

    expect(exitFullscreen).toHaveBeenCalledOnce()
    expect(wrapper.find('iframe').attributes('src')).toContain('/admin/')
  })
})
