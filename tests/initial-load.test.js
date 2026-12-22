import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { JSDOM } from 'jsdom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  collectVisibleInitialImages,
  coordinateInitialDestination,
  waitForImageSettled,
  waitForVisibleInitialImages,
} from '../apps/portfolio/src/utils/initialLoad.js'
import { injectPortfolioInitialShell } from '../tools/portfolio-initial-shell.mjs'

const portfolioSource = readFileSync(resolve(process.cwd(), 'apps/portfolio/index.html'), 'utf8')
const portfolioHtml = injectPortfolioInitialShell(portfolioSource)

function savedCatalogHistory(catalog) {
  return {
    portfolioEntry: {
      version: 2,
      entryId: 'initial-load-entry',
      documentId: 'initial-load-document',
      route: { name: 'projects' },
      predecessor: null,
      scrollY: 0,
      focus: null,
      catalog: {
        version: 3,
        search: '',
        presence: [],
        businessCategoryId: '',
        businessSubcategoryId: '',
        scrollY: 0,
        sourceSlug: '',
        sourceViewport: { width: 0, height: 0 },
        hasEnteredCatalog: true,
        ...catalog,
      },
    },
  }
}

function savedLegacyCatalogHistory(catalog) {
  return {
    portfolioEntry: {
      version: 2,
      entryId: 'legacy-initial-load-entry',
      documentId: 'initial-load-document',
      route: { name: 'projects' },
      predecessor: null,
      scrollY: 0,
      focus: null,
      catalog: {
        version: 2,
        search: '宠物',
        businessType: '宠物零售',
        framework: 'Vue 3',
        previewSide: 'both',
        scrollY: 0,
        sourceSlug: '',
        sourceViewport: { width: 0, height: 0 },
        hasEnteredCatalog: true,
        ...catalog,
      },
    },
  }
}

