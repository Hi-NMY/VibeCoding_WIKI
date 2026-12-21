import { expect, test } from '@playwright/test'

const portfolioUrl = 'http://127.0.0.1:4200'
const entryViewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

async function recordMountFrames(page) {
  await page.addInitScript(() => {
    const probe = {
      frames: [],
      mutations: [],
      hasHeader: false,
      stopped: false,
    }
    Object.defineProperty(window, '__portfolioEntryProbe', { value: probe })

    const record = (kind) => {
      const entry = {
        time: performance.now(),
        header: Boolean(document.querySelector('.site-header')),
        catalog: Boolean(document.querySelector('.catalog-shell')),
        detail: Boolean(document.querySelector('.case-page')),
        appChildren: document.querySelector('#app')?.childElementCount ?? 0,
      }
      if (entry.header) {
        probe.hasHeader = true
      }
      if (kind === 'mutation') {
        probe.mutations.push(entry)
      } else {
        probe.frames.push(entry)
      }
    }

    const observer = new MutationObserver(() => record('mutation'))
    const tick = () => {
      if (probe.stopped) {
        return
      }
      record('frame')
      requestAnimationFrame(tick)
    }
    const start = () => {
      observer.observe(document, { childList: true, subtree: true })
      record('mutation')
      requestAnimationFrame(tick)
    }

    if (document.documentElement) {
      start()
    } else {
      new MutationObserver((_, pending) => {
        if (!document.documentElement) {
          return
        }
        pending.disconnect()
        start()
      }).observe(document, { childList: true })
    }
  })
}

async function readMountFrames(page, finalSelector) {
  await page.locator(finalSelector).waitFor({ state: 'visible' })
  await page.waitForFunction((selector) => {
    const probe = window.__portfolioEntryProbe
    return probe.frames.filter((frame) => document.querySelector(selector)).length >= 2
  }, finalSelector)

  return page.evaluate(() => {
    const probe = window.__portfolioEntryProbe
    probe.stopped = true
    return {
      frames: probe.frames,
      mutations: probe.mutations,
      hasHeader: probe.hasHeader,
    }
  })
}

