import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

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

const origin = 'http://127.0.0.1:4310'
const qaDirectory = join(process.cwd(), '.oil-ui', 'qa')
const viewports = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

test.beforeAll(() => {
  mkdirSync(qaDirectory, { recursive: true })
})

async function trackFirstVisit(page) {
  await page.addInitScript(() => {
    const probe = { frames: [], mutations: [], hasHeader: false }
    const record = (bucket) => {
      const header = Boolean(document.querySelector('.site-header'))
      if (header) probe.hasHeader = true
      bucket.push({
        header,
        catalog: Boolean(document.querySelector('.catalog-shell')),
      })
    }
    new MutationObserver(() => record(probe.mutations)).observe(document, {
      childList: true,
      subtree: true,
    })
    const tick = () => {
      record(probe.frames)
      requestAnimationFrame(tick)
    }
    record(probe.mutations)
    requestAnimationFrame(tick)
    window.__staticPetToyProbe = probe
  })
}

async function setHash(frame, hash) {
  await frame.locator('body').evaluate((_, value) => {
    window.location.hash = value
  }, hash)
}

async function waitForFrameBody(frame) {
  await expect(frame.locator('#app')).not.toBeEmpty()
}

async function prepareScreenshot(page, frame) {
  await frame.locator('body').evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(3300)
  await frame.locator('body').evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(100)
}

async function openUserPreviewFromHost(page) {
  await page.goto('/preview/pet-toy-store/front')
  await expect(page.locator('iframe.preview-frame')).toHaveCount(0)
  await page.getByRole('button', { name: '加载演示' }).click()
  const iframe = page.locator('iframe.preview-frame')
  await expect(iframe).toBeVisible()
  const frame = page.frameLocator('iframe.preview-frame')
  await waitForFrameBody(frame)
  return frame
}

