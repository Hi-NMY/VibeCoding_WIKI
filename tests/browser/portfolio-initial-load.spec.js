import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { expect, test } from '@playwright/test'

const qaDirectory = join(process.cwd(), '.oil-ui', 'qa', 'portfolio-initial-load')
const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

function ensureQaDirectory() {
  mkdirSync(qaDirectory, { recursive: true })
}

function expectPixelGeometry(
  actual,
  expected,
  keys = ['left', 'top', 'right', 'bottom', 'width', 'height'],
  label = 'geometry',
) {
  for (const key of keys) {
    expect(
      Math.abs(actual[key] - expected[key]),
      `${label}.${key}: actual ${actual[key]}, expected ${expected[key]}`,
    ).toBeLessThanOrEqual(0.51)
  }
}

function isMainModule(url) {
  const pathname = new URL(url).pathname
  return pathname === '/src/main.js' || /\/assets\/index-[^/]+\.js$/.test(pathname)
}

async function recordLoadScreenVisibility(page) {
  await page.addInitScript(() => {
    const probe = { visible: false }
    Object.defineProperty(window, '__portfolioLoadScreenProbe', { value: probe })
    const inspect = () => {
      if (document.getElementById('portfolio-load-screen')?.classList.contains('is-visible')) {
        probe.visible = true
      }
    }
    new MutationObserver(inspect).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class'],
    })
    inspect()
  })
}

async function recordLoadStages(page) {
  await page.addInitScript(() => {
    const stages = []
    window.__portfolioLoadStages = stages
    const record = () => {
      const loader = document.getElementById('portfolio-load-screen')
      if (!loader) {
        return
      }
      const stage = loader.dataset.stage
      if (stage && stages.at(-1) !== stage) {
        stages.push(stage)
      }
    }
    new MutationObserver(record).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-stage'],
    })
    record()
  })
}

async function recordRailTakeover(page) {
  await page.addInitScript(() => {
    const probe = {
      staticFrames: [],
      vueFrames: [],
      bothVisibleFrames: 0,
      stopped: false,
    }
    window.__portfolioRailTakeover = probe
    const isVisible = (element) => {
      if (!element) {
        return false
      }
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0
      )
    }
    const read = (element) => {
      const rect = element.getBoundingClientRect()
      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        right: rect.right,
        bottom: rect.bottom,
      }
    }
    const sample = () => {
      if (probe.stopped) {
        return
      }
      const staticRail = document.getElementById('portfolio-initial-rail')
      const vueRail = document.querySelector('.catalog-shell > .control-rail')
      const staticVisible = isVisible(staticRail)
      const vueVisible = isVisible(vueRail)
      if (staticVisible) {
        probe.staticFrames.push(read(staticRail))
      }
      if (vueVisible) {
        probe.vueFrames.push(read(vueRail))
      }
      if (staticVisible && vueVisible) {
        probe.bothVisibleFrames += 1
      }
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
}

async function readRailState(page, selector) {
  return page.locator(selector).evaluate((rail) => {
    const rect = rail.getBoundingClientRect()
    const selects = [...rail.querySelectorAll('.rail-select-shell select')]
    const readBounds = (element) => {
      if (!element) {
        return null
      }
      const bounds = element.getBoundingClientRect()
      return {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        width: bounds.width,
        height: bounds.height,
      }
    }
    const readRect = (selector) => readBounds(rail.querySelector(selector))
    const readTextStyle = (element) => {
      if (!element) {
        return null
      }
      const style = getComputedStyle(element)
      return {
        display: style.display,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        letterSpacing: style.letterSpacing,
        wordSpacing: style.wordSpacing,
        gap: style.gap,
        padding: style.padding,
        borderWidth: style.borderWidth,
        borderRadius: style.borderRadius,
        lineHeight: style.lineHeight,
        whiteSpace: style.whiteSpace,
      }
    }
    return {
      rect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      controls: {
        brand: readRect('.rail-brand'),
        author: readRect('.author-entry'),
        search: readRect('.rail-search-field'),
        business: readBounds(selects[0]?.closest('.rail-field')),
        framework: readBounds(selects[1]?.closest('.rail-field')),
        previewSide: readRect('.side-filter-field'),
        clear: readRect('.rail-clear-button'),
        note: readRect('.rail-note'),
      },
      textStyles: {
        mobileToggle: readTextStyle(rail.querySelector('.mobile-filter-toggle')),
        brand: readTextStyle(rail.querySelector('.rail-brand')),
        author: readTextStyle(rail.querySelector('.author-entry')),
        account: readTextStyle(rail.querySelector('.author-entry-copy strong')),
        role: readTextStyle(rail.querySelector('.author-entry-copy small')),
        searchLabel: readTextStyle(rail.querySelector('.rail-search-heading label')),
        searchInput: readTextStyle(rail.querySelector('.rail-input-shell input')),
        select: readTextStyle(rail.querySelector('.rail-select-shell select')),
        sideOption: readTextStyle(rail.querySelector('.side-option')),
        clear: readTextStyle(rail.querySelector('.rail-clear-button')),
        noteTitle: readTextStyle(rail.querySelector('.rail-note strong')),
        noteCopy: readTextStyle(rail.querySelector('.rail-note p')),
      },
      background: getComputedStyle(rail).backgroundColor,
      account: rail.querySelector('.author-entry-copy strong')?.textContent.trim(),
      role: rail.querySelector('.author-entry-copy small')?.textContent.trim(),
      avatarSrc: rail.querySelector('.author-entry img')?.getAttribute('src'),
      avatarWidth: rail.querySelector('.author-entry img')?.naturalWidth ?? 0,
      searchPlaceholder: rail.querySelector('input[type="search"]')?.placeholder,
      searchValue: rail.querySelector('input[type="search"]')?.value,
      selectedValues: selects.map((select) => select.value),
      selectOptions: selects.map((select) =>
        [...select.options].map((option) => option.textContent.trim()),
      ),
      sideOptions: [...rail.querySelectorAll('.side-option')].map((option) => ({
        label: option.textContent.trim(),
        pressed: option.getAttribute('aria-pressed'),
      })),
      resultSummary: rail.querySelector('.result-summary')?.textContent.trim(),
      noteTitle: rail.querySelector('.rail-note strong')?.textContent.trim(),
      note: rail.querySelector('.rail-note p')?.textContent.trim(),
      scrollWidth: rail.scrollWidth,
      clientWidth: rail.clientWidth,
    }
  })
}

async function holdMainModule(page) {
  let release
  let held = false
  const gate = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script' && isMainModule(route.request().url())) {
      held = true
      await gate
    }
    await route.continue()
  })
  return {
    release,
    wasHeld: () => held,
  }
}

