import { expect, test } from '@playwright/test'

const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

async function openCatalog(page, viewport) {
  await page.goto('/projects', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.catalog-shell')).toBeVisible()
  if (viewport.width <= 900) {
    const toggle = page.locator('.mobile-filter-toggle')
    if ((await toggle.getAttribute('aria-expanded')) === 'false') {
      await toggle.tap()
    }
    await expect(page.locator('.rail-content')).toBeVisible()
  }
}

async function pressActivation(locator, key) {
  await locator.focus()
  await locator.press(key)
}

async function installFilterTimeline(page) {
  await page.evaluate(() => {
    const state = {
      active: false,
      frames: [],
      longTasks: [],
      scrollCalls: 0,
      frameId: null,
    }
    const read = () => {
      const cards = [...document.querySelectorAll('.project-sample')]
      const cardOpacities = cards.map((card) => Number(getComputedStyle(card).opacity))
      const empty = document.querySelector('.catalog-empty')
      const emptyOpacity = empty ? Number(getComputedStyle(empty).opacity) : 0
      return {
        cards: cards.length,
        minCardOpacity: cardOpacities.length ? Math.min(...cardOpacities) : 1,
        maxContentOpacity: Math.max(
          cardOpacities.length ? Math.max(...cardOpacities) : 0,
          empty ? emptyOpacity : 0,
        ),
        empty: Boolean(empty),
        emptyOpacity,
        transitionNodes: document.querySelectorAll(
          '.project-flow-enter-active, .project-flow-leave-active, .project-flow-reflow, .project-layout-reset, .catalog-empty-enter-active',
        ).length,
        loadingNodes: document.querySelectorAll(
          '#portfolio-load-screen, .portfolio-load-screen, [data-portfolio-initial-load]',
        ).length,
        booting: document.documentElement.hasAttribute('data-portfolio-booting'),
        initialLoad: document.documentElement.getAttribute('data-portfolio-initial-load'),
        url: location.href,
        historyLength: history.length,
        navigationEntries: performance.getEntriesByType('navigation').length,
        timeOrigin: performance.timeOrigin,
        summary: document.querySelector('.result-summary')?.textContent.trim() ?? '',
      }
    }
    const originalScrollTo = window.scrollTo
    window.scrollTo = function scrollTo(...args) {
      state.scrollCalls += 1
      return originalScrollTo.apply(this, args)
    }
    new PerformanceObserver((list) => {
      if (!state.active) {
        return
      }
      for (const entry of list.getEntries()) {
        state.longTasks.push(entry.duration)
      }
    }).observe({ entryTypes: ['longtask'] })
    const tick = () => {
      if (!state.active) {
        return
      }
      state.frames.push(read())
      state.frameId = requestAnimationFrame(tick)
    }
    window.__filterTimeline = {
      start() {
        state.frames = []
        state.longTasks = []
        state.scrollCalls = 0
        state.active = true
        cancelAnimationFrame(state.frameId)
        state.frames.push(read())
        state.frameId = requestAnimationFrame(tick)
      },
      stop() {
        state.active = false
        cancelAnimationFrame(state.frameId)
        return structuredClone({
          frames: state.frames,
          longTasks: state.longTasks,
          scrollCalls: state.scrollCalls,
        })
      },
      captureFrames(count) {
        return new Promise((resolve) => {
          const frames = []
          const capture = () => {
            frames.push(read())
            if (frames.length >= count) {
              resolve(frames)
            } else {
              requestAnimationFrame(capture)
            }
          }
          requestAnimationFrame(capture)
        })
      },
      read,
    }
  })
}

function expectSynchronousFrame(frame, baseline) {
  expect(frame.loadingNodes).toBe(0)
  expect(frame.booting).toBe(false)
  expect(frame.initialLoad).toBeNull()
  expect(frame.url).toBe(baseline.url)
  expect(frame.historyLength).toBe(baseline.historyLength)
  expect(frame.navigationEntries).toBe(1)
  expect(frame.timeOrigin).toBe(baseline.timeOrigin)
  expect(frame.transitionNodes).toBe(0)
  expect(frame.maxContentOpacity).toBeGreaterThanOrEqual(0.99)
}

for (const viewport of viewports) {
  test(`keeps filters keyboard and touch operable without overflow at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        errors.push(`${message.type()}: ${message.text()}`)
      }
    })

    await openCatalog(page, viewport)
    await expect(page).toHaveURL(/\/projects$/)
    await expect(page.locator('h1, .rail-brand').first()).toBeVisible()
    await expect(page.locator('input[type="search"]')).toBeVisible()
    await expect(page.locator('.existence-option')).toHaveText(['C端', '管理后台', '小程序'])
    await expect(page.locator('.rail-field select')).toHaveCount(2)
    const railText = await page.locator('.control-rail').innerText()
    expect(railText).not.toContain('技术框架')
    expect(railText).not.toContain('预览端')
    await expect(page.locator('.result-summary')).toHaveAttribute('role', 'status')
    await expect(page.locator('.result-summary')).toHaveAttribute('aria-live', 'polite')

    const geometry = await page.evaluate(() => {
      const options = [...document.querySelectorAll('.existence-option')]
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth,
        optionHeights: options.map((option) => option.getBoundingClientRect().height),
        railScrollWidth: document.querySelector('.control-rail').scrollWidth,
        railClientWidth: document.querySelector('.control-rail').clientWidth,
      }
    })
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.innerWidth)
    expect(geometry.railScrollWidth).toBeLessThanOrEqual(geometry.railClientWidth)
    expect(Math.min(...geometry.optionHeights)).toBeGreaterThanOrEqual(44)

    const front = page.locator('[data-presence-option="front"]')
    await pressActivation(front, 'Space')
    await expect(front).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.result-summary')).toHaveText('显示 8 个项目')
    await pressActivation(front, 'Enter')
    await expect(front).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.result-summary')).toHaveText('共 8 个项目')

    const admin = page.locator('[data-presence-option="admin"]')
    const miniProgram = page.locator('[data-presence-option="miniProgram"]')
    await pressActivation(front, 'Space')
    await pressActivation(admin, 'Space')
    await expect(page.locator('.project-sample')).toHaveCount(8)
    await miniProgram.tap()
    await expect(front).toHaveAttribute('aria-pressed', 'true')
    await expect(admin).toHaveAttribute('aria-pressed', 'true')
    await expect(miniProgram).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.catalog-empty')).toBeVisible()
    await expect(page.locator('.result-summary')).toHaveText('显示 0 个项目')
    await page.locator('.rail-clear-button').tap()
    await expect(page.locator('.project-sample')).toHaveCount(8)

    const search = page.locator('input[type="search"]')
    await search.focus()
    await search.fill('宠物')
    await expect(page.locator('.project-sample')).toHaveCount(1)
    expect(await search.evaluate((element) => document.activeElement === element)).toBe(true)
    await search.fill('')
    await expect(page.locator('.project-sample')).toHaveCount(8)

    const category = page.locator('#catalog-business-category')
    const subcategory = page.locator('#catalog-business-subcategory')
    const categoryOptions = await category.locator('option').allTextContents()
    const subcategoryOptions = await subcategory.locator('option').allTextContents()
    await category.focus()
    await category.selectOption('commerce')
    expect(await category.evaluate((element) => document.activeElement === element)).toBe(true)
    await subcategory.selectOption('pet-retail')
    await expect(page.locator('.project-sample')).toHaveCount(1)
    await category.selectOption('installation')
    await expect(page.locator('.catalog-empty')).toBeVisible()
    await expect(subcategory).toHaveValue('pet-retail')
    await expect(category.locator('option')).toHaveText(categoryOptions)
    await expect(subcategory.locator('option')).toHaveText(subcategoryOptions)
    await category.selectOption('')
    await expect(page.locator('.project-sample')).toHaveCount(1)
    await subcategory.selectOption('')
    await expect(page.locator('.project-sample')).toHaveCount(8)

    await miniProgram.tap()
    await expect(page.locator('.catalog-empty')).toBeVisible()
    await page.locator('.rail-clear-button').tap()
    await expect(page.locator('.project-sample')).toHaveCount(8)
    await expect(miniProgram).toHaveAttribute('aria-pressed', 'false')
    await expect(
      page.locator(
        '.project-flow-enter-active, .project-flow-leave-active, .project-flow-reflow, .catalog-empty-enter-active',
      ),
    ).toHaveCount(0)

    const petCard = page.locator('.project-sample[data-project-slug="pet-toy-store"]')
    const petCardSides = petCard.locator('.supported-sides')
    await expect(petCardSides).toHaveAccessibleName('宠物玩具商城 支持端')
    await expect(petCardSides.locator('.supported-side-tag')).toHaveText(['C端', '管理后台'])
    await expect(petCardSides).not.toContainText('小程序')
    const catalogTagLayout = await page
      .locator('.project-sample .supported-sides')
      .evaluateAll((lists) =>
        lists.map((list) => {
          const card = list.closest('.project-sample')
          const listRect = list.getBoundingClientRect()
          const cardRect = card.getBoundingClientRect()
          return {
            contained:
              listRect.left >= cardRect.left - 1 &&
              listRect.right <= cardRect.right + 1 &&
              listRect.bottom <= cardRect.bottom + 1,
            overflow: list.scrollWidth > list.clientWidth,
            tags: [...list.querySelectorAll('.supported-side-tag')].map((tag) =>
              tag.textContent.trim(),
            ),
          }
        }),
      )
    expect(catalogTagLayout).toHaveLength(8)
    expect(catalogTagLayout.every((entry) => entry.contained && !entry.overflow)).toBe(true)
    expect(catalogTagLayout.every((entry) => entry.tags.join('|') === 'C端|管理后台')).toBe(true)
    if (viewport.width <= 900) {
      await page.locator('.mobile-filter-toggle').tap()
      await expect(page.locator('.rail-content')).toBeHidden()
    }

    await petCard.locator('.project-card-link').click()
    await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
    const detailSides = page.locator('.case-facts .supported-sides')
    await expect(detailSides).toBeVisible()
    await expect(detailSides).toHaveAccessibleName('宠物玩具商城 支持端')
    await expect(detailSides.locator('.supported-side-tag')).toHaveText(['C端', '管理后台'])
    await expect(detailSides).not.toContainText('小程序')
    expect(
      await detailSides.evaluate((list) => {
        const rect = list.getBoundingClientRect()
        return {
          contained: rect.left >= 0 && rect.right <= innerWidth,
          overflow: list.scrollWidth > list.clientWidth,
        }
      }),
    ).toEqual({ contained: true, overflow: false })
    await page.locator('.back-link').click()
    await expect(page).toHaveURL(/\/projects$/)

    const authorEntry = page.locator('.author-entry')
    await authorEntry.tap()
    const dialog = page.locator('dialog.author-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('niuniubumadaima')
    await expect(dialog).toContainText('牛牛VibeCoding')
    await expect(dialog).not.toContainText('待补充')
    await expect(dialog.locator('a[href*="github"]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(authorEntry).toBeFocused()

    await page.waitForTimeout(300)
    const residual = await page.evaluate(() => ({
      transitioning: document.querySelectorAll(
        '.project-flow-enter-active, .project-flow-leave-active, .project-flow-reflow, .project-layout-reset, .catalog-empty-enter-active',
      ).length,
      animated: [...document.querySelectorAll('.project-sample')].filter((card) => {
        const style = getComputedStyle(card)
        return style.transform !== 'none' || Number(style.opacity) < 1
      }).length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }))
    expect(residual).toEqual({ transitioning: 0, animated: 0, overflow: false })
    expect(errors).toEqual([])
    await context.close()
  })

  test(`commits local filters synchronously without loading or blank frames at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      hasTouch: true,
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        errors.push(`${message.type()}: ${message.text()}`)
      }
    })
    await openCatalog(page, viewport)
    await page.waitForTimeout(450)
    await installFilterTimeline(page)
    const baseline = await page.evaluate(() => window.__filterTimeline.read())
    const miniProgram = page.locator('[data-presence-option="miniProgram"]')
    const clear = page.locator('.rail-clear-button')

    await miniProgram.tap()
    const emptyFrames = await page.evaluate(() => window.__filterTimeline.captureFrames(5))
    for (const frame of emptyFrames) {
      expectSynchronousFrame(frame, baseline)
      expect(frame.cards).toBe(0)
      expect(frame.empty).toBe(true)
      expect(frame.emptyOpacity).toBeGreaterThanOrEqual(0.99)
      expect(frame.summary).toBe('显示 0 个项目')
    }

    await clear.tap()
    const restoredFrames = await page.evaluate(() => window.__filterTimeline.captureFrames(4))
    for (const frame of restoredFrames) {
      expectSynchronousFrame(frame, baseline)
      expect(frame.cards).toBe(8)
      expect(frame.empty).toBe(false)
      expect(frame.minCardOpacity).toBeGreaterThanOrEqual(0.99)
      expect(frame.summary).toBe('共 8 个项目')
    }

    const search = page.locator('input[type="search"]')
    await search.fill('宠物')
    const retainedFrames = await page.evaluate(() => window.__filterTimeline.captureFrames(4))
    for (const frame of retainedFrames) {
      expectSynchronousFrame(frame, baseline)
      expect(frame.cards).toBe(1)
      expect(frame.empty).toBe(false)
      expect(frame.minCardOpacity).toBeGreaterThanOrEqual(0.99)
      expect(frame.summary).toBe('显示 1 个项目')
    }
    expect(await search.evaluate((element) => document.activeElement === element)).toBe(true)

    await search.fill('')
    await page.evaluate(() => window.__filterTimeline.start())
    await page.evaluate(async () => {
      const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
      for (const id of ['front', 'admin', 'miniProgram']) {
        document.querySelector(`[data-presence-option="${id}"]`).click()
        await nextFrame()
      }
      document.querySelector('.rail-clear-button').click()
      await nextFrame()
      await nextFrame()
    })
    const timeline = await page.evaluate(() => window.__filterTimeline.stop())
    expect(timeline.frames.length).toBeGreaterThanOrEqual(6)
    for (const frame of timeline.frames) {
      expectSynchronousFrame(frame, baseline)
      if (frame.cards === 0) {
        expect(frame.empty).toBe(true)
        expect(frame.emptyOpacity).toBeGreaterThanOrEqual(0.99)
      }
    }
    const settled = timeline.frames.at(-1)
    expect(settled).toMatchObject({
      cards: 8,
      empty: false,
      summary: '共 8 个项目',
    })
    expect(timeline.scrollCalls).toBe(0)
    expect(timeline.longTasks).toEqual([])
    expect(errors).toEqual([])
    await context.close()
  })
}

