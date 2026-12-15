import { expect, test } from '@playwright/test'

import {
  assertNoPetToyPreviewProblems,
  assertPetToyCanvasFits,
  assertPetToyPreviewToolbarControls,
  collectPetToyPreviewProblems,
  openPetToyPreview,
  runPetToyAdminResetRegression,
  runPetToyFrontResetRegression,
  runPetToyFullscreenRegression,
  runPetToyNavigationRegression,
  waitForPetToyFrame,
} from './pet-toy-preview-helpers.js'

const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

function collectResponseProblems(page) {
  const failedRequests = []
  const badResponses = []
  const consoleErrors = []
  const pageErrors = []

  page.on('requestfailed', (request) => {
    failedRequests.push({
      url: request.url(),
      reason: request.failure()?.errorText,
    })
  })
  page.on('response', (response) => {
    if (response.status() >= 400) {
      badResponses.push({ url: response.url(), status: response.status() })
    }
  })
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text())
    }
  })
  page.on('pageerror', (error) => {
    pageErrors.push(error.message)
  })

  return { failedRequests, badResponses, consoleErrors, pageErrors }
}

for (const viewport of viewports) {
  test(`pet toy resets user auth and domain state at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectPetToyPreviewProblems(page, context)

    await runPetToyFrontResetRegression(page, problems)

    await context.close()
  })

  test(`pet toy resets admin auth and domain state at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectPetToyPreviewProblems(page, context)

    await runPetToyAdminResetRegression(page, problems)

    await context.close()
  })

  test(`pet toy fullscreen promotes only the demo stage at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectPetToyPreviewProblems(page, context)

    await runPetToyFullscreenRegression(page, problems)

    await context.close()
  })

  test(`pet toy keeps a 2560x1440 logical canvas without overflow at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectPetToyPreviewProblems(page, context)
    const frame = await openPetToyPreview(page, 'front')
    await waitForPetToyFrame(frame)

    await assertPetToyCanvasFits(page)
    await assertPetToyPreviewToolbarControls(page)
    assertNoPetToyPreviewProblems(problems)

    await context.close()
  })

  test(`pet toy keeps internal navigation and admin traversal inside the iframe at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectPetToyPreviewProblems(page, context)

    await runPetToyNavigationRegression(page, problems)

    await context.close()
  })

  test(`root npm run dev serves both pet toy previews at ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const problems = collectResponseProblems(page)
    const demoResponses = []
    page.on('response', (response) => {
      if (new URL(response.url()).pathname.startsWith('/demos/pet-toy-store/')) {
        demoResponses.push({
          path: new URL(response.url()).pathname,
          contentType: response.headers()['content-type'] ?? '',
          status: response.status(),
        })
      }
    })

    await page.goto('/preview/pet-toy-store/admin?start=1')
    const iframe = page.locator('iframe.preview-frame')
    await expect(iframe).toHaveAttribute('src', /^\/demos\/pet-toy-store\/admin\/\?/)
    await expect(iframe).toBeVisible()

    const admin = page.frameLocator('iframe.preview-frame')
    await expect(admin.getByRole('heading', { name: '欢迎回来', exact: true })).toBeVisible()
    await admin.getByPlaceholder('请输入用户名').fill('admin')
    await admin.getByPlaceholder('请输入登录密码').fill('Admin123456')
    const captcha = admin.getByPlaceholder('输入右侧字符')
    await captcha.fill('DEMO')
    await captcha.press('Enter')
    await expect(admin.getByRole('heading', { name: /今天还有新的订单要处理/ })).toBeVisible()

    const adminFrame = page
      .frames()
      .find((frame) => new URL(frame.url()).pathname === '/demos/pet-toy-store/admin/')
    expect(adminFrame).toBeTruthy()

    const adminBox = await iframe.boundingBox()
    expect(adminBox).not.toBeNull()
    expect(adminBox.x).toBeGreaterThanOrEqual(0)
    expect(adminBox.x + adminBox.width).toBeLessThanOrEqual(viewport.width + 1)

    await page.goto('/preview/pet-toy-store/front?start=1')
    await expect(iframe).toHaveAttribute('src', /^\/demos\/pet-toy-store\/front\/\?/)
    const front = page.frameLocator('iframe.preview-frame')
    await expect(front.getByRole('link', { name: '毛球研究所首页' })).toBeVisible()
    await expect(front.locator('#app')).not.toBeEmpty()

    const frontFrame = page
      .frames()
      .find((frame) => new URL(frame.url()).pathname === '/demos/pet-toy-store/front/')
    expect(frontFrame).toBeTruthy()

    const frontBox = await iframe.boundingBox()
    expect(frontBox).not.toBeNull()
    expect(frontBox.x).toBeGreaterThanOrEqual(0)
    expect(frontBox.x + frontBox.width).toBeLessThanOrEqual(viewport.width + 1)

    expect(demoResponses.some((entry) => entry.contentType.includes('text/html'))).toBe(true)
    expect(demoResponses.some((entry) => entry.contentType.includes('javascript'))).toBe(true)
    expect(demoResponses.some((entry) => entry.contentType.includes('text/css'))).toBe(true)
    expect(demoResponses.some((entry) => entry.contentType.startsWith('image/'))).toBe(true)
    expect(demoResponses.every((entry) => entry.status >= 200 && entry.status < 400)).toBe(true)
    expect(problems.failedRequests).toEqual([])
    expect(problems.badResponses).toEqual([])
    expect(problems.consoleErrors).toEqual([])
    expect(problems.pageErrors).toEqual([])

    await context.close()
  })
}