async function pauseLoaderAnimations(page) {
  await page.addInitScript(() => {
    const originalAnimate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = originalAnimate.call(this, frames, options)
      if (this.id === 'portfolio-load-screen') {
        animation.pause()
        window.__portfolioVisualLoaderAnimation = animation
      }
      return animation
    }
  })
}

for (const viewport of viewports) {
  test(`renders the real rail and right-side load screen before the main module at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const consoleMessages = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        consoleMessages.push(`${message.type()}: ${message.text()}`)
      }
    })
    await recordRailTakeover(page)
    let releaseMain
    let heldMain = false
    const mainGate = new Promise((resolve) => {
      releaseMain = resolve
    })
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() === 'script' && isMainModule(route.request().url())) {
        heldMain = true
        await mainGate
      }
      await route.continue()
    })

    await page.goto('/projects', { waitUntil: 'commit' })
    await expect.poll(() => heldMain).toBe(true)
    const initialRail = page.locator('#portfolio-initial-rail')
    const loader = page.locator('#portfolio-load-screen')
    await expect(initialRail).toBeVisible()
    await expect(initialRail).toHaveAttribute('inert', '')
    await expect(initialRail).toHaveAttribute('aria-hidden', 'true')
    await expect(initialRail.locator('.author-entry-copy strong')).toHaveText('Hi-NMY')
    await expect(initialRail.locator('.author-entry-copy small')).toHaveText('项目作者 / 独立开发')
    await expect(initialRail.locator('input[type="search"]')).toHaveAttribute(
      'placeholder',
      '输入项目标题',
    )
    await expect(initialRail.locator('.rail-select-shell select')).toHaveCount(2)
    await expect(initialRail.locator('[data-side-option]')).toHaveCount(4)
    await expect(initialRail.locator('.rail-note p')).toHaveText(
      '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
    )
    await expect(initialRail.locator('.rail-simulation-note')).toHaveText(
      '所有项目均采用模拟支付、模拟物流，如需接入真实API请提出你的需求',
    )
    await expect(initialRail.locator('.inquiry-entry')).toHaveText([
      '若没有你中意的项目，请点击 说出需求',
      '对项目有疑问？想咨询？，请点击联系我',
    ])
    await expect(initialRail.locator('.rail-bottom button')).toHaveCount(0)
    await expect(loader).toHaveClass(/is-visible/)
    await expect(loader).toHaveAttribute('data-stage', 'resources')
    await expect(loader.locator('.load-title')).toHaveText('作品索引')
    await expect(loader.locator('[role="status"]')).toHaveText('载入界面资源')
    await expect(loader.locator('.load-recovery')).toBeHidden()
    await expect(loader).not.toContainText('%')
    await expect(loader).not.toContainText('spinner')
    await expect(
      loader.locator('.spin, .loader, .orb').or(loader.locator('[class*="orb"]')),
    ).toHaveCount(0)
    await expect(loader.locator('.load-stage')).toHaveText([
      /载入界面资源/,
      /恢复作品索引/,
      /准备就绪/,
    ])
    await expect(page.locator('#app')).toHaveAttribute('inert')
    await expect
      .poll(() =>
        initialRail
          .locator('.author-entry img')
          .evaluate((image) => image.complete && image.naturalWidth > 0),
      )
      .toBe(true)
    await expect(loader.locator('.load-brand-field')).toHaveCount(0)
    await expect(page.locator('.portfolio-load-screen')).toHaveCount(1)
    const staticRail = await readRailState(page, '#portfolio-initial-rail')
    const layout = await page.evaluate(() => {
      const rail = document.getElementById('portfolio-initial-rail').getBoundingClientRect()
      const loader = document.getElementById('portfolio-load-screen').getBoundingClientRect()
      const title = document.querySelector('.load-title').getBoundingClientRect()
      const stages = document.querySelector('.load-stages').getBoundingClientRect()
      return {
        rail: {
          left: rail.left,
          top: rail.top,
          right: rail.right,
          bottom: rail.bottom,
          width: rail.width,
          height: rail.height,
        },
        loader: {
          left: loader.left,
          top: loader.top,
          right: loader.right,
          bottom: loader.bottom,
          width: loader.width,
          height: loader.height,
        },
        title: { left: title.left, top: title.top, right: title.right, bottom: title.bottom },
        stages: { left: stages.left, top: stages.top, right: stages.right, bottom: stages.bottom },
        activeOpacity: Number(
          getComputedStyle(document.querySelector('[data-load-stage="resources"]')).opacity,
        ),
        inactiveOpacity: Number(
          getComputedStyle(document.querySelector('[data-load-stage="catalog"]')).opacity,
        ),
        hasInfiniteAnimation: [...document.querySelectorAll('.portfolio-load-screen *')].some(
          (element) => getComputedStyle(element).animationIterationCount === 'infinite',
        ),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth,
      }
    })
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth)
    expect(layout.title.left).toBeGreaterThanOrEqual(0)
    expect(layout.title.right).toBeLessThanOrEqual(viewport.width)
    expect(layout.title.bottom).toBeLessThan(layout.stages.top)
    expect(layout.stages.bottom).toBeLessThanOrEqual(viewport.height)
    expect(layout.activeOpacity).toBeGreaterThan(layout.inactiveOpacity)
    expect(layout.hasInfiniteAnimation).toBe(false)
    expect(staticRail.avatarSrc).toMatch(/\/assets\/images\/author\/hi-nmy-github-avatar\.png$/)
    expect(staticRail.avatarWidth).toBeGreaterThan(0)
    expect(staticRail.scrollWidth).toBeLessThanOrEqual(staticRail.clientWidth)
    const staticDock = await initialRail.locator('.rail-bottom').boundingBox()
    if (viewport.width > 900) {
      expect(layout.rail.left).toBeCloseTo(0, 0)
      expect(layout.rail.top).toBeCloseTo(0, 0)
      expect(layout.rail.height).toBeCloseTo(viewport.height, 0)
      expect(layout.loader.left).toBeCloseTo(layout.rail.right, 0)
      expect(layout.loader.top).toBeCloseTo(0, 0)
      expect(layout.loader.right).toBeCloseTo(viewport.width, 0)
      expect(layout.loader.height).toBeCloseTo(viewport.height, 0)
    } else {
      expect(layout.rail.left).toBeCloseTo(0, 0)
      expect(layout.rail.top).toBeCloseTo(0, 0)
      expect(layout.rail.width).toBeCloseTo(viewport.width, 0)
      expect(layout.loader.left).toBeCloseTo(0, 0)
      expect(layout.loader.top).toBeCloseTo(layout.rail.bottom, 0)
      expect(layout.loader.width).toBeCloseTo(viewport.width, 0)
      expect(layout.loader.bottom).toBeCloseTo(viewport.height, 0)
    }

    releaseMain()
    await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
    await expect(page.locator('#portfolio-initial-rail')).toHaveCount(0)
    await expect(page.locator('.catalog-shell')).toBeVisible()
    await expect(page.locator('#app')).not.toHaveAttribute('inert')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-booting')
    const vueRail = await readRailState(page, '.catalog-shell > .control-rail')
    const vueDock = await page.locator('.catalog-shell .rail-bottom').boundingBox()
    expect(vueDock.x).toBeCloseTo(staticDock.x, 0)
    expect(vueDock.y).toBeCloseTo(staticDock.y, 0)
    expect(vueDock.width).toBeCloseTo(staticDock.width, 0)
    expect(vueDock.height).toBeCloseTo(staticDock.height, 0)
    expect(vueRail).toMatchObject({
      account: staticRail.account,
      role: staticRail.role,
      avatarSrc: staticRail.avatarSrc,
      searchPlaceholder: staticRail.searchPlaceholder,
      selectedValues: staticRail.selectedValues,
      selectOptions: staticRail.selectOptions,
      sideOptions: staticRail.sideOptions,
      resultSummary: staticRail.resultSummary,
      noteTitle: staticRail.noteTitle,
      note: staticRail.note,
      background: staticRail.background,
    })
    expectPixelGeometry(vueRail.rect, staticRail.rect)
    expect(vueRail.textStyles).toEqual(staticRail.textStyles)
    const controlGeometryDrift = []
    for (const [name, staticControl] of Object.entries(staticRail.controls)) {
      expect(staticControl, `${name} static control`).not.toBeNull()
      for (const key of ['left', 'top', 'right', 'bottom', 'width', 'height']) {
        const difference = Math.abs(vueRail.controls[name][key] - staticControl[key])
        if (difference > 0.51) {
          controlGeometryDrift.push({
            control: name,
            key,
            static: staticControl[key],
            vue: vueRail.controls[name][key],
            difference,
          })
        }
      }
    }
    expect(controlGeometryDrift).toEqual([])
    const railTakeover = await page.evaluate(() => {
      window.__portfolioRailTakeover.stopped = true
      return structuredClone(window.__portfolioRailTakeover)
    })
    expect(railTakeover.staticFrames.length).toBeGreaterThan(0)
    expect(railTakeover.vueFrames.length).toBeGreaterThan(0)
    expect(railTakeover.bothVisibleFrames).toBe(0)
    const lastStatic = railTakeover.staticFrames.at(-1)
    const firstVue = railTakeover.vueFrames[0]
    expectPixelGeometry(firstVue, lastStatic, ['left', 'top', 'width', 'height'])
    await expect(page.locator('.control-rail')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      viewport.width,
    )
    expect(consoleMessages).toEqual([])

    await context.close()
  })

  test(`never reveals the load screen when ready precedes its configured threshold at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await recordRailTakeover(page)
    await recordLoadScreenVisibility(page)
    await page.route('**/projects', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        'data-show-after="150"',
        'data-show-after="5000"',
      )
      await route.fulfill({ response, body })
    })

    await page.goto('/projects', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
    await expect(page.locator('#portfolio-initial-rail')).toHaveCount(0)
    await expect(page.locator('.catalog-shell')).toBeVisible()
    expect(await page.evaluate(() => window.__portfolioLoadScreenProbe.visible)).toBe(false)
    const takeover = await page.evaluate(() => {
      window.__portfolioRailTakeover.stopped = true
      return structuredClone(window.__portfolioRailTakeover)
    })
    expect(takeover.staticFrames.length).toBeGreaterThan(0)
    expect(takeover.vueFrames.length).toBeGreaterThan(0)
    expect(takeover.bothVisibleFrames).toBe(0)
    expectPixelGeometry(takeover.vueFrames[0], takeover.staticFrames.at(-1), [
      'left',
      'top',
      'width',
      'height',
    ])
    await expect(page.locator('.control-rail')).toHaveCount(1)
    await context.close()
  })

  test(`keeps recovery focusable and reduced motion opacity-only at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      window.__portfolioLoadScreenAnimations = []
      window.__portfolioCatalogAnimations = []
      const originalAnimate = Element.prototype.animate
      Element.prototype.animate = function (frames, options) {
        if (this.id === 'portfolio-load-screen') {
          window.__portfolioLoadScreenAnimations.push({
            frames: frames.map((frame) => ({ ...frame })),
            options: { ...options },
          })
        }
        return originalAnimate.call(this, frames, options)
      }
      document.addEventListener(
        'animationstart',
        (event) => {
          if (
            event.target instanceof Element &&
            event.target.matches('.project-sample, .control-rail')
          ) {
            window.__portfolioCatalogAnimations.push(event.animationName)
          }
        },
        true,
      )
    })
    const held = await holdMainModule(page)
    await page.route('**/projects', async (route) => {
      const response = await route.fetch()
      const body = (await response.text())
        .replace('data-slow-after="6000"', 'data-slow-after="1000"')
        .replace('data-recovery-after="12000"', 'data-recovery-after="3000"')
      await route.fulfill({ response, body })
    })

    await page.goto('/projects', { waitUntil: 'commit' })
    await expect.poll(() => held.wasHeld()).toBe(true)
    await expect(page.locator('#portfolio-initial-rail')).toBeVisible()
    await expect(page.locator('#portfolio-initial-rail')).toHaveAttribute('inert', '')
    const loader = page.locator('#portfolio-load-screen')
    const status = loader.locator('[role="status"]')
    const reload = loader.locator('.load-recovery')
    await expect(loader).toHaveClass(/is-visible/)
    await expect(loader).not.toHaveAttribute('aria-hidden', 'true')
    await expect(loader).not.toHaveAttribute('inert', '')
    await expect(loader).not.toHaveAttribute('aria-modal', 'true')
    await expect(loader).not.toHaveAttribute('role', 'dialog')
    await expect(status).toHaveAttribute('aria-live', 'polite')
    await expect(status).toHaveAttribute('aria-atomic', 'true')
    await expect(status).toHaveText('网络较慢，仍在准备页面。')
    await expect(reload).toBeHidden()

    await expect(reload).toBeVisible()
    await expect(status).toHaveText('加载时间较长，可重新加载。')
    await expect(reload).not.toBeFocused()
    await page.keyboard.press('Tab')
    await expect(reload).toBeFocused()

    const reduced = await page.evaluate(() => {
      const loader = document.getElementById('portfolio-load-screen')
      const signal = loader.querySelector('.load-signal-segment')
      const stage = loader.querySelector('.load-stage')
      return {
        loaderProperty: getComputedStyle(loader).transitionProperty,
        loaderDuration: getComputedStyle(loader).transitionDuration,
        signalTransition: getComputedStyle(signal).transitionDuration,
        signalTransform: getComputedStyle(signal).transform,
        stageTransition: getComputedStyle(stage).transitionDuration,
        infinite: [...loader.querySelectorAll('*')].some(
          (element) => getComputedStyle(element).animationIterationCount === 'infinite',
        ),
      }
    })
    expect(reduced).toEqual({
      loaderProperty: 'opacity',
      loaderDuration: '0.14s',
      signalTransition: '0s',
      signalTransform: 'none',
      stageTransition: '0s',
      infinite: false,
    })

    held.release()
    await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
    await expect(page.locator('#portfolio-initial-rail')).toHaveCount(0)
    const exitAnimation = await page.evaluate(() => window.__portfolioLoadScreenAnimations.at(-1))
    expect(exitAnimation.frames).toEqual([{ opacity: '1' }, { opacity: 0 }])
    expect(exitAnimation.options).toMatchObject({ duration: 140, easing: 'linear' })
    expect(JSON.stringify(exitAnimation.frames)).not.toMatch(/clip|transform|translate|scale/i)
    await expect(page.locator('#app')).not.toHaveAttribute('inert')
    await expect(page.locator('#app')).not.toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('#app')).not.toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-booting')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-initial-load')
    await expect(
      page.locator(
        '.project-sample[data-project-slug="camping-gear-marketplace"] .project-card-link',
      ),
    ).toBeFocused()
    expect(await page.evaluate(() => window.__portfolioCatalogAnimations)).toEqual([])
    const hitTarget = await page
      .locator('.project-sample[data-project-slug="camping-gear-marketplace"] .project-card-link')
      .evaluate((element) => {
        const rect = element.getBoundingClientRect()
        const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 40)
        return {
          pointerEvents: getComputedStyle(element).pointerEvents,
          hitsLink: Boolean(target?.closest('.project-card-link')),
        }
      })
    expect(hitTarget).toEqual({ pointerEvents: 'auto', hitsLink: true })
    await context.close()
  })
}

for (const viewport of viewports) {
  test(`keeps the screen until a visible image settles at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    let releaseImage
    let heldImage = false
    const imageGate = new Promise((resolve) => {
      releaseImage = resolve
    })
    await page.route('**/*camping-gear-marketplace*.png*', async (route) => {
      if (route.request().resourceType() !== 'image') {
        await route.continue()
        return
      }
      heldImage = true
      await imageGate
      await route.continue()
    })

    await page.goto('/projects', { waitUntil: 'domcontentloaded' })
    await expect.poll(() => heldImage).toBe(true)
    const loader = page.locator('#portfolio-load-screen')
    await expect(loader).toHaveClass(/is-visible/)
    await expect(page.locator('.project-sample img').first()).toHaveAttribute(
      'data-project-slug',
      'camping-gear-marketplace',
    )
    await expect(page.locator('.catalog-shell')).toHaveCount(1)
    expect(
      await page
        .locator('.catalog-shell')
        .evaluate((element) => element.getBoundingClientRect().width),
    ).toBeGreaterThan(0)
    await expect(page.locator('#app')).toHaveAttribute('inert')

    releaseImage()
    await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
    await expect(page.locator('#app')).not.toHaveAttribute('inert')
    await expect(page.locator('.catalog-shell')).toBeVisible()
    await expect
      .poll(() =>
        page
          .locator('.project-sample img')
          .first()
          .evaluate((image) => image.naturalWidth),
      )
      .toBeGreaterThan(0)
    await context.close()
  })
}