test('migrates a v2 catalog snapshot without translating retired filters or changing the URL', async ({
  page,
}) => {
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    history.replaceState(
      {
        ...history.state,
        portfolioEntry: {
          version: 2,
          entryId: 'legacy-filter-entry',
          documentId: 'legacy-filter-document',
          route: { name: 'projects' },
          predecessor: null,
          scrollY: 0,
          historyLength: history.length,
          focus: null,
          catalog: {
            version: 2,
            search: '宠物',
            businessType: '宠物零售',
            framework: 'Vue 3',
            previewSide: 'front',
            scrollY: 0,
            sourceSlug: '',
            sourceViewport: { width: 0, height: 0 },
            hasEnteredCatalog: true,
          },
        },
      },
      '',
      location.href,
    )
  })
  await page.reload({ waitUntil: 'networkidle' })

  await expect(page).toHaveURL(/\/projects$/)
  await expect(page.locator('input[type="search"]')).toHaveValue('宠物')
  await expect(page.locator('#catalog-business-category')).toHaveValue('')
  await expect(page.locator('#catalog-business-subcategory')).toHaveValue('')
  await expect(page.locator('[data-presence-option][aria-pressed="true"]')).toHaveCount(0)
  await expect(page.locator('.project-sample')).toHaveCount(1)
  await expect(page.locator('.result-summary')).toHaveText('显示 1 个项目')
  expect(await page.locator('.rail-content').textContent()).not.toContain('Vue 3')
})
