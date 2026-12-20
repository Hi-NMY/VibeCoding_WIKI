import { expect, test } from '@playwright/test'

const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

function controlledDemoDocument({ readyDelay = 0 } = {}) {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <style>
      html, body { width: 100%; height: 100%; margin: 0; background: #2c5dff; color: white; }
      #demo-owned-header { box-sizing: border-box; height: 72px; padding: 18px; font: 24px sans-serif; }
      main { display: grid; min-height: calc(100% - 72px); place-items: center; font: 56px sans-serif; }
    </style>
  </head>
  <body>
    <header id="demo-owned-header">Controlled demo header</header>
    <main>Controlled demonstration first frame</main>
    <script>
      const params = new URLSearchParams(location.search)
      const requestId = params.get('previewRequest')
      const projectSlug = params.get('portfolioProject')
      const side = params.get('portfolioSide')
      window.addEventListener('message', (event) => {
        const message = event.data
        if (message?.type !== 'portfolio:preview:reset' || message.version !== 1) return
        window.parent.postMessage({
          type: 'portfolio:preview:reset-ack',
          version: 1,
          requestId: message.requestId,
          projectSlug,
          side,
          ok: true,
          message: '',
        }, '*')
      })
      window.setTimeout(() => {
        window.parent.postMessage({
          type: 'portfolio:preview:ready',
          version: 1,
          requestId,
          projectSlug,
          side,
        }, '*')
      }, ${readyDelay})
    </script>
  </body>
</html>`
}

async function installControlledDemo(page, { readyDelay = 0 } = {}) {
  const requests = []
  page.on('request', (request) => {
    if (request.url().includes('/demos/pet-toy-store/')) {
      requests.push(request.url())
    }
  })
  await page.route('**/demos/pet-toy-store/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: controlledDemoDocument({ readyDelay }),
    })
  })
  return requests
}

async function installMaskProbe(page) {
  await page.addInitScript(() => {
    window.__portfolioMasks = []
    const original = document.startViewTransition?.bind(document)
    if (!original) {
      return
    }
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value(callback) {
        const root = document.documentElement
        const record = {
          direction: root.dataset.portfolioMask,
          x: Number.parseFloat(root.style.getPropertyValue('--portfolio-mask-x')),
          y: Number.parseFloat(root.style.getPropertyValue('--portfolio-mask-y')),
          width: Number.parseFloat(root.style.getPropertyValue('--portfolio-mask-width')),
          height: Number.parseFloat(root.style.getPropertyValue('--portfolio-mask-height')),
          ready: {},
          mid: {},
          late: {},
        }
        window.__portfolioMasks.push(record)
        const transition = original(callback)
        const readLayer = (pseudo) => {
          const style = getComputedStyle(root, pseudo)
          return {
            animationName: style.animationName,
            clipPath: style.clipPath,
            opacity: Number.parseFloat(style.opacity),
            zIndex: Number.parseFloat(style.zIndex),
          }
        }
        const readLayers = () => ({
          old: readLayer('::view-transition-old(root)'),
          new: readLayer('::view-transition-new(root)'),
        })
        transition.ready
          .then(() => {
            record.ready = readLayers()
            window.setTimeout(() => {
              record.mid = readLayers()
            }, 110)
            window.setTimeout(
              () => {
                record.late = readLayers()
              },
              record.direction === 'back' ? 205 : 290,
            )
          })
          .catch(() => {})
        return transition
      },
    })
  })
}

async function readMasks(page) {
  return page.evaluate(() => window.__portfolioMasks.map((entry) => ({ ...entry })))
}

function splitTopLevel(value, delimiter) {
  const parts = []
  let depth = 0
  let start = 0
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index]
    if (character === '(') {
      depth += 1
    } else if (character === ')') {
      depth -= 1
    } else if (character === delimiter && depth === 0) {
      parts.push(value.slice(start, index).trim())
      start = index + 1
    }
  }
  parts.push(value.slice(start).trim())
  return parts.filter(Boolean)
}

function evaluateClipCoordinate(expression, axisSize) {
  const compact = expression.replace(/\s+/g, '').replace(/^calc\((.*)\)$/, '$1')
  const terms = compact.match(/[+-]?\d+(?:\.\d+)?(?:%|px)/g) ?? []
  return terms.reduce((total, term) => {
    const value = Number.parseFloat(term)
    return total + (term.endsWith('%') ? (value / 100) * axisSize : value)
  }, 0)
}

function polygonBounds(clipPath, viewport) {
  const text = String(clipPath)
  if (!text.startsWith('polygon(')) {
    return null
  }
  const body = text.slice('polygon('.length, -1)
  const points = splitTopLevel(body, ',').map((point) => {
    const [x, y] = splitTopLevel(point, ' ')
    return [evaluateClipCoordinate(x, viewport.width), evaluateClipCoordinate(y, viewport.height)]
  })
  if (!points.length) {
    return null
  }
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  }
}

async function waitForMaskToSettle(page) {
  await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
}

async function openProject(page, slug) {
  const card = page.locator(`.project-sample[data-project-slug="${slug}"]`)
  await card.scrollIntoViewIfNeeded()
  await card.locator('.project-card-link').click()
  await expect(page).toHaveURL(new RegExp(`/projects/${slug}$`))
}

for (const viewport of viewports) {
  test.describe(`portfolio mask navigation at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test('uses an exact-rectangle forward mask and seamless card return', async ({ page }) => {
      await installMaskProbe(page)
      await page.goto('/projects', { waitUntil: 'networkidle' })
      const slug = 'pet-toy-store'
      const card = page.locator(`.project-sample[data-project-slug="${slug}"]`)
      await card.scrollIntoViewIfNeeded()
      const source = await card.locator('.sample-screen img').boundingBox()
      await card.locator('.project-card-link').click()
      await expect(page).toHaveURL(`/projects/${slug}`)

      await expect
        .poll(async () => (await readMasks(page))[0]?.ready.new?.animationName)
        .toBe('portfolio-mask-forward')
      await waitForMaskToSettle(page)
      const forward = (await readMasks(page))[0]
      expect(forward.direction).toBe('forward')
      expect(forward.x).toBeCloseTo(source.x, 0)
      expect(forward.y).toBeCloseTo(source.y, 0)
      expect(forward.width).toBeCloseTo(source.width, 0)
      expect(forward.height).toBeCloseTo(source.height, 0)
      expect(forward.ready.old.animationName).toBe('none')
      expect(forward.ready.new.zIndex).toBeGreaterThan(forward.ready.old.zIndex)
      expect(forward.ready.new.clipPath).toContain('polygon')
      expect(forward.mid.new.clipPath).toContain('polygon')
      const forwardStart = polygonBounds(forward.ready.new.clipPath, viewport)
      const forwardMid = polygonBounds(forward.mid.new.clipPath, viewport)
      expect(forwardStart.width).toBeCloseTo(source.width, 0)
      expect(forwardStart.height).toBeCloseTo(source.height, 0)
      expect(forwardMid.width).toBeGreaterThan(forwardStart.width)
      expect(forwardMid.height).toBeGreaterThan(forwardStart.height)

      const detailImage = await page.locator('.case-screenshot img').evaluate((element) => {
        const style = getComputedStyle(element)
        const rect = element.getBoundingClientRect()
        return {
          fit: style.objectFit,
          transform: style.transform,
          width: rect.width,
          height: rect.height,
        }
      })
      expect(detailImage.fit).toBe('contain')
      expect(detailImage.transform).toBe('none')
      expect(detailImage.width).toBeGreaterThan(0)
      expect(detailImage.height).toBeGreaterThan(0)
      await expect(page.locator('.project-visual-host')).toHaveCount(0)

      await page.locator('.back-link').click()
      await expect(page).toHaveURL('/projects')
      await expect
        .poll(async () => (await readMasks(page))[1]?.ready.old?.animationName)
        .toBe('portfolio-mask-back')
      await waitForMaskToSettle(page)
      const back = (await readMasks(page))[1]
      expect(back.direction).toBe('back')
      expect(back.x).toBeCloseTo(source.x, 0)
      expect(back.y).toBeCloseTo(source.y, 0)
      expect(back.ready.old.zIndex).toBeGreaterThan(back.ready.new.zIndex)
      expect(back.ready.new.animationName).toBe('none')
      expect(back.ready.new.clipPath).toBe('none')
      expect(back.ready.old.clipPath).toContain('polygon')
      const backStart = polygonBounds(back.ready.old.clipPath, viewport)
      const backMid = polygonBounds(back.mid.old.clipPath, viewport)
      const backLate = polygonBounds(back.late.old.clipPath, viewport)
      expect(backStart.width).toBeGreaterThanOrEqual(viewport.width)
      expect(backStart.height).toBeGreaterThanOrEqual(viewport.height)
      expect(backMid.width).toBeLessThan(backStart.width)
      expect(backMid.width).toBeGreaterThan(source.width)
      expect(backMid.height).toBeLessThan(backStart.height)
      expect(backMid.height).toBeGreaterThan(source.height)
      expect(backLate.width).toBeCloseTo(source.width, 0)
      expect(backLate.height).toBeCloseTo(source.height, 0)
      expect(back.late.old.opacity).toBeLessThan(1)
      await expect(card.locator('.project-card-link')).toBeFocused()
      await expect(page.locator('.project-visual-host')).toHaveCount(0)
    })

    test('restores filtered results, scroll and focus before the reverse handoff', async ({
      page,
    }) => {
      await installMaskProbe(page)
      await page.goto('/projects', { waitUntil: 'networkidle' })
      if (await page.locator('.mobile-filter-toggle').isVisible()) {
        await page.locator('.mobile-filter-toggle').click()
      }
      await page.locator('.rail-select-shell select').first().selectOption({ label: '电商商城' })
      await expect(page.locator('.project-sample')).toHaveCount(3)
      const card = page.locator('.project-sample[data-project-slug="pet-toy-store"]')
      await card.scrollIntoViewIfNeeded()
      const savedScrollY = await page.evaluate(() => scrollY)
      await card.locator('.project-card-link').click()
      await expect(page).toHaveURL('/projects/pet-toy-store')
      await page.locator('.back-link').click()
      await expect(page).toHaveURL('/projects')

      await expect(page.locator('.rail-select-shell select').first()).toHaveValue('电商商城')
      await expect(page.locator('.project-sample')).toHaveCount(3)
      await expect(card.locator('.project-card-link')).toBeFocused()
      await expect.poll(async () => (await readMasks(page)).at(-1)?.direction).toBe('back')
      await waitForMaskToSettle(page)
      const restored = await page.evaluate(() => {
        const image = document.querySelector(
          '[data-project-visual="catalog"][data-project-slug="pet-toy-store"]',
        )
        const rect = image.getBoundingClientRect()
        return {
          scrollY,
          visible: rect.top >= 0 && rect.bottom <= innerHeight,
        }
      })
      expect(restored.visible).toBe(true)
      if (viewport.name === 'desktop') {
        expect(Math.abs(restored.scrollY - savedScrollY)).toBeLessThanOrEqual(2)
      } else {
        expect(restored.scrollY).toBeGreaterThan(0)
      }
    })

    test('retargets rapid forward/back interruption and converges on the latest URL', async ({
      page,
    }) => {
      await installMaskProbe(page)
      await page.goto('/projects', { waitUntil: 'networkidle' })
      await openProject(page, 'pet-toy-store')
      await page.waitForTimeout(30)
      await page.evaluate(() => document.querySelector('.back-link').click())
      await expect(page).toHaveURL('/projects')
      await expect.poll(async () => (await readMasks(page)).at(-1)?.direction).toBe('back')
      await waitForMaskToSettle(page)

      await openProject(page, 'travel-gear-store')
      await waitForMaskToSettle(page)
      await expect(page.locator('.case-screenshot img')).toHaveAttribute(
        'data-project-slug',
        'travel-gear-store',
      )
      await expect(page.locator('#case-title')).toContainText('旅游装备商城')
      await expect(page.locator('.project-visual-host')).toHaveCount(0)
      expect((await readMasks(page)).map((entry) => entry.direction).slice(-3)).toEqual([
        'forward',
        'back',
        'forward',
      ])
    })

    test('renders directly when image decoding is slow or fails', async ({ browser }) => {
      const slowContext = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      })
      const slowPage = await slowContext.newPage()
      await slowPage.route('**/*pet-toy-store*.png', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1_200))
        await route.continue()
      })
      await slowPage.goto('/projects', { waitUntil: 'domcontentloaded' })
      await expect(slowPage.locator('#portfolio-load-screen')).toHaveCount(0)
      const slowLink = slowPage.locator(
        '.project-sample[data-project-slug="pet-toy-store"] .project-card-link',
      )
      await slowLink.scrollIntoViewIfNeeded()
      await slowLink.evaluate((element) => element.click())
      await expect(slowPage).toHaveURL('/projects/pet-toy-store')
      await expect(slowPage.locator('#case-title')).toBeFocused({ timeout: 1_000 })
      await expect(slowPage.locator('html')).not.toHaveAttribute('data-portfolio-mask')
      await expect(slowPage.locator('.project-visual-host')).toHaveCount(0)
      await slowContext.close()

      const failedContext = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      })
      const failedPage = await failedContext.newPage()
      await failedPage.route('**/*travel-gear-store*.png', (route) =>
        route.fulfill({ status: 404, contentType: 'text/plain', body: 'missing' }),
      )
      await failedPage.goto('/projects', { waitUntil: 'networkidle' })
      await expect(failedPage.locator('#portfolio-load-screen')).toHaveCount(0)
      const failedLink = failedPage.locator(
        '.project-sample[data-project-slug="travel-gear-store"] .project-card-link',
      )
      await failedLink.scrollIntoViewIfNeeded()
      await failedLink.click()
      await expect(failedPage).toHaveURL('/projects/travel-gear-store')
      await expect(failedPage.locator('#case-title')).toBeFocused()
      await expect(failedPage.locator('html')).not.toHaveAttribute('data-portfolio-mask')
      expect(
        await failedPage.locator('.case-screenshot img').evaluate((image) => image.naturalWidth),
      ).toBe(0)
      await failedContext.close()
    })

    test('bypasses masks under reduced motion while preserving navigation and focus', async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()
      await installMaskProbe(page)
      await page.goto('/projects', { waitUntil: 'networkidle' })
      await openProject(page, 'pet-toy-store')
      await expect(page.locator('#case-title')).toBeFocused()
      await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
      expect(await readMasks(page)).toEqual([])
      await page.locator('.back-link').click()
      await expect(page).toHaveURL('/projects')
      await expect(
        page.locator('.project-sample[data-project-slug="pet-toy-store"] .project-card-link'),
      ).toBeFocused()
      await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
      expect(await readMasks(page)).toEqual([])
      await context.close()
    })
  })
}