test('settles a failed visible image instead of holding the load screen forever', async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  let heldFailure = false
  let releaseFailure
  const failureGate = new Promise((resolve) => {
    releaseFailure = resolve
  })
  await page.route('**/*camping-gear-marketplace*.png*', async (route) => {
    if (route.request().resourceType() !== 'image') {
      await route.continue()
      return
    }
    heldFailure = true
    await failureGate
    await route.fulfill({ status: 404, contentType: 'text/plain', body: 'missing image' })
  })

  await page.goto('/projects', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => heldFailure).toBe(true)
  await expect(page.locator('#portfolio-load-screen')).toHaveClass(/is-visible/)
  releaseFailure()
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  await expect(page.locator('.catalog-shell')).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('.project-sample img')
        .first()
        .evaluate((image) => image.naturalWidth),
    )
    .toBe(0)
  await expect(page.locator('#app')).not.toHaveAttribute('inert')
  await context.close()
})

test('does not wait for a below-fold image on the narrow catalog', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  let releaseImage
  let heldImage = false
  const imageGate = new Promise((resolve) => {
    releaseImage = resolve
  })
  await page.route('**/*travel-gear-store*.png*', async (route) => {
    if (route.request().resourceType() !== 'image') {
      await route.continue()
      return
    }
    heldImage = true
    await imageGate
    await route.continue()
  })

  await page.goto('/projects', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => heldImage).toBe(true)
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  const top = await page
    .locator('.project-sample[data-project-slug="travel-gear-store"] img')
    .evaluate((image) => image.getBoundingClientRect().top)
  expect(top).toBeGreaterThan(844)
  releaseImage()
  await context.close()
})