function parseInitialLoadHtml({
  overrides = {},
  reducedMotion = false,
  animate = true,
  navigationElapsed = 0,
  historyState = null,
} = {}) {
  let html = portfolioHtml
    .replace('<script type="module" src="/src/main.js"></script>', '')
    .replace(/data-show-after="\d+"/, `data-show-after="${overrides.showAfter ?? 150}"`)
    .replace(/data-slow-after="\d+"/, `data-slow-after="${overrides.slowAfter ?? 6000}"`)
    .replace(
      /data-recovery-after="\d+"/,
      `data-recovery-after="${overrides.recoveryAfter ?? 12000}"`,
    )

  return new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'http://127.0.0.1/projects',
    beforeParse(window) {
      window.setTimeout = (...args) => globalThis.setTimeout(...args)
      window.clearTimeout = (...args) => globalThis.clearTimeout(...args)
      Object.defineProperty(window, 'performance', {
        configurable: true,
        value: { now: () => navigationElapsed },
      })
      if (historyState) {
        window.history.replaceState(historyState, '', window.location.href)
      }
      window.matchMedia = () => ({
        matches: reducedMotion,
        addEventListener() {},
        removeEventListener() {},
      })
      if (typeof animate === 'function') {
        window.Element.prototype.animate = function (frames, options) {
          return animate.call(this, frames, options, window)
        }
      } else if (animate) {
        window.Element.prototype.animate = () => ({
          finished: Promise.resolve(),
          cancel() {},
        })
      }
    },
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('portfolio initial load document', () => {
  it('keeps the static rail and loading surface inline before the application module', () => {
    const railIndex = portfolioSource.indexOf('id="portfolio-initial-rail"')
    const loaderIndex = portfolioHtml.indexOf('id="portfolio-load-screen"')
    const moduleIndex = portfolioHtml.indexOf('<script type="module" src="/src/main.js"')

    expect(railIndex).toBeGreaterThan(-1)
    expect(loaderIndex).toBeGreaterThan(-1)
    expect(railIndex).toBeLessThan(loaderIndex)
    expect(moduleIndex).toBeGreaterThan(loaderIndex)
    expect(portfolioHtml).toContain('data-show-after="150"')
    expect(portfolioHtml).toContain('data-slow-after="6000"')
    expect(portfolioHtml).toContain('data-recovery-after="12000"')
    expect(portfolioHtml).not.toMatch(/<link[^>]+rel=["']stylesheet["']/i)
    expect(portfolioSource).not.toContain('Hi-NMY')
    expect(portfolioSource).toContain('__PORTFOLIO_AUTHOR_ACCOUNT__')
    expect(portfolioHtml).not.toMatch(/__PORTFOLIO_[A-Z0-9_]+__/)
    expect(portfolioHtml).toMatch(/<img\b[^>]+src="\/?assets\/images\/author\//i)
    expect(portfolioHtml.match(/<img\b/gi)).toHaveLength(1)
    expect(portfolioHtml).toContain('作品索引')
    expect(portfolioHtml).toContain('载入界面资源')
    expect(portfolioHtml).toContain('恢复作品索引')
    expect(portfolioHtml).toContain('准备就绪')
    expect(portfolioHtml).not.toContain('load-brand-field')
    expect(portfolioHtml).toContain('class="control-rail portfolio-initial-rail"')
    expect(portfolioHtml).toMatch(
      /id="portfolio-initial-rail"[\s\S]*?aria-hidden="true"[\s\S]*?\binert\b/,
    )
  })

  it('renders the complete inert catalog rail from the injected manifests', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({ overrides: { showAfter: 5000 } })
    const { document } = dom.window
    const rail = document.getElementById('portfolio-initial-rail')
    const loader = document.getElementById('portfolio-load-screen')

    expect(rail.hasAttribute('inert')).toBe(true)
    expect(rail.getAttribute('aria-hidden')).toBe('true')
    expect(rail.querySelector('.author-entry img').getAttribute('src')).toBe(
      '/assets/images/author/avatar.png',
    )
    expect(rail.querySelector('.author-entry-copy strong').textContent).toBe('niuniubumadaima')
    expect(rail.querySelector('.author-entry-copy small').textContent).toBe('项目作者 / 独立开发')
    expect(rail.querySelector('input[type="search"]')).not.toBeNull()
    expect(rail.querySelectorAll('.rail-select-shell select')).toHaveLength(2)
    expect(rail.querySelectorAll('[data-presence-option]')).toHaveLength(3)
    expect(
      [...rail.querySelectorAll('[data-presence-option]')].map((option) => option.textContent),
    ).toEqual(['C端', '管理后台', '小程序'])
    expect(rail.querySelector('[name="framework"]')).toBeNull()
    expect(rail.querySelector('.side-filter')).toBeNull()
    expect(rail.querySelector('[data-presence-option="front"] .existence-check')).not.toBeNull()
    expect(rail.querySelector('.rail-note p').textContent).toContain('所有项目都有真实后端实现')
    expect(rail.querySelector('.rail-simulation-note').textContent).toBe(
      '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
    )
    expect(
      [...rail.querySelectorAll('.inquiry-entry')].map((element) => element.textContent.trim()),
    ).toEqual(['若没有你中意的项目，请点击 说出需求', '对项目有疑问？想咨询？，请点击联系我'])
    expect(rail.querySelectorAll('.rail-bottom button')).toHaveLength(0)
    expect(loader.parentElement.id).toBe('portfolio-initial-shell')
    expect(loader.parentElement.contains(rail)).toBe(true)
    expect(loader.classList.contains('is-visible')).toBe(false)
    dom.window.close()
  })

  it('synchronizes the inert rail from real saved catalog filters before ready', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 5000 },
      historyState: savedCatalogHistory({
        search: '宠物',
        presence: ['front', 'admin'],
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'pet-retail',
      }),
    })
    const rail = dom.window.document.getElementById('portfolio-initial-rail')
    const selects = rail.querySelectorAll('.rail-select-shell select')

    expect(rail.querySelector('input[type="search"]').value).toBe('宠物')
    expect(selects[0].value).toBe('commerce')
    expect(selects[1].value).toBe('pet-retail')
    expect(
      [...rail.querySelectorAll('[data-presence-option][aria-pressed="true"]')].map(
        (option) => option.dataset.presenceOption,
      ),
    ).toEqual(['front', 'admin'])
    expect(rail.querySelector('.result-summary').textContent).toBe('显示 1 个项目')
    expect(rail.querySelector('.rail-clear-button').disabled).toBe(false)
    expect(rail.hasAttribute('inert')).toBe(true)
    dom.window.close()
  })

  it('migrates a legacy snapshot to neutral new filters while preserving validated search', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 5000 },
      historyState: savedLegacyCatalogHistory({}),
    })
    const rail = dom.window.document.getElementById('portfolio-initial-rail')
    const selects = rail.querySelectorAll('.rail-select-shell select')

    expect(rail.querySelector('input[type="search"]').value).toBe('宠物')
    expect([...selects].map((select) => select.value)).toEqual(['', ''])
    expect(rail.querySelectorAll('[data-presence-option][aria-pressed="true"]')).toHaveLength(0)
    expect(rail.querySelector('.result-summary').textContent).toBe('显示 1 个项目')
    expect(rail.textContent).not.toContain('Vue 3')
    dom.window.close()
  })

  it('uses selected-side set inclusion when synchronizing the inert initial rail', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 5000 },
      historyState: savedCatalogHistory({
        presence: ['front', 'admin', 'miniProgram'],
      }),
    })
    const rail = dom.window.document.getElementById('portfolio-initial-rail')

    expect(
      [...rail.querySelectorAll('[data-presence-option][aria-pressed="true"]')].map(
        (option) => option.dataset.presenceOption,
      ),
    ).toEqual(['front', 'admin', 'miniProgram'])
    expect(rail.querySelector('.result-summary').textContent).toBe('显示 0 个项目')
    expect(rail.querySelector('.rail-clear-button').disabled).toBe(false)
    dom.window.close()
  })

  it('ignores malformed catalog history instead of showing different rail data', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 5000 },
      historyState: savedCatalogHistory({
        search: '宠物',
        presence: 'invalid',
        businessCategoryId: 'commerce',
        businessSubcategoryId: 'pet-retail',
      }),
    })
    const rail = dom.window.document.getElementById('portfolio-initial-rail')

    expect(rail.querySelector('input[type="search"]').value).toBe('')
    expect(rail.querySelectorAll('.rail-select-shell select')[0].value).toBe('')
    expect(rail.querySelector('.result-summary').textContent).toBe('共 9 个项目')
    expect(rail.querySelector('.rail-clear-button').disabled).toBe(true)
    dom.window.close()
  })

  it('does not show or retain the screen when the document becomes ready early', async () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({ overrides: { showAfter: 150 } })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    const loader = document.getElementById('portfolio-load-screen')

    expect(controller.snapshot()).toMatchObject({ shown: false, ended: false })
    vi.advanceTimersByTime(100)
    expect(loader.classList.contains('is-visible')).toBe(false)

    await controller.ready()
    expect(loader.isConnected).toBe(false)
    expect(document.documentElement.hasAttribute('data-portfolio-booting')).toBe(false)
    expect(document.getElementById('app').hasAttribute('inert')).toBe(false)

    dom.window.close()
  })

  it('shows once after the threshold and keeps real stages monotonic', async () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({ overrides: { showAfter: 150 } })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    const loader = document.getElementById('portfolio-load-screen')

    vi.advanceTimersByTime(149)
    expect(loader.classList.contains('is-visible')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(loader.classList.contains('is-visible')).toBe(true)
    expect(loader.dataset.phase).toBe('shown')
    expect(loader.getAttribute('aria-hidden')).toBeNull()
    expect(loader.hasAttribute('inert')).toBe(false)

    controller.stage('catalog')
    controller.stage('catalog')
    controller.stage('resources')
    expect(loader.dataset.stage).toBe('catalog')
    expect(loader.querySelector('[role="status"]').textContent).toBe('恢复作品索引')

    controller.stage('ready')
    controller.stage('catalog')
    expect(loader.dataset.stage).toBe('ready')
    expect(loader.querySelector('[role="status"]').textContent).toBe('准备就绪')
    expect(controller.snapshot()).toMatchObject({ shown: true, stage: 'ready' })
    dom.window.close()
  })

  it('announces slow and recovery states without cancelling a later ready result', async () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 150, slowAfter: 600, recoveryAfter: 1200 },
    })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    const status = document.getElementById('portfolio-load-screen').querySelector('[role="status"]')
    const reload = document.getElementById('portfolio-load-reload')

    vi.advanceTimersByTime(599)
    expect(status.textContent).toBe('载入界面资源')
    expect(reload.hidden).toBe(true)
    vi.advanceTimersByTime(1)
    expect(status.textContent).toBe('网络较慢，仍在准备页面。')
    expect(reload.hidden).toBe(true)
    vi.advanceTimersByTime(600)
    expect(status.textContent).toBe('加载时间较长，可重新加载。')
    expect(reload.hidden).toBe(false)
    expect(document.activeElement).toBe(document.body)

    await controller.ready()
    expect(document.getElementById('portfolio-load-screen')).toBeNull()
    expect(document.documentElement.hasAttribute('data-portfolio-booting')).toBe(false)
    expect(document.getElementById('app').hasAttribute('inert')).toBe(false)
    expect(controller.snapshot()).toMatchObject({
      ended: true,
      phase: 'done',
      shellReleased: true,
    })

    controller.stage('catalog')
    expect(controller.snapshot().stage).toBe('ready')
    dom.window.close()
  })

  it('uses elapsed document navigation time when the inline script runs late', () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      navigationElapsed: 6500,
      overrides: { showAfter: 150, slowAfter: 6000, recoveryAfter: 12000 },
    })
    const loader = dom.window.document.getElementById('portfolio-load-screen')

    expect(loader.classList.contains('is-visible')).toBe(true)
    expect(loader.classList.contains('is-slow')).toBe(true)
    expect(loader.querySelector('[role="status"]').textContent).toBe('网络较慢，仍在准备页面。')
    expect(dom.window.document.getElementById('portfolio-load-reload').hidden).toBe(true)
    dom.window.close()
  })

  it('starts a fresh document lifecycle after reload', () => {
    vi.useFakeTimers()
    const first = parseInitialLoadHtml()
    vi.advanceTimersByTime(150)
    expect(first.window.__VCW_INITIAL_LOAD__.snapshot().shown).toBe(true)
    first.window.close()

    vi.useFakeTimers()
    const reloaded = parseInitialLoadHtml()
    expect(reloaded.window.__VCW_INITIAL_LOAD__.snapshot()).toMatchObject({
      phase: 'pending',
      shown: false,
      slow: false,
      recovery: false,
      ended: false,
    })
    expect(reloaded.window.document.documentElement.dataset.portfolioInitialLoad).toBe('pending')
    reloaded.window.close()
  })

  it('runs queued destination focus only after the shell becomes available', async () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({ overrides: { showAfter: 150 } })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    const app = document.getElementById('app')
    vi.advanceTimersByTime(150)
    const focus = vi.fn(() => {
      expect(document.documentElement.hasAttribute('data-portfolio-booting')).toBe(false)
      expect(app.hasAttribute('inert')).toBe(false)
      expect(app.getAttribute('aria-hidden')).toBeNull()
    })

    expect(controller.deferFocus(focus)).toBe(true)
    await controller.ready()

    expect(focus).toHaveBeenCalledOnce()
    expect(controller.deferFocus(focus)).toBe(false)
    dom.window.close()
  })

  it('moves focus out of the recovery action before removing the screen', async () => {
    vi.useFakeTimers()
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 150, slowAfter: 6000, recoveryAfter: 150 },
    })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    const app = document.getElementById('app')
    app.innerHTML = '<main><a id="destination-action" href="#destination">继续浏览</a></main>'
    vi.advanceTimersByTime(150)
    const reload = document.getElementById('portfolio-load-reload')
    reload.focus()
    expect(document.activeElement).toBe(reload)

    await controller.ready()

    expect(document.activeElement?.id).toBe('destination-action')
    expect(document.getElementById('portfolio-load-screen')).toBeNull()
    dom.window.close()
  })

  it('uses one clip-only exit and waits for its finished result', async () => {
    vi.useFakeTimers()
    const animations = []
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 150 },
      animate(frames, options, ownerWindow) {
        animations.push({
          frames,
          options,
          opacity: ownerWindow.document.getElementById('portfolio-load-screen').style.opacity,
          transition: ownerWindow.document.getElementById('portfolio-load-screen').style.transition,
        })
        return {
          finished: Promise.resolve(),
          cancel() {},
        }
      },
    })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    vi.advanceTimersByTime(150)

    await controller.ready()

    expect(animations).toHaveLength(1)
    expect(animations[0].frames).toEqual([
      { clipPath: 'inset(0 0 0 0)' },
      { clipPath: 'inset(0 0 0 100%)' },
    ])
    expect(animations[0].options).toMatchObject({
      duration: 220,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    })
    expect(animations[0].opacity).toBe('1')
    expect(animations[0].transition).toBe('none')
    expect(JSON.stringify(animations[0].frames)).not.toMatch(
      /opacity|width|height|top|left|scale|translate|transform/i,
    )
    expect(document.getElementById('portfolio-load-screen')).toBeNull()
    dom.window.close()
  })

  it('cleans immediately when animations are unavailable or rejected', async () => {
    vi.useFakeTimers()
    const unavailable = parseInitialLoadHtml({
      overrides: { showAfter: 150 },
      animate: false,
    })
    vi.advanceTimersByTime(150)
    await unavailable.window.__VCW_INITIAL_LOAD__.ready()
    expect(unavailable.window.document.getElementById('portfolio-load-screen')).toBeNull()
    unavailable.window.close()

    vi.useFakeTimers()
    const rejected = parseInitialLoadHtml({
      overrides: { showAfter: 150 },
      animate() {
        return {
          finished: Promise.reject(new Error('animation canceled')),
          cancel() {},
        }
      },
    })
    vi.advanceTimersByTime(150)
    await rejected.window.__VCW_INITIAL_LOAD__.ready()
    expect(rejected.window.document.getElementById('portfolio-load-screen')).toBeNull()
    expect(rejected.window.document.getElementById('app').hasAttribute('inert')).toBe(false)
    rejected.window.close()
  })

  it('accepts repeated ready calls only once and ignores work after cleanup', async () => {
    vi.useFakeTimers()
    let activationCount = 0
    let animationCalls = 0
    const dom = parseInitialLoadHtml({
      overrides: { showAfter: 150, slowAfter: 600, recoveryAfter: 1200 },
      animate() {
        animationCalls += 1
        return {
          finished: Promise.resolve(),
          cancel() {},
        }
      },
    })
    const { document, __VCW_INITIAL_LOAD__: controller } = dom.window
    vi.advanceTimersByTime(150)
    controller.deferReveal(() => {
      activationCount += 1
    })

    const firstReady = controller.ready()
    const secondReady = controller.ready()
    await Promise.all([firstReady, secondReady])
    vi.advanceTimersByTime(5000)

    expect(activationCount).toBe(1)
    expect(animationCalls).toBe(1)
    expect(document.getElementById('portfolio-load-screen')).toBeNull()
    expect(document.documentElement.hasAttribute('data-portfolio-initial-load')).toBe(false)
    expect(dom.window.__VCW_INITIAL_LOAD__).toBeUndefined()
    controller.stage('catalog')
    expect(controller.snapshot()).toMatchObject({
      ended: true,
      phase: 'done',
      stage: 'ready',
    })
    dom.window.close()
  })
})