test('preserves the independent preview handshake, 2560x1440 canvas and demo header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  const requests = await installControlledDemo(page, { readyDelay: 500 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await openProject(page, 'pet-toy-store')
  await waitForMaskToSettle(page)
  await page.getByRole('link', { name: '打开用户端' }).click()

  await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
  await expect(page.locator('.site-header')).toHaveCount(0)
  await expect(page.locator('iframe.preview-frame')).toHaveCount(1)
  await expect(page.locator('iframe.preview-frame')).toHaveAttribute('src', /previewRequest=/)
  expect(requests).toHaveLength(1)
  await expect(page.locator('.preview-canvas')).toHaveAttribute('data-logical-width', '2560')
  await expect(page.locator('.preview-canvas')).toHaveAttribute('data-logical-height', '1440')
  const canvas = await page.locator('.preview-canvas').evaluate((element) => ({
    width: getComputedStyle(element).width,
    height: getComputedStyle(element).height,
  }))
  expect(canvas).toEqual({ width: '2560px', height: '1440px' })
  await expect(page.locator('.preview-project-cover')).toHaveClass(/is-revealed/, {
    timeout: 3_000,
  })
  const frame = page.frameLocator('iframe.preview-frame')
  await expect(frame.locator('#demo-owned-header')).toHaveText('Controlled demo header')
  await expect(frame.locator('#demo-owned-header')).toBeVisible()
})