for (const viewport of entryViewports) {
  test(`catalog first visit omits the retired portfolio header at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()

    await recordMountFrames(page)
    await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'domcontentloaded' })
    const result = await readMountFrames(page, '.catalog-shell')

    const headerFrames = result.frames.filter((frame) => frame.header)
    const headerMutations = result.mutations.filter((entry) => entry.header)
    const catalogFrames = result.frames.filter((frame) => frame.catalog)

    expect(result.hasHeader).toBe(false)
    expect(headerFrames).toHaveLength(0)
    expect(headerMutations).toHaveLength(0)
    expect(result.frames.length).toBeGreaterThan(2)
    expect(catalogFrames.length).toBeGreaterThan(0)
    await expect(page).toHaveURL(`${portfolioUrl}/projects`)
    await expect(page.locator('.rail-heading')).toHaveCount(0)
    await expect(page.locator('.waterfall-header')).toHaveCount(0)
    await expect(page.locator('.waterfall-main > :first-child')).toHaveClass(/waterfall-stage/)
    await expect(page.locator('.rail-note p')).toHaveText(
      '数据mock，加载缓慢请耐心等待，所有项目都有真实后端实现，未实现内容会有特殊标记',
    )
    await expect(page.locator('body')).not.toContainText('作品目录')
    await expect(page.locator('body')).not.toContainText('找到适合你的项目界面')
    await expect(page.locator('body')).not.toContainText('项目界面')
    await expect
      .poll(() =>
        page.locator('.control-rail').evaluate((element) => getComputedStyle(element).transform),
      )
      .toBe('none')

    const layout = await page.evaluate(() => {
      const read = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return {
          top: rect.top,
          left: rect.left,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        }
      }
      return {
        shell: read('.catalog-shell'),
        rail: read('.control-rail'),
        main: read('.waterfall-main'),
      }
    })
    expect(layout.shell.top).toBeCloseTo(0, 0)
    expect(layout.rail.top).toBeCloseTo(0, 0)
    if (viewport.width > 900) {
      expect(layout.rail.left).toBeCloseTo(0, 0)
      expect(layout.rail.height).toBeCloseTo(viewport.height, 0)
      expect(layout.main.top).toBeCloseTo(0, 0)
    } else {
      expect(layout.rail.left).toBeCloseTo(0, 0)
      expect(layout.rail.width).toBeCloseTo(viewport.width, 0)
      expect(layout.main.top).toBeCloseTo(layout.rail.bottom, 0)
    }

    if (viewport.width < 900) {
      await page.locator('.mobile-filter-toggle').click()
    }
    const selects = page.locator('.rail-select-shell select')
    await expect(selects).toHaveCount(2)
    for (const select of await selects.all()) {
      const geometry = await select.evaluate((element) => {
        const shell = element.closest('.rail-select-shell')
        const arrow = shell.querySelector('.rail-select-arrow')
        const selectRect = element.getBoundingClientRect()
        const shellRect = shell.getBoundingClientRect()
        const arrowRect = arrow.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          appearance: style.appearance,
          arrowInside:
            arrowRect.left >= shellRect.left &&
            arrowRect.right <= shellRect.right &&
            arrowRect.top >= shellRect.top &&
            arrowRect.bottom <= shellRect.bottom,
          selectInside:
            selectRect.left >= shellRect.left - 1 && selectRect.right <= shellRect.right + 1,
          pointerEvents: getComputedStyle(arrow).pointerEvents,
        }
      })
      expect(geometry).toMatchObject({
        appearance: 'none',
        arrowInside: true,
        selectInside: true,
        pointerEvents: 'none',
      })
    }

    const firstSelect = selects.first()
    const initialValue = await firstSelect.inputValue()
    await firstSelect.focus()
    await expect(firstSelect).toBeFocused()
    expect(
      await firstSelect.evaluate((element) => getComputedStyle(element).outlineStyle),
    ).not.toBe('none')
    await firstSelect.press('ArrowDown')
    await expect(firstSelect).not.toHaveValue(initialValue)
    await firstSelect.evaluate((element) => element.blur())
    await expect.poll(() => page.locator('.project-sample').count()).toBeLessThan(7)

    await context.close()
  })
}

test('root redirect resolves directly into the catalog without a portfolio header', async ({
  page,
}) => {
  await recordMountFrames(page)
  await page.goto(`${portfolioUrl}/`, { waitUntil: 'domcontentloaded' })
  const result = await readMountFrames(page, '.catalog-shell')

  expect(result.hasHeader).toBe(false)
  expect(result.frames.filter((frame) => frame.header)).toHaveLength(0)
  await expect(page).toHaveURL(`${portfolioUrl}/projects`)
})

test('project detail renders without the retired portfolio header', async ({ page }) => {
  await recordMountFrames(page)
  await page.goto(`${portfolioUrl}/projects/travel-gear-store`, {
    waitUntil: 'domcontentloaded',
  })
  const result = await readMountFrames(page, '.case-page')

  expect(result.hasHeader).toBe(false)
  expect([...result.mutations, ...result.frames].filter((entry) => entry.header)).toHaveLength(0)
})

test('rapid catalog filters converge without stale cards or reflow state', async ({ page }) => {
  await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
  await expect(page.locator('.project-sample')).toHaveCount(7)

  const categoryFilter = page.locator('#catalog-business-category')
  await categoryFilter.selectOption('commerce')
  await page.waitForTimeout(30)
  await categoryFilter.selectOption('')
  await page.waitForTimeout(30)
  await page.locator('#catalog-business-subcategory').selectOption('pet-retail')
  await page.waitForTimeout(30)
  await page.locator('#catalog-business-subcategory').selectOption('')
  await page.waitForTimeout(500)

  await expect(page.locator('.project-sample')).toHaveCount(7)
  await expect(page.locator('[data-catalog-results="immediate"]')).toBeVisible()
  await expect(
    page.locator(
      '.project-flow-enter-active, .project-flow-leave-active, .project-flow-reflow, .catalog-empty-enter-active',
    ),
  ).toHaveCount(0)

  const state = await page.evaluate(() => ({
    scrollY,
    cards: Array.from(document.querySelectorAll('.project-sample')).map((card) => ({
      opacity: getComputedStyle(card).opacity,
      transform: getComputedStyle(card).transform,
      slug: card.dataset.projectSlug,
    })),
  }))
  expect(state.scrollY).toBe(0)
  expect(new Set(state.cards.map((card) => card.slug)).size).toBe(7)
  for (const card of state.cards) {
    expect(card.opacity).toBe('1')
    expect(card.transform).toBe('none')
  }
})

test('announces result counts beside search without moving focus', async ({ page }) => {
  await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
  const search = page.locator('#catalog-project-search')
  const status = page.locator('.rail-search-field .result-summary')

  await expect(status).toHaveAttribute('role', 'status')
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await expect(status).toHaveAttribute('aria-atomic', 'true')
  await expect(status).toHaveText('共 7 个项目')

  await search.focus()
  await search.fill('宠物')
  await expect(status).toHaveText('显示 1 个项目')
  await expect(search).toBeFocused()

  await search.fill('不存在的项目')
  await expect(status).toHaveText('显示 0 个项目')
  await expect(search).toBeFocused()
  await expect(page.locator('.catalog-empty')).toBeVisible()
})

for (const viewport of entryViewports) {
  test(`a project card is one full-area link at ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()

    await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
    const card = page.locator('.project-sample').first()
    const link = card.locator('.project-card-link')
    const slug = await card.getAttribute('data-project-slug')
    await card.scrollIntoViewIfNeeded()
    await expect(card.locator('a')).toHaveCount(1)

    const hitAreas = await link.evaluate((element) => {
      const rect = element.getBoundingClientRect()
      const selectors = ['.sample-screen img', '.sample-copy h2', '.sample-summary', '.sample-meta']
      return selectors.map((selector) => {
        const target = element.querySelector(selector)
        const targetRect = target.getBoundingClientRect()
        const hit = document
          .elementFromPoint(
            targetRect.left + targetRect.width / 2,
            targetRect.top + targetRect.height / 2,
          )
          ?.closest('.project-card-link')
        return hit === element && targetRect.width > 0 && targetRect.height > 0
      })
    })
    expect(hitAreas).toEqual([true, true, true, true])

    const targetSelectors = ['.sample-screen img', 'h2', '.sample-summary', '.sample-meta']
    for (const selector of targetSelectors) {
      await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
      const currentCard = page.locator(`.project-sample[data-project-slug="${slug}"]`)
      await currentCard.scrollIntoViewIfNeeded()
      await currentCard.locator(selector).click()
      await expect(page).toHaveURL(`${portfolioUrl}/projects/${slug}`)
    }

    await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
    const blankCard = page.locator(`.project-sample[data-project-slug="${slug}"]`)
    await blankCard.scrollIntoViewIfNeeded()
    const blankLink = blankCard.locator('.project-card-link')
    const box = await blankLink.boundingBox()
    await page.mouse.click(box.x + box.width - 3, box.y + box.height - 3)
    await expect(page).toHaveURL(`${portfolioUrl}/projects/${slug}`)

    await context.close()
  })
}

