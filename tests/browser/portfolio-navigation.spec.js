import { expect, test } from '@playwright/test'

const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

function controlledDemoDocument({ delay = 0 } = {}) {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>Controlled portfolio demonstration</title>
    <style>
      html, body { width: 100%; height: 100%; margin: 0; background: #2c5dff; color: white; }
      body { display: grid; place-items: center; font: 64px sans-serif; }
    </style>
  </head>
  <body>
    Controlled demonstration first frame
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
      }, ${delay})
    </script>
  </body>
</html>`
}

async function installControlledDemo(page, { readyDelay = 0 } = {}) {
  const state = {
    requests: [],
    requestedWhileVisualTraveling: false,
  }
  page.on('request', (request) => {
    if (request.url().includes('/demos/pet-toy-store/')) {
      state.requests.push(request.url())
    }
  })
  await page.route('**/demos/pet-toy-store/**', async (route) => {
    const phase = await page
      .evaluate(() => document.querySelector('.app-shell')?.dataset.projectVisualPhase)
      .catch(() => false)
    if (phase === 'waiting' || phase === 'traveling') {
      state.requestedWhileVisualTraveling = true
    }
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: controlledDemoDocument({ delay: readyDelay }),
    })
  })
  return state
}

async function openPetProject(page) {
  const link = page.locator('[data-project-slug="pet-toy-store"] .project-open')
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
}

for (const viewport of viewports) {
  test.describe(`portfolio seamless navigation at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test('keeps the persistent frame and carries one project visual to detail', async ({
      page,
    }) => {
      await page.goto('/projects', { waitUntil: 'networkidle' })
      await page.evaluate(() => {
        window.__portfolioHeader = document.querySelector('.site-header')
        window.__portfolioShell = document.querySelector('.app-shell')
      })
      const headerBefore = await page.locator('.site-header').boundingBox()

      await openPetProject(page)
      const host = page.locator('.project-visual-host')
      await expect(host).toBeVisible()
      const travel = await host.evaluate((element) => ({
        transition: element.style.transition,
        transform: element.style.transform,
        clipPath: element.style.clipPath,
        width: element.style.width,
      }))
      expect(travel.transition).toContain('transform')
      expect(travel.transition).toContain('clip-path')
      expect(travel.transition).not.toContain('width')
      expect(travel.transition).not.toContain('height')
      expect(travel.clipPath).not.toBe('')
      expect(travel.width).toMatch(/px$/)
      expect(
        await page
          .locator('.case-lead .case-heading')
          .evaluate((element) => getComputedStyle(element).opacity),
      ).toBe('0')
      expect(
        await page.evaluate(
          () =>
            document.querySelector('.site-header') === window.__portfolioHeader &&
            document.querySelector('.app-shell') === window.__portfolioShell,
        ),
      ).toBe(true)
      expect(await page.locator('.site-header').boundingBox()).toEqual(headerBefore)

      await expect(host).toBeHidden({ timeout: 2_000 })
      await expect(page.locator('#case-title')).toBeFocused()
      await expect
        .poll(() =>
          page
            .locator('.case-lead .case-heading')
            .evaluate((element) => getComputedStyle(element).opacity),
        )
        .toBe('1')
      expect(
        await page.locator('#case-title').evaluate((element) => getComputedStyle(element).opacity),
      ).toBe('1')
    })

    test('restores the same filtered catalog entry, card and focus on return', async ({ page }) => {
      await page.goto('/projects', { waitUntil: 'networkidle' })
      const businessFilter = page.locator('.rail-field select').first()
      if (!(await businessFilter.isVisible())) {
        await page.locator('.mobile-filter-toggle').click()
      }
      await businessFilter.selectOption({ label: '电商商城' })
      await expect(page.locator('.project-sample')).toHaveCount(3)
      const link = page.locator('[data-project-slug="pet-toy-store"] .project-open')
      await page
        .locator('.project-sample[data-project-slug="pet-toy-store"]')
        .scrollIntoViewIfNeeded()
      const savedScrollY = await page.evaluate(() => scrollY)
      await link.dispatchEvent('click')
      await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })

      await page.locator('.back-link').click()
      await expect(page).toHaveURL(/\/projects$/)
      await expect(page.locator('.rail-field select').first()).toHaveValue('电商商城')
      await expect(page.locator('.project-sample')).toHaveCount(3)
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })
      await expect(page.locator('[data-project-slug="pet-toy-store"] .project-open')).toBeFocused()
      const restored = await page.evaluate(() => {
        const card = document
          .querySelector('[data-project-visual="catalog"][data-project-slug="pet-toy-store"]')
          .getBoundingClientRect()
        return {
          scrollY,
          fullyVisible: card.top >= 0 && card.bottom <= innerHeight,
        }
      })
      expect(restored.fullyVisible).toBe(true)
      if (viewport.name === 'desktop') {
        expect(Math.abs(restored.scrollY - savedScrollY)).toBeLessThanOrEqual(2)
      } else {
        expect(restored.scrollY).toBeGreaterThan(0)
      }
    })

    test('settles rapid reverse and reopen actions on the latest project', async ({ page }) => {
      await page.goto('/projects', { waitUntil: 'networkidle' })
      await openPetProject(page)
      await page.waitForTimeout(70)
      await page.evaluate(() => history.back())
      await expect(page).toHaveURL(/\/projects$/)

      const next = page.locator('[data-project-slug="travel-gear-store"] .project-open')
      await next.scrollIntoViewIfNeeded()
      await next.click()
      await expect(page).toHaveURL(/\/projects\/travel-gear-store$/)
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })
      expect(
        await page.locator('.project-visual-host').evaluate((element) => element.style.display),
      ).toBe('none')
      expect(await page.locator('.case-screenshot img').getAttribute('data-project-slug')).toBe(
        'travel-gear-store',
      )
      expect(await page.locator('#case-title').textContent()).toContain('旅游装备商城')
      expect(await page.locator('.project-visual-host').count()).toBe(1)
    })

    test('starts preview loading during a stable opaque stage and reveals the ready frame in place', async ({
      page,
    }) => {
      const demoState = await installControlledDemo(page, { readyDelay: 1_100 })
      await page.goto('/projects', { waitUntil: 'networkidle' })
      await openPetProject(page)
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })

      await page.getByRole('link', { name: '打开用户端' }).click()
      await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
      await expect(page.locator('.preview-stage')).toBeVisible()
      const stageBefore = await page.locator('.preview-stage').boundingBox()
      await expect(page.locator('.preview-project-cover figcaption')).toBeVisible()
      expect(
        await page.locator('.preview-project-cover').evaluate((element) => ({
          opacity: getComputedStyle(element).opacity,
          imageComplete: element.querySelector('img').complete,
          imageFit: getComputedStyle(element.querySelector('img')).objectFit,
        })),
      ).toEqual({ opacity: '1', imageComplete: true, imageFit: 'cover' })
      expect(
        await page
          .locator('.preview-frame')
          .evaluate((element) => getComputedStyle(element).opacity),
      ).toBe('0')
      expect(demoState.requests).toHaveLength(1)
      expect(demoState.requests[0]).toContain('previewRequest=')
      expect(demoState.requestedWhileVisualTraveling).toBe(true)

      await expect(page.locator('.preview-project-cover')).toHaveClass(/is-revealed/, {
        timeout: 3_000,
      })
      await expect(page.locator('.preview-project-cover figcaption')).toHaveCount(0)
      await expect
        .poll(() =>
          page.locator('.preview-frame').evaluate((element) => getComputedStyle(element).opacity),
        )
        .toBe('1')
      expect(await page.locator('.preview-stage').boundingBox()).toEqual(stageBefore)
    })

    test('supports direct, history and side-specific preview entries without a synthetic source', async ({
      page,
    }) => {
      await installControlledDemo(page)
      await page.goto('/projects/pet-toy-store')
      await expect(page.locator('#case-title')).toBeVisible()
      expect(
        await page
          .locator('.project-visual-host')
          .evaluate((element) => getComputedStyle(element).display),
      ).toBe('none')
      expect(
        await page
          .locator('.case-screenshot img')
          .evaluate((element) => getComputedStyle(element).visibility),
      ).toBe('visible')

      await page.goto('/preview/pet-toy-store/admin')
      await expect(page.locator('.preview-stage')).toBeVisible()
      await expect(page.locator('.preview-project-cover')).toHaveClass(/is-revealed/, {
        timeout: 2_000,
      })
      expect(
        await page
          .locator('.project-visual-host')
          .evaluate((element) => getComputedStyle(element).display),
      ).toBe('none')
      await expect(page.locator('iframe')).toHaveAttribute(
        'src',
        /portfolioSide=admin.*previewRequest=|previewRequest=.*portfolioSide=admin/,
      )

      await page.goto('/projects', { waitUntil: 'networkidle' })
      await openPetProject(page)
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })
      await page.getByRole('link', { name: '打开管理端' }).click()
      await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/admin')
      await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })
      await page.goBack()
      await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
      await page.goForward()
      await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/admin')
      await expect(page.locator('iframe')).toHaveAttribute('src', /portfolioSide=admin/)
      const sideButtons = page.locator('.side-switcher button')
      await sideButtons.nth(0).click()
      await sideButtons.nth(1).click()
      await expect(page.locator('iframe')).toHaveCount(1)
      await expect(page.locator('iframe')).toHaveAttribute('src', /portfolioSide=admin/)
      await expect(page.locator('.preview-project-cover')).toHaveClass(/is-revealed/, {
        timeout: 2_000,
      })
    })

    test('keeps keyboard focus and route changes immediate with reduced motion', async ({
      page,
    }) => {
      await installControlledDemo(page)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/projects', { waitUntil: 'networkidle' })
      const link = page.locator('[data-project-slug="pet-toy-store"] .project-open')
      await link.scrollIntoViewIfNeeded()
      await link.focus()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
      await expect(page.locator('#case-title')).toBeFocused()
      expect(
        await page.locator('.project-visual-host').evaluate((element) => ({
          display: getComputedStyle(element).display,
          transform: getComputedStyle(element).transform,
        })),
      ).toEqual({ display: 'none', transform: 'none' })
      expect(
        await page.locator('#case-title').evaluate((element) => ({
          opacity: getComputedStyle(element).opacity,
          transform: getComputedStyle(element).transform,
        })),
      ).toEqual({ opacity: '1', transform: 'none' })

      await page.getByRole('link', { name: '打开用户端' }).click()
      await expect(page).toHaveURL((url) => url.pathname === '/preview/pet-toy-store/front')
      expect(
        await page
          .locator('.project-visual-host')
          .evaluate((element) => getComputedStyle(element).display),
      ).toBe('none')
      await expect(page.locator('.preview-project-cover')).toHaveClass(/is-revealed/, {
        timeout: 2_000,
      })

      await page.locator('.back-link').click()
      await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
      await page.locator('.back-link').click()
      await expect(page).toHaveURL(/\/projects$/)
      await expect(page.locator('[data-project-slug="pet-toy-store"] .project-open')).toBeFocused()
    })
  })
}

test('brings the originating mobile card into view when the viewport shrinks during detail', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await page.locator('.rail-field select').first().selectOption({ label: '电商商城' })
  const source = page.locator('[data-project-slug="pet-toy-store"] .project-open')
  await page.locator('.project-sample[data-project-slug="pet-toy-store"]').scrollIntoViewIfNeeded()
  await source.dispatchEvent('click')
  await expect(page).toHaveURL(/\/projects\/pet-toy-store$/)
  await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.back-link').click()
  await expect(page).toHaveURL(/\/projects$/)
  await expect(page.locator('.project-visual-host')).toBeHidden({ timeout: 2_000 })
  await expect(page.locator('.rail-field select').first()).toHaveValue('电商商城')
  await expect(source).toBeFocused()
  await expect(source).toBeInViewport()
})

test('a directly opened detail returns to a fresh catalog instead of leaving the portfolio', async ({
  page,
}) => {
  await page.goto('/projects/pet-toy-store')
  await expect(page.locator('#case-title')).toBeVisible()
  await page.locator('.back-link').click()
  await expect(page).toHaveURL(/\/projects$/)
  await expect(page.locator('.site-header')).toBeVisible()
  await expect(page.locator('.project-sample')).toHaveCount(7)
})