test('does not wait for the independent preview iframe', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  let releaseIframe
  let heldIframe = false
  const iframeGate = new Promise((resolve) => {
    releaseIframe = resolve
  })
  await page.route('**/demos/pet-toy-store/**', async (route) => {
    heldIframe = true
    await iframeGate
    await route.continue()
  })

  await page.goto('/preview/pet-toy-store/front?start=1', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => heldIframe).toBe(true)
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  await expect(page.locator('.preview-page')).toBeVisible()
  await expect(page.locator('iframe.preview-frame')).toHaveCount(1)
  releaseIframe()
  await context.close()
})

for (const viewport of viewports) {
  test(`settles each direct destination without inventing a catalog at ${viewport.name}`, async ({
    browser,
  }) => {
    const destinations = [
      { path: '/', finalPath: '/projects', selector: '.catalog-shell' },
      {
        path: '/projects/travel-gear-store',
        finalPath: '/projects/travel-gear-store',
        selector: '.case-page',
      },
      {
        path: '/preview/pet-toy-store/front?start=1',
        finalPath: '/preview/pet-toy-store/front?start=1',
        selector: '.preview-page',
      },
      { path: '/unknown-route', finalPath: '/unknown-route', selector: '.unavailable-message' },
    ]

    for (const destination of destinations) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      })
      const page = await context.newPage()
      await recordLoadStages(page)
      const held = await holdMainModule(page)
      await page.goto(destination.path, { waitUntil: 'commit' })
      await expect.poll(() => held.wasHeld()).toBe(true)
      await expect(page.locator('#portfolio-load-screen')).toHaveClass(/is-visible/)
      const initialAvatar = page.locator('#portfolio-initial-rail .author-entry img')
      await expect(initialAvatar).toHaveAttribute(
        'src',
        '/assets/images/author/hi-nmy-github-avatar.png',
      )
      await expect
        .poll(() => initialAvatar.evaluate((image) => image.complete && image.naturalWidth > 0))
        .toBe(true)
      held.release()
      await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
      await expect(page).toHaveURL(new RegExp(`${destination.finalPath.replace('?', '\\?')}$`))
      await expect(page.locator(destination.selector)).toBeVisible()
      await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-booting')
      await expect(page.locator('#app')).not.toHaveAttribute('aria-busy', 'true')
      expect(await page.evaluate(() => window.__portfolioLoadStages)).not.toContain('catalog')
      if (destination.selector === '.case-page') {
        await expect(page.locator('#case-title')).toBeFocused()
      }
      await context.close()
    }
  })
}

