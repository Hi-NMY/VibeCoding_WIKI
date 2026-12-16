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
  test(`catalog first visit mounts the persistent portfolio header at ${viewport.name}`, async ({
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

    expect(result.hasHeader).toBe(true)
    expect(headerFrames.length).toBeGreaterThan(0)
    expect(headerMutations.length).toBeGreaterThan(0)
    expect(result.frames.length).toBeGreaterThan(2)
    expect(catalogFrames.length).toBeGreaterThan(1)
    await expect(page).toHaveURL(`${portfolioUrl}/projects`)

    await context.close()
  })
}

test('root redirect resolves directly into the catalog with the persistent header', async ({
  page,
}) => {
  await recordMountFrames(page)
  await page.goto(`${portfolioUrl}/`, { waitUntil: 'domcontentloaded' })
  const result = await readMountFrames(page, '.catalog-shell')

  expect(result.hasHeader).toBe(true)
  expect(result.frames.filter((frame) => frame.header).length).toBeGreaterThan(0)
  await expect(page).toHaveURL(`${portfolioUrl}/projects`)
})

test('project detail mounts its intentional header with the resolved shell', async ({ page }) => {
  await recordMountFrames(page)
  await page.goto(`${portfolioUrl}/projects/travel-gear-store`, {
    waitUntil: 'domcontentloaded',
  })
  const result = await readMountFrames(page, '.case-page')

  const mountedEntries = [...result.mutations, ...result.frames].filter(
    (entry) => entry.appChildren > 0,
  )
  expect(result.hasHeader).toBe(true)
  expect(mountedEntries.length).toBeGreaterThan(1)
  expect(mountedEntries.filter((entry) => entry.header && !entry.detail)).toHaveLength(0)
})

test('rapid catalog filters converge without stale cards or reflow state', async ({ page }) => {
  await page.goto(`${portfolioUrl}/projects`, { waitUntil: 'networkidle' })
  await expect(page.locator('.project-sample')).toHaveCount(7)

  const businessFilter = page.locator('.rail-field select').first()
  await businessFilter.selectOption({ label: '电商商城' })
  await page.waitForTimeout(30)
  await businessFilter.selectOption({ label: '全部业务' })
  await page.waitForTimeout(30)
  await businessFilter.selectOption({ label: '宠物零售' })
  await page.waitForTimeout(30)
  await businessFilter.selectOption({ label: '全部业务' })
  await page.waitForTimeout(500)

  await expect(page.locator('.project-sample')).toHaveCount(7)
  await expect(
    page.locator('.project-flow-enter-active, .project-flow-leave-active, .project-flow-reflow'),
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