for (const viewport of viewports) {
  test(`pet toy static resets user auth and domain state at ${viewport.name}`, async ({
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

  test(`pet toy static resets admin auth and domain state at ${viewport.name}`, async ({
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

  test(`pet toy static fullscreen promotes only the demo stage at ${viewport.name}`, async ({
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

  test(`pet toy static preview keeps a 2560x1440 logical canvas without overflow at ${viewport.name}`, async ({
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

  test(`pet toy static preview keeps internal navigation inside the iframe at ${viewport.name}`, async ({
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

  test(`pet toy static previews complete the key flows at ${viewport.name}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
    })
    const page = await context.newPage()
    const requestUrls = []
    const failedRequests = []
    const badResponses = []
    const consoleErrors = []
    page.on('request', (request) => requestUrls.push(request.url()))
    page.on('requestfailed', (request) =>
      failedRequests.push({ url: request.url(), reason: request.failure()?.errorText }),
    )
    page.on('response', (response) => {
      if (response.status() >= 400) {
        badResponses.push({ url: response.url(), status: response.status() })
      }
    })
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })

    await trackFirstVisit(page)
    await page.goto('/projects')
    await expect(page.locator('.catalog-shell')).toBeVisible()
    const firstVisit = await page.evaluate(() => window.__staticPetToyProbe)
    expect(firstVisit.hasHeader).toBe(false)
    expect(
      [...firstVisit.frames, ...firstVisit.mutations].filter((entry) => entry.header),
    ).toHaveLength(0)

    await page.goto('/projects/pet-toy-store')
    await expect(page.getByRole('link', { name: /打开用户端/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /打开管理端/ })).toBeVisible()
    expect(requestUrls.some((url) => url.includes('/demos/pet-toy-store/'))).toBe(false)

    const frame = await openUserPreviewFromHost(page)
    const beforeLoadDemoRequests = requestUrls.filter((url) =>
      url.includes('/demos/pet-toy-store/'),
    )
    expect(beforeLoadDemoRequests.length).toBeGreaterThan(0)

    await setHash(frame, '#/login')
    await expect(frame.getByRole('heading', { name: '欢迎回来。' })).toBeVisible()
    await frame.locator('input[autocomplete="username"]').fill('demo_user')
    await frame.locator('input[autocomplete="current-password"]').fill('User123456')
    await frame.locator('#captcha').fill('DEMO')
    await frame.getByRole('button', { name: '登录', exact: true }).click()
    await expect(frame.getByText('毛球研究所', { exact: true }).first()).toBeVisible()

    await setHash(frame, '#/account/pets')
    await expect(frame.getByRole('button', { name: '新增宠物', exact: true })).toBeVisible()
    await frame.getByRole('button', { name: '新增宠物', exact: true }).click()
    await frame.getByPlaceholder('例如：年糕').fill('验收犬')
    await frame.locator('.type-grid button').filter({ hasText: '狗' }).click()
    await frame.getByRole('button', { name: '保存档案' }).click()
    const petCard = frame.locator('.pet-card').filter({ hasText: '验收犬' })
    await expect(petCard).toBeVisible()
    await petCard.getByRole('button', { name: '设为当前' }).click()
    await expect(petCard).toContainText('当前宠物')

    await setHash(frame, '#/products')
    await expect(
      frame.getByRole('heading', { name: /找到它的.*那一类好玩具/ }),
    ).toBeVisible()
    await frame.getByPlaceholder('搜索商品或分类').fill('恐龙')
    await frame.getByRole('button', { name: '搜索', exact: true }).click()
    await expect(frame.locator('.product-card').filter({ hasText: '绿背小恐龙' })).toBeVisible()

    await setHash(frame, '#/products/1002')
    await expect(frame.getByRole('heading', { name: '绿背小恐龙', exact: true })).toBeVisible()
    await frame.getByRole('button', { name: '加入玩具袋' }).click()
    await setHash(frame, '#/cart')
    await expect(frame.getByRole('heading', { name: '我的玩具袋。' })).toBeVisible()
    await expect(frame.locator('.cart-item').filter({ hasText: '绿背小恐龙' })).toBeVisible()
    await frame.getByRole('button', { name: /去结算/ }).click()
    await expect(frame.getByRole('heading', { name: '确认这一单。' })).toBeVisible()
    await frame.getByRole('button', { name: '提交订单并支付' }).click()
    const paymentDialog = frame.locator('.pay-dialog')
    await expect(paymentDialog).toBeVisible()
    await paymentDialog.locator('button.confirm-pay').click()
    await expect(frame.getByRole('heading', { name: '支付成功。' })).toBeVisible()

    await setHash(frame, '#/account/orders/5001')
    await expect(frame.getByRole('heading', { name: '物流时间线' })).toBeVisible()
    await expect(frame.getByText('包裹已从上海转运中心发出')).toBeVisible()
    await prepareScreenshot(page, frame)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-user-order-detail.png`),
    })
    await setHash(frame, '#/account/aftersales')
    await expect(frame.getByRole('button', { name: /全部售后/ })).toBeVisible()
    await expect(frame.getByText('待审核', { exact: true }).first()).toBeVisible()
    await expect(frame.getByText('已完成', { exact: true }).first()).toBeVisible()
    await prepareScreenshot(page, frame)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-user-aftersales.png`),
    })

    await page.getByRole('link', { name: '返回项目案例' }).click()
    await expect(page.getByRole('heading', { name: '宠物玩具商城' })).toBeVisible()
    await page.getByRole('link', { name: /打开用户端/ }).click()
    await expect(page.locator('iframe.preview-frame')).toBeVisible()
    const returnedFrame = page.frameLocator('iframe.preview-frame')
    await waitForFrameBody(returnedFrame)
    await setHash(returnedFrame, '#/account/orders')
    await prepareScreenshot(page, returnedFrame)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-portfolio-pet-toy-preview.png`),
    })
    await expect(returnedFrame.getByText('PT202612155007')).toBeVisible()

    await page.getByRole('link', { name: '返回项目案例' }).click()
    await page.getByRole('link', { name: /打开管理端/ }).click()
    await expect(page.locator('iframe.preview-frame')).toBeVisible()
    const admin = page.frameLocator('iframe.preview-frame')
    await waitForFrameBody(admin)
    await expect(admin.getByRole('heading', { name: '欢迎回来' })).toBeVisible()
    await admin.getByPlaceholder('请输入用户名').fill('admin')
    await admin.getByPlaceholder('请输入登录密码').fill('Admin123456')
    await admin.getByPlaceholder('输入右侧字符').fill('DEMO')
    await admin.getByRole('button', { name: '登录管理后台' }).click()
    await expect(admin.getByRole('heading', { name: /今天还有新的订单要处理/ })).toBeVisible()
    await prepareScreenshot(page, admin)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-admin-workbench.png`),
    })
    await expect(
      admin.locator('p:visible').filter({ hasText: '今日成交额' }).first(),
    ).toBeVisible()

    await setHash(admin, '#/admin/inventory-records')
    await expect(admin.getByRole('heading', { name: '库存变动明细' })).toBeVisible()
    const inventoryRow = admin.locator('tr').filter({ hasText: 'SKU3001' }).first()
    await inventoryRow.getByRole('button', { name: '调整' }).click()
    const drawer = admin.locator('.el-drawer').filter({ hasText: '调整库存' })
    await drawer.locator('.el-input-number input').fill('12')
    await drawer.locator('textarea').fill('浏览器验收补货')
    await drawer.getByRole('button', { name: '确认调整' }).click()
    await expect(admin.getByText('7 → 12').first()).toBeVisible()

    await setHash(admin, '#/admin/orders/5005')
    await expect(admin.getByRole('heading', { name: '待发货' })).toBeVisible()
    await admin.getByRole('button', { name: '发货', exact: true }).click()
    const shipDialog = admin.locator('.el-dialog').filter({ hasText: '订单发货' })
    await shipDialog.locator('input').nth(0).fill('验收快递')
    await shipDialog.locator('input').nth(1).fill('QA20261215')
    await shipDialog.getByRole('button', { name: '确认发货' }).click()
    await expect(admin.getByRole('heading', { name: '待收货' })).toBeVisible()
    await expect(shipDialog).toBeHidden()
    await expect(admin.getByText('验收快递').first()).toBeVisible()
    await prepareScreenshot(page, admin)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-admin-order-detail.png`),
    })

    await setHash(admin, '#/admin/orders/5002')
    await expect(admin.getByRole('heading', { name: '待自提' })).toBeVisible()
    await prepareScreenshot(page, admin)
    await page.screenshot({
      path: join(qaDirectory, `${viewport.name}-admin-pickup.png`),
    })
    await admin.getByRole('button', { name: '核验自提码' }).click()
    const pickupDialog = admin.locator('.el-dialog').filter({ hasText: '核验自提码' })
    await pickupDialog.getByPlaceholder('请输入 6 位自提码').fill('482615')
    await pickupDialog.getByRole('button', { name: '确认核验' }).click()
    await expect(admin.getByRole('heading', { name: '已完成' })).toBeVisible()
    await expect(pickupDialog).toBeHidden()

    await setHash(admin, '#/admin/aftersales/6002')
    await expect(admin.getByRole('heading', { name: '待审核' })).toBeVisible()
    await admin.getByRole('button', { name: '审核售后' }).click()
    const reviewDialog = admin.locator('.el-dialog').filter({ hasText: '售后审核' })
    await reviewDialog.getByRole('button', { name: '提交审核' }).click()
    await expect(admin.getByRole('heading', { name: '待退款' })).toBeVisible()
    await expect(reviewDialog).toBeHidden()
    await admin.getByRole('button', { name: '执行退款' }).click()
    const refundDialog = admin.locator('.el-dialog').filter({ hasText: '执行退款' })
    await refundDialog.getByRole('button', { name: '确认退款' }).click()
    await expect(admin.getByRole('heading', { name: '已完成' })).toBeVisible()
    await expect(refundDialog).toBeHidden()

    await page.getByRole('button', { name: '重置数据' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: '演示数据已重置' }),
    ).toBeVisible()
    await expect(admin.getByRole('heading', { name: '欢迎回来' })).toBeVisible()
    await expect(admin.getByAltText('图形验证码')).toBeVisible()
    await admin.getByPlaceholder('请输入用户名').fill('admin')
    await admin.getByPlaceholder('请输入登录密码').fill('Admin123456')
    await admin.getByPlaceholder('输入右侧字符').fill('DEMO')
    await admin.getByRole('button', { name: '登录管理后台' }).click()
    await expect(admin.locator('.admin-shell')).toBeVisible()
    await setHash(admin, '#/admin/inventory-records')
    await expect(
      admin.locator('tr').filter({ hasText: 'SKU3001' }).filter({ hasText: '6 → 7' }).first(),
    ).toBeVisible()
    await expect(admin.getByText('7 → 12')).toHaveCount(0)

    expect(failedRequests).toEqual([])
    expect(badResponses).toEqual([])
    expect(consoleErrors).toEqual([])
    expect(requestUrls.filter((url) => url.startsWith('http'))).not.toHaveLength(0)
    expect(
      requestUrls.filter((url) => {
        if (!url.startsWith('http')) return false
        return new URL(url).origin !== origin
      }),
    ).toEqual([])
    expect(
      requestUrls.filter((url) => {
        if (!url.startsWith('http')) return false
        const parsed = new URL(url)
        return parsed.pathname === '/api' || parsed.pathname.startsWith('/api/')
      }),
    ).toEqual([])

    await context.close()
  })
}