test('reports catalog restoration only for a real saved history entry', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  expect(
    await page.evaluate(
      () =>
        history.state?.portfolioEntry?.version === 2 &&
        Boolean(history.state?.portfolioEntry?.catalog),
    ),
  ).toBe(true)

  let releaseImage
  let heldImage = false
  const imageGate = new Promise((resolve) => {
    releaseImage = resolve
  })
  await page.route('**/*camping-gear-marketplace*.png*', async (route) => {
    if (route.request().resourceType() !== 'image') {
      await route.continue()
      return
    }
    heldImage = true
    await imageGate
    await route.continue()
  })
  await recordLoadStages(page)

  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect.poll(() => heldImage).toBe(true)
  const loader = page.locator('#portfolio-load-screen')
  await expect(loader).toHaveAttribute('data-stage', 'catalog')
  await expect(loader).toHaveClass(/is-visible/)
  await expect
    .poll(() =>
      loader
        .locator('.load-signal-segment')
        .evaluate((element) => getComputedStyle(element).transform),
    )
    .toBe('matrix(1, 0, 0, 1, 0, 56)')
  expect(await page.evaluate(() => window.__portfolioLoadStages)).toEqual(['resources', 'catalog'])

  releaseImage()
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  expect(await page.evaluate(() => window.__portfolioLoadStages)).toEqual([
    'resources',
    'catalog',
    'ready',
  ])
  await context.close()
})

test('offers keyboard reload after the main module fails and starts a fresh document', async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  let mainRequests = 0
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script' && isMainModule(route.request().url())) {
      mainRequests += 1
      if (mainRequests === 1) {
        await route.fulfill({ status: 500, contentType: 'text/plain', body: 'main failed' })
        return
      }
    }
    await route.continue()
  })
  await page.route('**/projects', async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace('data-slow-after="6000"', 'data-slow-after="220"')
      .replace('data-recovery-after="12000"', 'data-recovery-after="320"')
    await route.fulfill({ response, body })
  })

  await page.goto('/projects', { waitUntil: 'commit' })
  const loader = page.locator('#portfolio-load-screen')
  const reload = loader.locator('.load-recovery')
  await expect(loader).toHaveClass(/is-visible/)
  await expect(reload).toBeVisible()
  await expect(reload).not.toBeFocused()
  await expect(loader.locator('[role="status"]')).toHaveText('加载时间较长，可重新加载。')

  await page.keyboard.press('Tab')
  await expect(reload).toBeFocused()
  const reloaded = page.waitForNavigation({ waitUntil: 'domcontentloaded' })
  await page.keyboard.press('Enter')
  await reloaded
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  await expect(page.locator('.catalog-shell')).toBeVisible()
  expect(mainRequests).toBe(2)
  await context.close()
})