test('direct detail and browser history settle without inventing a mask source', async ({
  page,
}) => {
  await installMaskProbe(page)
  await page.goto('/projects/pet-toy-store', { waitUntil: 'networkidle' })
  await expect(page.locator('#case-title')).toBeVisible()
  expect(await readMasks(page)).toEqual([])
  await page.locator('.back-link').click()
  await expect(page).toHaveURL('/projects')
  await expect(page.locator('.project-sample')).toHaveCount(7)
  await expect(page.locator('.site-header')).toHaveCount(0)
  expect(await readMasks(page)).toEqual([])

  await openProject(page, 'pet-toy-store')
  const masksBeforeBrowserTraversal = await readMasks(page)
  await page.goBack()
  await expect(page).toHaveURL('/projects')
  await page.goForward()
  await expect(page).toHaveURL('/projects/pet-toy-store')
  await expect(page.locator('#case-title')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
  await expect(page.locator('.project-visual-host')).toHaveCount(0)
  expect(await readMasks(page)).toHaveLength(masksBeforeBrowserTraversal.length)
})

test('brings the originating mobile card into view when viewport changes during detail', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await page.locator('.rail-select-shell select').first().selectOption({ label: '电商商城' })
  const card = page.locator('.project-sample[data-project-slug="pet-toy-store"]')
  await card.scrollIntoViewIfNeeded()
  await card.locator('.project-card-link').click()
  await expect(page).toHaveURL('/projects/pet-toy-store')
  await waitForMaskToSettle(page)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.back-link').click()
  await expect(page).toHaveURL('/projects')
  await expect(page.locator('.rail-select-shell select').first()).toHaveValue('电商商城')
  await expect(card.locator('.project-card-link')).toBeFocused()
  await expect(card.locator('.project-card-link')).toBeInViewport()
  await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
})