function createRouterDouble(initialRoute) {
  let route = initialRoute
  let afterEachHandler
  const removeAfterEach = vi.fn()
  return {
    currentRoute: {
      get value() {
        return route
      },
    },
    isReady: vi.fn(() => Promise.resolve()),
    afterEach: vi.fn((handler) => {
      afterEachHandler = handler
      return removeAfterEach
    }),
    replace(nextRoute) {
      route = nextRoute
      afterEachHandler?.()
    },
    removeAfterEach,
  }
}

describe('initial destination coordination', () => {
  it('reports ready only after route, mount, DOM tick, and a presentable frame', async () => {
    const order = []
    const router = createRouterDouble({ name: 'projects', fullPath: '/projects' })
    router.isReady.mockImplementation(async () => {
      order.push('router-ready')
    })
    const controller = {
      isActive: () => true,
      ready: vi.fn((details) => {
        order.push(`report:${details.destination}`)
      }),
    }
    const mount = vi.fn(() => {
      order.push('mount')
    })
    const nextTickFn = vi.fn(async () => {
      order.push('dom-tick')
    })
    const waitForFrame = vi.fn(async () => {
      order.push('frame')
    })
    const waitForImages = vi.fn(async () => {
      order.push('images')
    })

    await coordinateInitialDestination({
      router,
      mount,
      root: () => ({}),
      controller,
      nextTickFn,
      waitForFrame,
      waitForImages,
    })

    expect(order).toEqual([
      'router-ready',
      'mount',
      'dom-tick',
      'frame',
      'images',
      'report:projects',
    ])
    expect(controller.ready).toHaveBeenCalledOnce()
    expect(router.removeAfterEach).toHaveBeenCalledOnce()
  })

  it('aborts a superseded destination and releases only the latest route', async () => {
    const router = createRouterDouble({ name: 'projects', fullPath: '/projects' })
    const controller = {
      isActive: () => true,
      ready: vi.fn(),
    }
    const abortedRoutes = []
    let calls = 0
    const waitForImages = vi.fn(({ route, signal }) => {
      calls += 1
      if (calls > 1) {
        return Promise.resolve()
      }
      return new Promise((resolve) => {
        signal.addEventListener(
          'abort',
          () => {
            abortedRoutes.push(route.fullPath)
            resolve()
          },
          { once: true },
        )
        queueMicrotask(() => {
          router.replace({ name: 'project', fullPath: '/projects/pet-toy-store' })
        })
      })
    })

    await coordinateInitialDestination({
      router,
      mount: () => {},
      root: () => ({}),
      controller,
      nextTickFn: async () => {},
      waitForFrame: async () => {},
      waitForImages,
    })

    expect(abortedRoutes).toEqual(['/projects'])
    expect(waitForImages).toHaveBeenCalledTimes(2)
    expect(waitForImages.mock.calls[1][0].route.fullPath).toBe('/projects/pet-toy-store')
    expect(controller.ready).toHaveBeenCalledOnce()
    expect(controller.ready).toHaveBeenCalledWith({ destination: 'project' })
  })
})