test('keyboard Enter and modified activation preserve the single full-card link', async ({
  context,
  page,
}) => {
  await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
  const card = page.locator('.project-sample[data-project-slug="travel-gear-store"]')
  await card.scrollIntoViewIfNeeded()
  const link = card.locator('.project-card-link')

  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`${portfolioUrl}/projects/travel-gear-store`)
  await expect(page.locator('#case-title')).toBeFocused()

  await page.locator('.back-link').click()
  await expect(page).toHaveURL(`${portfolioUrl}/projects`)
  await expect(
    page.locator('.project-sample[data-project-slug="travel-gear-store"] .project-card-link'),
  ).toBeFocused()

  const popupPromise = context.waitForEvent('page')
  await page
    .locator('.project-sample[data-project-slug="travel-gear-store"] .project-card-link')
    .click({ modifiers: ['Control'] })
  const popup = await popupPromise
  await popup.waitForLoadState('domcontentloaded')
  await expect(popup).toHaveURL(`${portfolioUrl}/projects/travel-gear-store`)
  await expect(page).toHaveURL(`${portfolioUrl}/projects`)
  await popup.close()
})

for (const viewport of entryViewports) {
  test(`first-entry motion plays once without blocking controls at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      window.__catalogEntryAnimations = []
      document.addEventListener(
        'animationstart',
        (event) => {
          if (
            !(event.target instanceof Element) ||
            !event.target.matches('.project-sample.is-entry-card, .control-rail')
          ) {
            return
          }
          const style = getComputedStyle(event.target)
          window.__catalogEntryAnimations.push({
            animationName: style.animationName,
            opacity: Number(style.opacity),
            pointerEvents: style.pointerEvents,
            target: event.target.matches('.project-sample') ? 'card' : 'rail',
          })
        },
        true,
      )
    })
    await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__catalogEntryAnimations.length >= 7)

    const initial = await page.evaluate(() => structuredClone(window.__catalogEntryAnimations))
    expect(initial).toHaveLength(7)
    expect(initial.every((entry) => entry.target === 'card')).toBe(true)
    expect(initial.every((entry) => entry.animationName === 'sample-enter')).toBe(true)
    expect(initial.every((entry) => entry.opacity > 0)).toBe(true)
    expect(initial.every((entry) => entry.pointerEvents !== 'none')).toBe(true)
    expect(
      await page
        .locator('.catalog-shell > .control-rail')
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe('none')

    await page
      .locator('.project-sample[data-project-slug="travel-gear-store"] .project-card-link')
      .click()
    await expect(page).toHaveURL(`${portfolioUrl}/projects/travel-gear-store`)
    await page.locator('.back-link').click()
    await expect(page).toHaveURL(`${portfolioUrl}/projects`)
    await expect(page.locator('.catalog-shell')).not.toHaveClass(/is-first-entry/)
    await expect(page.locator('.project-sample.is-entry-card')).toHaveCount(0)
    expect(await page.evaluate(() => window.__catalogEntryAnimations.length)).toBe(7)
    await context.close()
  })

  test(`reduced-motion first entry is an in-place fade at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      window.__catalogReducedFades = []
      document.addEventListener(
        'animationstart',
        (event) => {
          if (!(event.target instanceof Element)) {
            return
          }
          const style = getComputedStyle(event.target)
          if (style.animationName === 'catalog-reduced-fade') {
            window.__catalogReducedFades.push({
              name: style.animationName,
              opacity: Number(style.opacity),
              pointerEvents: style.pointerEvents,
              transform: style.transform,
              target: event.target.matches('.project-sample') ? 'card' : 'rail',
            })
          }
        },
        true,
      )
    })
    await page.route('**/projects', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        'data-show-after="150"',
        'data-show-after="5000"',
      )
      await route.fulfill({ response, body })
    })
    await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__catalogReducedFades.length >= 7)

    const states = await page.evaluate(() => window.__catalogReducedFades)
    expect(states).toHaveLength(7)
    expect(states.every((state) => state.target === 'card')).toBe(true)
    for (const state of states) {
      expect(state.name).toBe('catalog-reduced-fade')
      expect(state.opacity).toBeGreaterThan(0)
      expect(state.pointerEvents).not.toBe('none')
      expect(state.transform).toBe('none')
    }
    await context.close()
  })
}