for (const viewport of viewports) {
  test(`uses safe detail and preview returns at ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects/pet-toy-store', { waitUntil: 'networkidle' })
    await expect(page.locator('.case-notice')).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('演示边界')
    const directLength = await page.evaluate(() => history.length)
    await page.locator('.back-link').click()
    await expect(page).toHaveURL('/projects')
    expect(await page.evaluate(() => history.length)).toBe(directLength)

    await openProject(page, 'pet-toy-store')
    await waitForMaskToSettle(page)
    const detailTargetScroll = await page.evaluate(() => {
      const maximum = Math.max(0, document.documentElement.scrollHeight - innerHeight)
      const target = Math.min(360, maximum)
      scrollTo(0, target)
      return target
    })
    const previewLink = page.locator('[data-preview-side="front"]')
    const modifiedPrevented = await previewLink.evaluate((element) => {
      const event = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
      })
      element.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(modifiedPrevented).toBe(false)

    await previewLink.click()
    await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
    await expect(page.locator('.preview-disclosure')).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('线上演示仅使用前端 mock 数据')
    const previewPosition = await page.evaluate(() => history.state.position)
    await page.locator('[data-portfolio-return="preview"]').first().click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    expect(await page.evaluate(() => history.state.position)).toBe(previewPosition - 1)
    expect(Math.abs((await page.evaluate(() => scrollY)) - detailTargetScroll)).toBeLessThanOrEqual(
      2,
    )
    await expect(page.locator('[data-preview-side="front"]')).toBeFocused()
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')

    await page.locator('[data-preview-side="front"]').click()
    await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
    await page.locator('[data-portfolio-return="preview"]').first().click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    await expect(page.locator('[data-preview-side="admin"]')).toBeVisible()

    const modifiedBackPrevented = await page.locator('.back-link').evaluate((element) => {
      const event = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
      })
      element.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(modifiedBackPrevented).toBe(false)

    await page.goto('/preview/pet-toy-store/front?start=1', { waitUntil: 'domcontentloaded' })
    const directPreviewLength = await page.evaluate(() => history.length)
    await page.locator('[data-portfolio-return="preview"]').first().click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    expect(await page.evaluate(() => history.length)).toBe(directPreviewLength)
    await context.close()
  })
}

for (const viewport of viewports) {
  test(`skips iframe joint-history entries on preview return at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await installControlledDemo(page)
    await page.goto('/projects', { waitUntil: 'networkidle' })
    await openProject(page, 'pet-toy-store')
    await waitForMaskToSettle(page)
    await page.locator('[data-preview-side="front"]').click()
    await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
    const entryHistoryLength = await page.evaluate(() => history.state.portfolioEntry.historyLength)
    const frame = page.frameLocator('iframe.preview-frame')
    await frame.locator('body').evaluate(() => {
      location.hash = '#/iframe-one'
    })
    await page.waitForTimeout(50)
    await frame.locator('body').evaluate(() => {
      location.hash = '#/iframe-two'
    })
    await page.waitForTimeout(50)
    expect(await page.evaluate(() => history.length)).toBeGreaterThan(entryHistoryLength)
    const previewPosition = await page.evaluate(() => history.state.position)

    await page.locator('[data-portfolio-return="preview"]').first().click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    expect(await page.evaluate(() => history.state.position)).toBe(previewPosition - 1)
    await expect(page.locator('[data-preview-side="admin"]')).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
    await context.close()
  })
}