function imageWithGeometry(document, { rect, style = {} } = {}) {
  const image = document.createElement('img')
  image.getBoundingClientRect = () => ({
    x: rect.left,
    y: rect.top,
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.right - rect.left,
    height: rect.bottom - rect.top,
    toJSON() {
      return rect
    },
  })
  Object.assign(image.style, style)
  return image
}

function rectGetter(rect) {
  return () => ({
    x: rect.left,
    y: rect.top,
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.right - rect.left,
    height: rect.bottom - rect.top,
    toJSON() {
      return rect
    },
  })
}

describe('visible initial image barrier', () => {
  it('collects only visible images in the main destination', () => {
    const document = new JSDOM(
      `<!doctype html><html data-portfolio-booting><body><div id="root">
        <aside><img id="outside-main"></aside>
        <main>
          <img id="partial">
          <img id="hidden">
          <img id="below">
        </main>
      </div></body></html>`,
      { url: 'http://127.0.0.1/projects' },
    ).window.document
    const root = document.getElementById('root')
    const partial = document.getElementById('partial')
    const hidden = document.getElementById('hidden')
    const below = document.getElementById('below')
    partial.getBoundingClientRect = rectGetter({
      left: 20,
      top: 700,
      right: 320,
      bottom: 915,
    })
    hidden.getBoundingClientRect = rectGetter({
      left: 20,
      top: 20,
      right: 320,
      bottom: 220,
    })
    hidden.style.display = 'none'
    below.getBoundingClientRect = rectGetter({
      left: 20,
      top: 801,
      right: 320,
      bottom: 1000,
    })

    const images = collectVisibleInitialImages(root, {
      viewport: { width: 390, height: 800 },
      documentElement: document.documentElement,
    })
    expect(images).toEqual([partial])
    expect(document.documentElement.hasAttribute('data-portfolio-booting')).toBe(true)
  })

  it('settles decoded, loaded, failed, missing, and aborted images without hanging', async () => {
    const document = new JSDOM('<!doctype html><body></body>').window.document
    const completeImage = imageWithGeometry(document, {
      rect: { left: 0, top: 0, right: 1, bottom: 1 },
    })
    completeImage.src = '/complete.png'
    Object.defineProperties(completeImage, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 640 },
      decode: { configurable: true, value: vi.fn(() => Promise.resolve()) },
    })
    await expect(waitForImageSettled(completeImage)).resolves.toBe(true)
    expect(completeImage.decode).toHaveBeenCalledOnce()

    const failedDecode = imageWithGeometry(document, {
      rect: { left: 0, top: 0, right: 1, bottom: 1 },
    })
    failedDecode.src = '/decode-error.png'
    Object.defineProperties(failedDecode, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 320 },
      decode: { configurable: true, value: vi.fn(() => Promise.reject(new Error('decode'))) },
    })
    await expect(waitForImageSettled(failedDecode)).resolves.toBe(true)

    const broken = imageWithGeometry(document, {
      rect: { left: 0, top: 0, right: 1, bottom: 1 },
    })
    broken.src = '/broken.png'
    Object.defineProperties(broken, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 0 },
    })
    await expect(waitForImageSettled(broken)).resolves.toBe(true)

    const pending = imageWithGeometry(document, {
      rect: { left: 0, top: 0, right: 1, bottom: 1 },
    })
    pending.src = '/pending.png'
    Object.defineProperties(pending, {
      complete: { configurable: true, value: false },
      naturalWidth: { configurable: true, value: 0 },
      decode: { configurable: true, value: vi.fn(() => Promise.resolve()) },
    })
    const pendingResult = waitForImageSettled(pending)
    pending.dispatchEvent(new Event('error'))
    await expect(pendingResult).resolves.toBe(true)
    expect(pending.decode).not.toHaveBeenCalled()

    const controller = new AbortController()
    const abortedResult = waitForImageSettled(pending, { signal: controller.signal })
    controller.abort()
    await expect(abortedResult).resolves.toBe(false)
  })

  it('waits for every visible image and aborts superseded decode work', async () => {
    const dom = new JSDOM(
      '<!doctype html><html data-portfolio-booting><body><div id="root"><main><img id="one"><img id="two"></main></div></body></html>',
      { url: 'http://127.0.0.1/projects' },
    )
    const { document } = dom.window
    const images = [...document.querySelectorAll('img')]
    for (const image of images) {
      Object.defineProperties(image, {
        getBoundingClientRect: {
          configurable: true,
          value: () => ({
            left: 0,
            top: 0,
            right: 100,
            bottom: 100,
            width: 100,
            height: 100,
          }),
        },
        complete: { configurable: true, value: true },
        naturalWidth: { configurable: true, value: 100 },
      })
      image.src = `/${image.id}.png`
    }
    let resolveDecode
    const pendingDecode = new Promise((resolve) => {
      resolveDecode = resolve
    })
    images[0].decode = vi.fn(() => pendingDecode)
    images[1].decode = vi.fn(() => Promise.resolve())

    const controller = new AbortController()
    const waiting = waitForVisibleInitialImages({
      root: document.getElementById('root'),
      signal: controller.signal,
      viewport: { width: 390, height: 844 },
      documentElement: document.documentElement,
    })
    expect(images.every((image) => image.decode.mock.calls.length === 1)).toBe(true)
    controller.abort()
    await expect(waiting).resolves.toBe(2)
    resolveDecode()
    dom.window.close()
  })
})