test('keeps recovery available when the initial route chunk fails', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  let routeChunkFailed = false
  await page.route('**/*CatalogView*', async (route) => {
    routeChunkFailed = true
    await route.fulfill({ status: 500, contentType: 'text/plain', body: 'route failed' })
  })
  await page.route('**/projects', async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace('data-slow-after="6000"', 'data-slow-after="220"')
      .replace('data-recovery-after="12000"', 'data-recovery-after="320"')
    await route.fulfill({ response, body })
  })

  await page.goto('/projects', { waitUntil: 'commit' })
  const loader = page.locator('#portfolio-load-screen')
  const reload = loader.locator('.load-recovery')
  await expect.poll(() => routeChunkFailed).toBe(true)
  await expect(loader).toHaveClass(/is-visible/)
  await expect(reload).toBeVisible()
  await expect(loader).toHaveAttribute('data-stage', 'resources')
  await expect(loader.locator('[role="status"]')).toHaveText('加载时间较长，可重新加载。')
  await expect(page.locator('#app')).toHaveAttribute('inert')
  await context.close()
})

test('starts only the right-side card entrance with the load-screen reveal and never replays it', async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  await page.addInitScript(() => {
    const probe = {
      revealStartedAt: null,
      animations: [],
    }
    window.__portfolioRevealMotion = probe
    const originalAnimate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      if (this.id === 'portfolio-load-screen') {
        probe.revealStartedAt = performance.now()
      }
      return originalAnimate.call(this, frames, options)
    }
    document.addEventListener(
      'animationstart',
      (event) => {
        if (
          event.target instanceof Element &&
          event.target.matches('.project-sample.is-entry-card')
        ) {
          probe.animations.push({
            name: event.animationName,
            time: performance.now(),
            target: 'card',
          })
        }
      },
      true,
    )
  })
  const held = await holdMainModule(page)
  await page.goto('/projects', { waitUntil: 'commit' })
  await expect.poll(() => held.wasHeld()).toBe(true)
  await expect(page.locator('#portfolio-load-screen')).toHaveClass(/is-visible/)

  held.release()
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  await page.waitForFunction(
    () =>
      window.__portfolioRevealMotion.animations.filter((item) => item.target === 'card').length >=
      7,
  )
  const initial = await page.evaluate(() => structuredClone(window.__portfolioRevealMotion))
  const cards = initial.animations.filter((item) => item.target === 'card')
  expect(cards).toHaveLength(7)
  expect(cards.every((item) => item.name === 'sample-enter')).toBe(true)
  expect(Math.abs(cards[0].time - initial.revealStartedAt)).toBeLessThan(100)
  expect(initial.animations).toHaveLength(7)

  await page.waitForTimeout(500)
  await page.evaluate(() => window.scrollTo(0, 320))
  await page.evaluate(() => window.scrollTo(0, 0))
  const otherPage = await context.newPage()
  await otherPage.bringToFront()
  await page.bringToFront()
  if (await page.locator('.mobile-filter-toggle').isVisible()) {
    await page.locator('.mobile-filter-toggle').click()
  }
  await page.locator('.rail-select-shell select').first().selectOption({ label: '电商商城' })
  await page.locator('.rail-select-shell select').first().selectOption({ label: '全部业务' })
  await page
    .locator('.project-sample[data-project-slug="pet-toy-store"] .project-card-link')
    .click()
  await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
  await page.locator('.back-link').click()
  await expect(page).toHaveURL(/\/projects$/)
  await page.waitForTimeout(350)

  const final = await page.evaluate(() => structuredClone(window.__portfolioRevealMotion))
  expect(final.animations).toHaveLength(initial.animations.length)
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  await otherPage.close()
  await context.close()
})