for (const viewport of viewports) {
  test(`restores independent catalog history entries at ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects', { waitUntil: 'networkidle' })

    if (await page.locator('.mobile-filter-toggle').isVisible()) {
      await page.locator('.mobile-filter-toggle').click()
    }
    await page.locator('.rail-select-shell select').first().selectOption({ label: '电商商城' })
    await expect(page.locator('.project-sample')).toHaveCount(3)
    const firstCard = page.locator('.project-sample[data-project-slug="pet-toy-store"]')
    await firstCard.scrollIntoViewIfNeeded()
    const firstScrollY = await page.evaluate(() => scrollY)
    await firstCard.locator('.project-card-link').click()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    await waitForMaskToSettle(page)

    await page.goto('/projects', { waitUntil: 'networkidle' })
    if (await page.locator('.mobile-filter-toggle').isVisible()) {
      await page.locator('.mobile-filter-toggle').click()
    }
    await page.locator('.rail-select-shell select').first().selectOption({ label: '户外露营' })
    await expect(page.locator('.project-sample')).toHaveCount(1)
    const secondCard = page.locator('.project-sample[data-project-slug="camping-gear-marketplace"]')
    await secondCard.scrollIntoViewIfNeeded()
    await secondCard.locator('.project-card-link').click()
    await expect(page).toHaveURL('/projects/camping-gear-marketplace')
    await waitForMaskToSettle(page)

    await page.goBack()
    await expect(page).toHaveURL('/projects')
    await expect(page.locator('.rail-select-shell select').first()).toHaveValue('户外露营')
    await expect(page.locator('.project-sample')).toHaveCount(1)
    await expect(secondCard.locator('.project-card-link')).toBeFocused()
    await expect(secondCard).toBeInViewport()

    await page.goBack()
    await expect(page).toHaveURL('/projects/pet-toy-store')
    await page.goBack()
    await expect(page).toHaveURL('/projects')
    await expect(page.locator('.rail-select-shell select').first()).toHaveValue('电商商城')
    await expect(page.locator('.project-sample')).toHaveCount(3)
    await expect(firstCard).toBeInViewport()
    if (viewport.name === 'desktop') {
      expect(Math.abs((await page.evaluate(() => scrollY)) - firstScrollY)).toBeLessThanOrEqual(2)
    }
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
    await context.close()
  })
}

for (const viewport of viewports) {
  test(`settles refresh, malformed state, pageshow, and unknown routes at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects', { waitUntil: 'networkidle' })
    await page.evaluate(() => {
      history.replaceState(
        {
          ...history.state,
          portfolioEntry: { version: 1, search: 'legacy' },
        },
        '',
        location.href,
      )
    })
    await page.reload({ waitUntil: 'networkidle' })
    await expect(page.locator('.project-sample')).toHaveCount(7)
    expect(await page.locator('input[type="search"]').inputValue()).toBe('')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')

    await page.goto('/projects/pet-toy-store', { waitUntil: 'networkidle' })
    await page.reload({ waitUntil: 'networkidle' })
    await expect(page.locator('#case-title')).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await expect(page.locator('#case-title')).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')

    await page.goto('/projects/not-a-project', { waitUntil: 'networkidle' })
    await expect(page.locator('main')).toContainText('未找到这个项目')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')

    await page.goto('/preview/pet-toy-store/unknown', { waitUntil: 'networkidle' })
    await expect(page.locator('main')).toContainText('无法打开演示')
    await expect(page.locator('html')).not.toHaveAttribute('data-portfolio-mask')
    await context.close()
  })
}