test('reveals the already laid-out catalog through one clip-only exit', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.__portfolioLoadExit = { animations: [] }
    const originalAnimate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = originalAnimate.call(this, frames, options)
      if (this.id === 'portfolio-load-screen') {
        window.__portfolioLoadExit.animations.push({
          frames: frames.map((frame) => ({ ...frame })),
          options: { ...options },
          opacity: this.style.opacity,
          transition: this.style.transition,
        })
        window.__portfolioLoadExit.animation = animation
      }
      return animation
    }
  })

  let releaseImage
  let heldImage = false
  const imageGate = new Promise((resolve) => {
    releaseImage = resolve
  })
  await page.route('**/*camping-gear-marketplace*.png*', async (route) => {
    if (route.request().resourceType() !== 'image') {
      await route.continue()
      return
    }
    heldImage = true
    await imageGate
    await route.continue()
  })
  const readGeometry = () =>
    page.evaluate(() => {
      const read = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        }
      }
      const image = document.querySelector('.catalog-shell .sample-screen img')
      const loader = document.getElementById('portfolio-load-screen')
      const visibleRails = [
        document.getElementById('portfolio-initial-rail'),
        document.querySelector('.catalog-shell > .control-rail'),
      ].filter((element) => {
        if (!element) {
          return false
        }
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden'
        )
      })
      const rail = visibleRails[0]
      const railRect = rail?.getBoundingClientRect()
      const loaderRect = loader?.getBoundingClientRect()
      return {
        shell: read('.catalog-shell'),
        image: {
          left: image.offsetLeft,
          top: image.offsetTop,
          width: image.offsetWidth,
          height: image.offsetHeight,
          transform: getComputedStyle(image).transform,
          fit: getComputedStyle(image).objectFit,
        },
        loaderPresent: Boolean(loader),
        loaderClip: loader ? getComputedStyle(loader).clipPath : null,
        loaderOpacity: loader ? getComputedStyle(loader).opacity : null,
        loader: loaderRect
          ? {
              left: loaderRect.left,
              top: loaderRect.top,
              right: loaderRect.right,
              bottom: loaderRect.bottom,
              width: loaderRect.width,
              height: loaderRect.height,
            }
          : null,
        visibleRailCount: visibleRails.length,
        railSource:
          rail?.id === 'portfolio-initial-rail'
            ? 'static'
            : rail?.matches('.catalog-shell > .control-rail')
              ? 'vue'
              : null,
        rail: railRect
          ? {
              left: railRect.left,
              top: railRect.top,
              right: railRect.right,
              bottom: railRect.bottom,
              width: railRect.width,
              height: railRect.height,
            }
          : null,
        destinationVisibility: getComputedStyle(document.querySelector('.catalog-shell'))
          .visibility,
        catalogCount: document.querySelectorAll('.catalog-shell').length,
        cardCount: document.querySelectorAll('.project-sample').length,
        detailCount: document.querySelectorAll('.case-page').length,
        siteHeaderCount: document.querySelectorAll('.site-header').length,
      }
    })

  await page.goto('/projects', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => heldImage).toBe(true)
  const loader = page.locator('#portfolio-load-screen')
  await expect(loader).toHaveClass(/is-visible/)
  await expect(page.locator('.catalog-shell')).toHaveCount(1)
  const before = await readGeometry()

  releaseImage()
  await page.waitForFunction(() => window.__portfolioLoadExit.animations.length === 1)
  const mid = await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          const read = (selector) => {
            const rect = document.querySelector(selector).getBoundingClientRect()
            return {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            }
          }
          const image = document.querySelector('.catalog-shell .sample-screen img')
          const loader = document.getElementById('portfolio-load-screen')
          const visibleRails = [
            document.getElementById('portfolio-initial-rail'),
            document.querySelector('.catalog-shell > .control-rail'),
          ].filter((element) => {
            if (!element) {
              return false
            }
            const railRect = element.getBoundingClientRect()
            const style = getComputedStyle(element)
            return (
              railRect.width > 0 &&
              railRect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden'
            )
          })
          const rail = visibleRails[0]
          const railRect = rail?.getBoundingClientRect()
          const loaderRect = loader?.getBoundingClientRect()
          resolve({
            shell: read('.catalog-shell'),
            image: {
              left: image.offsetLeft,
              top: image.offsetTop,
              width: image.offsetWidth,
              height: image.offsetHeight,
              transform: getComputedStyle(image).transform,
              fit: getComputedStyle(image).objectFit,
            },
            loaderPresent: Boolean(loader),
            loaderClip: loader ? getComputedStyle(loader).clipPath : null,
            loaderOpacity: loader ? getComputedStyle(loader).opacity : null,
            loader: loaderRect
              ? {
                  left: loaderRect.left,
                  top: loaderRect.top,
                  right: loaderRect.right,
                  bottom: loaderRect.bottom,
                  width: loaderRect.width,
                  height: loaderRect.height,
                }
              : null,
            visibleRailCount: visibleRails.length,
            railSource:
              rail?.id === 'portfolio-initial-rail'
                ? 'static'
                : rail?.matches('.catalog-shell > .control-rail')
                  ? 'vue'
                  : null,
            rail: railRect
              ? {
                  left: railRect.left,
                  top: railRect.top,
                  right: railRect.right,
                  bottom: railRect.bottom,
                  width: railRect.width,
                  height: railRect.height,
                }
              : null,
            destinationVisibility: getComputedStyle(document.querySelector('.catalog-shell'))
              .visibility,
            catalogCount: document.querySelectorAll('.catalog-shell').length,
            cardCount: document.querySelectorAll('.project-sample').length,
            detailCount: document.querySelectorAll('.case-page').length,
            siteHeaderCount: document.querySelectorAll('.site-header').length,
          })
        })
      }),
  )
  await expect(page.locator('#portfolio-load-screen')).toHaveCount(0)
  const after = await readGeometry()
  const animation = await page.evaluate(() => {
    const { animation, animations } = window.__portfolioLoadExit
    return {
      animations,
      currentTime: animation.currentTime,
    }
  })

  expect(animation.animations).toHaveLength(1)
  expect(animation.animations[0].frames).toEqual([
    { clipPath: 'inset(0 0 0 0)' },
    { clipPath: 'inset(0 0 0 100%)' },
  ])
  expect(animation.animations[0].options).toEqual({
    duration: 220,
    easing: 'cubic-bezier(0.4, 0, 1, 1)',
    fill: 'forwards',
  })
  expect(animation.animations[0].opacity).toBe('1')
  expect(animation.animations[0].transition).toBe('none')
  expect(mid.loaderPresent).toBe(true)
  expect(mid.loaderClip).toContain('inset')
  expect(mid.loaderOpacity).toBe('1')
  expect(mid.destinationVisibility).toBe('visible')
  expect(before.visibleRailCount).toBe(1)
  expect(before.railSource).toBe('static')
  expect(mid.visibleRailCount).toBe(1)
  expect(mid.railSource).toBe('vue')
  expect(after.visibleRailCount).toBe(1)
  expect(after.railSource).toBe('vue')
  expectPixelGeometry(mid.rail, before.rail)
  expectPixelGeometry(after.rail, before.rail)
  expectPixelGeometry(mid.loader, before.loader)
  expect(mid.catalogCount).toBe(1)
  expect(mid.cardCount).toBe(7)
  expect(mid.detailCount).toBe(0)
  expect(mid.siteHeaderCount).toBe(0)
  for (const key of ['left', 'top', 'width', 'height']) {
    expect(mid.shell[key]).toBeCloseTo(before.shell[key], 0)
    expect(after.shell[key]).toBeCloseTo(before.shell[key], 0)
  }
  for (const key of ['left', 'top', 'width', 'height']) {
    expect(mid.image[key]).toBeCloseTo(before.image[key], 0)
    expect(after.image[key]).toBeCloseTo(before.image[key], 0)
  }
  expect(mid.image.transform).toBe(before.image.transform)
  expect(mid.image.fit).toBe(before.image.fit)
  expect(after.image.transform).toBe(before.image.transform)
  expect(after.image.fit).toBe(before.image.fit)
  expect(after.loaderPresent).toBe(false)
  await context.close()
})

const visualEvidenceModes = [
  {
    name: 'motion',
    reducedMotion: 'no-preference',
    frameTimes: [55, 110, 165],
  },
  {
    name: 'reduced',
    reducedMotion: 'reduce',
    frameTimes: [70],
  },
]

for (const viewport of viewports) {
  for (const mode of visualEvidenceModes) {
    test(`captures ${mode.name} first-load frames at ${viewport.name}`, async ({ browser }) => {
      ensureQaDirectory()
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        reducedMotion: mode.reducedMotion,
      })
      const page = await context.newPage()
      await pauseLoaderAnimations(page)

      let releaseImage
      let heldImage = false
      const imageGate = new Promise((resolve) => {
        releaseImage = resolve
      })
      await page.route('**/*camping-gear-marketplace*.png*', async (route) => {
        if (route.request().resourceType() !== 'image') {
          await route.continue()
          return
        }
        heldImage = true
        await imageGate
        await route.continue()
      })

      const readFrameState = () =>
        page.evaluate(() => {
          const loader = document.getElementById('portfolio-load-screen')
          const rails = [
            document.getElementById('portfolio-initial-rail'),
            document.querySelector('.catalog-shell > .control-rail'),
          ].filter((element) => {
            if (!element) {
              return false
            }
            const rect = element.getBoundingClientRect()
            const style = getComputedStyle(element)
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden'
            )
          })
          const loaderRect = loader?.getBoundingClientRect()
          const railRect = rails[0]?.getBoundingClientRect()
          return {
            loaderPresent: Boolean(loader),
            clipPath: loader ? getComputedStyle(loader).clipPath : null,
            opacity: loader ? Number(getComputedStyle(loader).opacity) : null,
            visibleRailCount: rails.length,
            railSource:
              rails[0]?.id === 'portfolio-initial-rail'
                ? 'static'
                : rails[0]?.matches('.catalog-shell > .control-rail')
                  ? 'vue'
                  : null,
            rail: railRect
              ? {
                  left: railRect.left,
                  top: railRect.top,
                  right: railRect.right,
                  bottom: railRect.bottom,
                  width: railRect.width,
                  height: railRect.height,
                }
              : null,
            loader: loaderRect
              ? {
                  left: loaderRect.left,
                  top: loaderRect.top,
                  right: loaderRect.right,
                  bottom: loaderRect.bottom,
                  width: loaderRect.width,
                  height: loaderRect.height,
                }
              : null,
          }
        })

      await page.goto('/projects', { waitUntil: 'domcontentloaded' })
      await expect.poll(() => heldImage).toBe(true)
      const loader = page.locator('#portfolio-load-screen')
      await expect(loader).toHaveClass(/is-visible/)
      await expect
        .poll(() =>
          page
            .locator('#portfolio-initial-rail .author-entry img')
            .evaluate((image) => image.complete && image.naturalWidth > 0),
        )
        .toBe(true)
      await page.waitForTimeout(220)
      const initial = await readFrameState()
      expect(initial).toMatchObject({ visibleRailCount: 1, railSource: 'static' })
      await page.screenshot({
        path: join(qaDirectory, `${viewport.name}-${mode.name}-01-initial.png`),
      })

      releaseImage()
      await page.waitForFunction(() => Boolean(window.__portfolioVisualLoaderAnimation))
      await page.evaluate(async () => {
        const animation = window.__portfolioVisualLoaderAnimation
        animation.pause()
        animation.currentTime = 0
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      const takeover = await readFrameState()
      expect(takeover).toMatchObject({ visibleRailCount: 1, railSource: 'vue' })
      expectPixelGeometry(takeover.rail, initial.rail, ['left', 'top', 'width', 'height'])
      expectPixelGeometry(takeover.loader, initial.loader, ['left', 'top', 'right', 'bottom'])
      await page.screenshot({
        path: join(qaDirectory, `${viewport.name}-${mode.name}-02-takeover.png`),
      })

      for (const time of mode.frameTimes) {
        await page.evaluate(async (currentTime) => {
          const animation = window.__portfolioVisualLoaderAnimation
          animation.currentTime = currentTime
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          )
        }, time)
        const frame = await readFrameState()
        expect(frame.visibleRailCount).toBe(1)
        expect(frame.railSource).toBe('vue')
        expectPixelGeometry(frame.rail, initial.rail, ['left', 'top', 'width', 'height'])
        expectPixelGeometry(frame.loader, initial.loader, ['left', 'top', 'right', 'bottom'])
        if (mode.name === 'motion') {
          expect(frame.clipPath).toContain('inset')
          expect(frame.opacity).toBe(1)
        } else {
          expect(frame.opacity).toBeGreaterThan(0)
          expect(frame.opacity).toBeLessThan(1)
        }
        await page.screenshot({
          path: join(
            qaDirectory,
            `${viewport.name}-${mode.name}-${String(time).padStart(3, '0')}.png`,
          ),
        })
      }

      await page.evaluate(() => {
        window.__portfolioVisualLoaderAnimation.play()
      })
      await expect(loader).toHaveCount(0)
      await page.waitForTimeout(450)
      const settled = await readFrameState()
      expect(settled).toMatchObject({ visibleRailCount: 1, railSource: 'vue' })
      expectPixelGeometry(settled.rail, initial.rail, ['left', 'top', 'width', 'height'])
      await page.screenshot({
        path: join(qaDirectory, `${viewport.name}-${mode.name}-06-settled.png`),
      })
      await context.close()
    })
  }
}