for (const viewport of viewports) {
  test(`author drawer is anchored to the visible rail boundary at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    await page.goto('/projects', { waitUntil: 'networkidle' })
    const narrow = viewport.width <= 900
    if (narrow) {
      await page.locator('.mobile-filter-toggle').click()
      await expect(page.locator('.rail-content')).toBeVisible()
    }
    await page.evaluate(() => window.scrollTo(0, 180))
    const gridBefore = await page.locator('.project-waterfall').boundingBox()
    const entry = page.locator('.author-entry')
    await entry.click()

    const dialog = page.locator('dialog.author-dialog')
    const panel = dialog.locator('.author-panel')
    await expect(dialog).toBeVisible()
    await expect
      .poll(() => panel.evaluate((element) => getComputedStyle(element).transform))
      .toBe('none')
    if (narrow) {
      await expect(page.locator('.rail-content')).toBeHidden()
    }

    const layout = await page.evaluate(() => {
      const read = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return {
          x: rect.x,
          y: rect.y,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        }
      }
      const panelElement = document.querySelector('.author-panel')
      return {
        rail: read('.control-rail'),
        dialog: read('dialog.author-dialog'),
        scrim: read('.author-scrim'),
        panel: read('.author-panel'),
        shadow: getComputedStyle(panelElement).boxShadow,
        overflow: document.body.style.overflow,
      }
    })
    expect(layout.rail.y).toBeCloseTo(0, 0)
    expect(layout.overflow).toBe('hidden')
    expect(layout.shadow).toContain('18px 0px 28px -10px')
    if (!narrow) {
      expect(layout.rail.x).toBeCloseTo(0, 0)
      expect(layout.rail.height).toBeCloseTo(viewport.height, 0)
      expect(layout.dialog.x).toBeCloseTo(layout.rail.right, 0)
      expect(layout.dialog.y).toBeCloseTo(0, 0)
      expect(layout.dialog.right).toBeCloseTo(viewport.width, 0)
      expect(layout.dialog.bottom).toBeCloseTo(viewport.height, 0)
      expect(layout.scrim.x).toBeCloseTo(layout.rail.right, 0)
      expect(layout.scrim.y).toBeCloseTo(0, 0)
      expect(layout.panel.x).toBeCloseTo(layout.rail.right, 0)
      expect(layout.panel.y).toBeCloseTo(0, 0)
      expect(layout.panel.width).toBeCloseTo(440, 0)
      expect(layout.panel.height).toBeCloseTo(viewport.height, 0)
    } else {
      expect(layout.rail.x).toBeCloseTo(0, 0)
      expect(layout.rail.width).toBeCloseTo(viewport.width, 0)
      expect(layout.dialog.x).toBeCloseTo(0, 0)
      expect(layout.dialog.y).toBeCloseTo(layout.rail.bottom, 0)
      expect(layout.dialog.right).toBeCloseTo(viewport.width, 0)
      expect(layout.dialog.bottom).toBeCloseTo(viewport.height, 0)
      expect(layout.scrim.x).toBeCloseTo(0, 0)
      expect(layout.scrim.y).toBeCloseTo(layout.rail.bottom, 0)
      expect(layout.scrim.bottom).toBeCloseTo(viewport.height, 0)
      expect(layout.panel.right).toBeCloseTo(viewport.width, 0)
      expect(layout.panel.y).toBeCloseTo(layout.rail.bottom, 0)
      expect(layout.panel.bottom).toBeCloseTo(viewport.height, 0)
      expect(layout.panel.width).toBeCloseTo(viewport.width - 24, 0)
    }

    await expect(dialog).not.toContainText('关注方向')
    await expect(dialog).toContainText('微信')
    await expect(dialog).toContainText('niuniubumadaima')
    await expect(dialog).toContainText('小红书')
    await expect(dialog).toContainText('牛牛VibeCoding')
    await expect(dialog).not.toContainText('GitHub')
    await expect(dialog.locator('a[href*="github"], .author-github-link')).toHaveCount(0)
    await expect(dialog.locator('.author-avatar')).toHaveAttribute('alt', 'Hi-NMY 的头像')
    await expect(dialog.locator('.author-focus-list')).toHaveCount(0)
    await expect(page.locator('.author-panel-close')).toBeFocused()

    const gridAfter = await page.locator('.project-waterfall').boundingBox()
    expect(gridAfter.width).toBeCloseTo(gridBefore.width, 0)
    const scrollBefore = await page.evaluate(() => scrollY)
    await page.mouse.wheel(0, 500)
    await page.waitForTimeout(80)
    expect(await page.evaluate(() => scrollY)).toBeCloseTo(scrollBefore, 0)

    const closeButton = dialog.locator('.author-panel-close')
    await closeButton.focus()
    await page.keyboard.press('Tab')
    await expect(closeButton).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(closeButton).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(entry).toBeFocused()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
    if (narrow) {
      await expect(page.locator('.rail-content')).toBeVisible()
    }

    await entry.click()
    await expect(dialog).toBeVisible()
    await expect
      .poll(() => panel.evaluate((element) => getComputedStyle(element).transform))
      .toBe('none')
    if (!narrow) {
      await page.mouse.click(viewport.width - 6, 20)
    } else {
      const dialogTop = await dialog.evaluate((element) => element.getBoundingClientRect().top)
      await page.mouse.click(6, dialogTop + 20)
    }
    await expect(dialog).toBeHidden()
    await expect(entry).toBeFocused()

    await entry.click()
    await closeButton.click()
    await entry.click()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(entry).toBeFocused()
    expect(await page.locator('dialog.author-dialog').count()).toBe(1)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await entry.click()
    const reduced = await panel.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        transform: style.transform,
        transitionProperty: style.transitionProperty,
      }
    })
    expect(reduced.transform).toBe('none')
    expect(reduced.transitionProperty).not.toContain('transform')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await context.close()
  })
}
