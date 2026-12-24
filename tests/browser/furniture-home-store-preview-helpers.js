import { join } from 'node:path'

import { expect } from '@playwright/test'

export const FURNITURE_VIEWPORTS = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

export const FURNITURE_STORAGE = {
  frontState: 'vibe-coding-wiki:furniture-home-store:front:state:v1',
  adminState: 'vibe-coding-wiki:furniture-home-store:admin:state:v1',
  frontAuth: 'vibe-coding-wiki:furniture-home-store:front:auth:v1',
  adminAuth: 'vibe-coding-wiki:furniture-home-store:admin:auth:v1',
  frontCompare: 'vibe-coding-wiki:furniture-home-store:front:compare:v1',
}

const DECOYS = {
  local: {
    'portfolio:selected-project': 'keep-portfolio-local',
    'other-project.auth': 'keep-other-local',
    'vibe-coding-wiki:pet-toy-store:front:auth:v1': 'keep-pet-local',
  },
  session: {
    'portfolio:preview-state': 'keep-portfolio-session',
    'other-project.runtime': 'keep-other-session',
    'vibe-coding-wiki:pet-toy-store:front:state:v1': 'keep-pet-session',
  },
}

export function collectFurniturePreviewProblems(page, context) {
  const failedRequests = []
  const badResponses = []
  const consoleErrors = []
  const pageErrors = []
  const popups = []
  const httpRequests = []

  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) httpRequests.push(request.url())
  })
  page.on('requestfailed', (request) => {
    failedRequests.push({ url: request.url(), reason: request.failure()?.errorText })
  })
  page.on('response', (response) => {
    if (response.status() >= 400) {
      badResponses.push({ url: response.url(), status: response.status() })
    }
  })
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))
  context.on('page', (popup) => {
    if (popup !== page) popups.push(popup.url())
  })

  return { failedRequests, badResponses, consoleErrors, pageErrors, popups, httpRequests }
}

export function assertNoFurniturePreviewProblems(problems, origin) {
  expect(problems.failedRequests).toEqual([])
  expect(problems.badResponses).toEqual([])
  expect(problems.consoleErrors).toEqual([])
  expect(problems.pageErrors).toEqual([])
  expect(problems.popups).toEqual([])
  expect(
    problems.httpRequests.filter((url) => {
      const parsed = new URL(url)
      return parsed.origin !== origin || parsed.pathname === '/api' || parsed.pathname.startsWith('/api/')
    }),
  ).toEqual([])
}

export async function waitForFurnitureFrame(page) {
  const iframe = page.locator('iframe.preview-frame')
  await expect(iframe).toBeVisible()
  const frame = page.frameLocator('iframe.preview-frame')
  await expect(frame.locator('#app')).not.toBeEmpty()
  return frame
}

export async function openFurniturePreview(page, side) {
  await page.goto(`/preview/furniture-home-store/${side}?start=1`)
  const frame = await waitForFurnitureFrame(page)
  await expect(page.locator('.preview-overlay')).toHaveCount(0)
  return frame
}

export async function setFurnitureRoute(frame, route) {
  await frame.locator('body').evaluate((_, target) => {
    window.location.hash = `#${target}`
  }, route)
}

export async function expectFurnitureHash(page, pattern) {
  await expect
    .poll(() =>
      page.locator('iframe.preview-frame').evaluate((iframe) => iframe.contentWindow.location.hash),
    )
    .toMatch(pattern)
}

export async function loginFurnitureFront(frame) {
  await setFurnitureRoute(frame, '/login')
  await expect(frame.locator('#login-account')).toBeVisible()
  await frame.locator('#login-account').fill('linzhixia')
  await frame.locator('#login-password').fill('Test123456')
  await frame.locator('#login-captcha').fill('DEMO')
  await frame.getByRole('button', { name: '登录', exact: true }).click()
  await expect(frame.getByText('林知夏', { exact: true }).first()).toBeVisible()
}

export async function loginFurnitureAdmin(frame) {
  await frame.getByPlaceholder('请输入管理员账号').fill('admin')
  await frame.getByPlaceholder('请输入登录密码').fill('Admin123456')
  await frame.getByPlaceholder('请输入验证码').fill('DEMO')
  await frame.getByRole('button', { name: '登录管理端' }).click()
  await expect(frame.locator('.admin-shell')).toBeVisible()
}

export async function assertFurnitureCanvasFits(page) {
  const metrics = await page.locator('iframe.preview-frame').evaluate((iframe) => {
    const stage = iframe.closest('.preview-stage')
    const canvas = iframe.closest('.preview-canvas')
    const stageRect = stage.getBoundingClientRect()
    const canvasRect = canvas.getBoundingClientRect()
    const iframeRect = iframe.getBoundingClientRect()
    return {
      viewport: { width: innerWidth, height: innerHeight },
      document: {
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      },
      iframeLayout: {
        clientWidth: iframe.clientWidth,
        clientHeight: iframe.clientHeight,
        innerWidth: iframe.contentWindow.innerWidth,
        innerHeight: iframe.contentWindow.innerHeight,
      },
      stageRect: { x: stageRect.x, y: stageRect.y, width: stageRect.width, height: stageRect.height },
      canvasRect: {
        x: canvasRect.x,
        y: canvasRect.y,
        width: canvasRect.width,
        height: canvasRect.height,
        right: canvasRect.right,
        bottom: canvasRect.bottom,
      },
      iframeRect: { x: iframeRect.x, y: iframeRect.y, width: iframeRect.width, height: iframeRect.height },
    }
  })

  expect(metrics.iframeLayout).toEqual({
    clientWidth: 2560,
    clientHeight: 1440,
    innerWidth: 2560,
    innerHeight: 1440,
  })
  expect(metrics.canvasRect.width / metrics.canvasRect.height).toBeCloseTo(16 / 9, 3)
  expect(metrics.canvasRect.x).toBeGreaterThanOrEqual(metrics.stageRect.x - 1)
  expect(metrics.canvasRect.y).toBeGreaterThanOrEqual(metrics.stageRect.y - 1)
  expect(metrics.canvasRect.right).toBeLessThanOrEqual(metrics.stageRect.x + metrics.stageRect.width + 1)
  expect(metrics.canvasRect.bottom).toBeLessThanOrEqual(metrics.stageRect.y + metrics.stageRect.height + 1)
  expect(metrics.document.scroll).toBeLessThanOrEqual(metrics.document.client + 1)
}

export async function assertFurnitureToolbar(page) {
  const buttons = page.locator('.preview-toolbar button:visible')
  const count = await buttons.count()
  expect(count).toBeGreaterThanOrEqual(4)
  const bounds = []
  for (const button of await buttons.all()) {
    const box = await button.boundingBox()
    expect(box).not.toBeNull()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual((await page.viewportSize()).width + 1)
    bounds.push(box)
  }
  for (let first = 0; first < bounds.length; first += 1) {
    for (let second = first + 1; second < bounds.length; second += 1) {
      const a = bounds[first]
      const b = bounds[second]
      expect(
        a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y,
      ).toBe(false)
    }
  }
}

export async function runFurnitureFullscreenRegression(page, frame) {
  const before = await page
    .locator('iframe.preview-frame')
    .evaluate((iframe) => iframe.contentWindow.location.hash)
  await page.getByRole('button', { name: '全屏预览' }).click()
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(document.fullscreenElement?.matches('.preview-stage'))),
    )
    .toBe(true)
  const fullscreen = await page.evaluate(() => ({
    isStage: Boolean(document.fullscreenElement?.matches('.preview-stage')),
    isRoot: document.fullscreenElement === document.documentElement,
    hasPageHeading: Boolean(document.fullscreenElement?.querySelector('.preview-heading')),
  }))
  expect(fullscreen).toEqual({ isStage: true, isRoot: false, hasPageHeading: false })
  await expect(page.getByRole('button', { name: '退出全屏' }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true)
  expect(
    await page
      .locator('iframe.preview-frame')
      .evaluate((iframe) => iframe.contentWindow.location.hash),
  ).toBe(before)
  expect(await page.locator('iframe.preview-frame').count()).toBe(1)
  await expect(frame.locator('#app')).not.toBeEmpty()
}

export async function assertFurniturePreviewReturn(page) {
  const previewPath = new URL(page.url()).pathname

  await page.evaluate(() => history.back())
  await expect(page).toHaveURL(/\/projects\/furniture-home-store$/)
  await expect(page.getByRole('heading', { name: '栖居家居｜家具商城独立网站' })).toBeVisible()

  await page.evaluate(() => history.forward())
  await expect.poll(() => new URL(page.url()).pathname).toBe(previewPath)
  await waitForFurnitureFrame(page)

  await page.getByRole('link', { name: '返回项目案例', exact: true }).click()
  await expect(page).toHaveURL(/\/projects\/furniture-home-store$/)
}

async function assertVisibleImagesLoaded(frame) {
  const broken = await frame.locator('img').evaluateAll((images) =>
    images
      .filter((image) => {
        const rect = image.getBoundingClientRect()
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.bottom > 0 &&
          rect.top < innerHeight &&
          image.complete
        )
      })
      .filter((image) => image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src),
  )
  expect(broken).toEqual([])
}

function visitRoute(frame, route, text) {
  return (async () => {
    await setFurnitureRoute(frame, route)
    await expect(frame.getByText(text, { exact: false }).first()).toBeVisible()
  })()
}

export async function runFurnitureFrontJourney(page, frame, viewport) {
  await assertFurniturePreviewReturn(page)
  frame = await openFurniturePreview(page, 'front')

  await expect(frame.locator('.store-header')).toBeVisible()
  await assertFurnitureCanvasFits(page)
  await assertFurnitureToolbar(page)
  await runFurnitureFullscreenRegression(page, frame)

  await visitRoute(frame, '/scenes', '从一个房间开始')
  await visitRoute(frame, '/products', '全部家具')
  const productCard = frame.locator('.product-card').filter({ hasText: '原木休闲椅' }).first()
  await expect(productCard).toBeVisible()
  await expect(productCard.locator('a').first()).not.toHaveAttribute('target', '_blank')
  await productCard.locator('a').first().click()
  await expectFurnitureHash(page, /^#\/products\/1001$/)
  await expect(page.locator('iframe.preview-frame')).toHaveCount(1)
  await expect(frame.getByRole('heading', { name: '原木休闲椅', exact: true })).toBeVisible()

  await frame.getByRole('button', { name: '舒适版', exact: true }).click()
  await expect(frame.getByText('¥1,599', { exact: true }).first()).toBeVisible()
  await frame.getByRole('button', { name: '加入对比', exact: true }).first().click()
  await expect(frame.getByText(/已加入对比/)).toBeVisible()
  await frame.getByRole('button', { name: '尺寸适配判断', exact: true }).click()
  const sizeInputs = frame.locator('.size-form-grid input')
  await expect(sizeInputs).toHaveCount(6)
  for (const [index, value] of [220, 180, 90, 210, 110, 160].entries()) {
    await sizeInputs.nth(index).fill(String(value))
  }
  await frame.getByRole('button', { name: '开始判断', exact: true }).click()
  await expect(frame.getByText('可能适配', { exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '关闭尺寸适配' }).click()

  await loginFurnitureFront(frame)
  await setFurnitureRoute(frame, '/products/1001')
  await expect(frame.getByRole('heading', { name: '原木休闲椅', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '加入购物袋', exact: true }).click()
  await expect(frame.getByText(/已加入购物袋/)).toBeVisible()
  await setFurnitureRoute(frame, '/cart')
  await expect(frame.getByRole('button', { name: /去结算/ })).toBeVisible()
  await frame.getByRole('button', { name: /去结算/ }).click()
  await expect(frame.getByRole('heading', { name: /确认这一单/ })).toBeVisible()
  await expect(frame.getByText('¥1,698', { exact: true }).first()).toBeVisible()
  await frame.getByRole('button', { name: /提交订单/ }).click()
  await frame.getByRole('button', { name: '查看订单并支付' }).click()
  await expect(frame.getByRole('button', { name: '去支付' })).toBeVisible()
  await frame.getByRole('button', { name: '去支付' }).click()
  await frame.getByRole('button', { name: '确认支付' }).click()
  await expect(frame.getByText('已支付，待安排配送', { exact: true }).first()).toBeVisible()
  await expectFurnitureHash(page, /^#\/account\/orders\/\d+$/)

  for (const [route, text] of [
    ['/space-collections', '搭配提案'],
    ['/space-collections/2001', '餐厅边柜搭配提案'],
    ['/care-guides', '养护知识'],
    ['/care-guides/3001', '胡桃木家具的日常养护'],
    ['/account', '个人中心'],
    ['/account/addresses', '地址管理'],
    ['/account/orders', '我的订单'],
    ['/account/orders/5004', '已支付，待安排配送'],
    ['/account/after-sales', '售后服务'],
    ['/account/after-sales/6001', '维修'],
    ['/account/reviews', '我的评价'],
    ['/account/favorites', '收藏与最近浏览'],
    ['/account/notifications', '通知中心'],
  ]) {
    await visitRoute(frame, route, text)
    await assertVisibleImagesLoaded(frame)
  }
  await expectFurnitureHash(page, /^#\/account\/notifications$/)

  if (viewport.name === 'mobile') {
    await page.goto('/demos/furniture-home-store/front/')
    await expect(page.locator('#app')).not.toBeEmpty()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBe(true)
  }
}

async function openInventoryAdjust(frame) {
  await setFurnitureRoute(frame, '/admin/inventory')
  const row = frame.locator('tr').filter({ hasText: 'YM-CHAIR-LITE-01' }).first()
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: /调整库存/ }).click()
  const dialog = frame.locator('.el-dialog').filter({ hasText: '调整库存' })
  await expect(dialog).toBeVisible()
  await dialog.locator('.el-input-number input').fill('13')
  await dialog.locator('textarea').fill('浏览器验收补货')
  await dialog.getByRole('button', { name: '确认调整', exact: true }).click()
  await expect(frame.getByText('库存已调整并生成流水', { exact: true })).toBeVisible()
}

export async function runFurnitureAdminJourney(page, frame, viewport) {
  await assertFurniturePreviewReturn(page)
  frame = await openFurniturePreview(page, 'admin')

  await loginFurnitureAdmin(frame)
  await assertFurnitureCanvasFits(page)
  await assertFurnitureToolbar(page)
  await runFurnitureFullscreenRegression(page, frame)

  for (const [route, text] of [
    ['/admin/dashboard', '工作台'],
    ['/admin/analytics', '售后结构'],
    ['/admin/scenes', '空间场景'],
    ['/admin/space-collections', '餐厅边柜搭配提案'],
    ['/admin/categories', '休闲椅'],
    ['/admin/attributes', '原木'],
    ['/admin/products', '胡桃木餐边柜'],
    ['/admin/products/1001/edit', '规格与 SKU'],
    ['/admin/inventory', '库存管理'],
    ['/admin/care-guides', '胡桃木家具的日常养护'],
    ['/admin/orders', '订单管理'],
    ['/admin/orders/5002', 'YM-CHAIR-COMFORT-01'],
    ['/admin/after-sales', 'AS-FUR-0001'],
    ['/admin/after-sales/6001', '申请内容'],
    ['/admin/reviews', '胡桃木餐边柜'],
    ['/admin/diagnoses', '椅架使用中有轻微异响'],
    ['/admin/admin-users', '商城管理员'],
    ['/admin/consumers', '林知夏'],
    ['/admin/settings', '系统设置'],
  ]) {
    await visitRoute(frame, route, text)
    await assertVisibleImagesLoaded(frame)
  }

  await openInventoryAdjust(frame)
  const adjustedRow = frame.locator('tr').filter({ hasText: 'YM-CHAIR-LITE-01' }).first()
  await expect(adjustedRow).toContainText('13')

  await setFurnitureRoute(frame, '/admin/orders/5002')
  await frame.getByRole('button', { name: '安排履约', exact: true }).click()
  const appointmentDrawer = frame.locator('.el-drawer').filter({ hasText: '安排履约' })
  await expect(appointmentDrawer).toBeVisible()
  const names = appointmentDrawer.locator('input[placeholder="姓名"]')
  const phones = appointmentDrawer.locator('input[placeholder="11 位手机号"]')
  await names.nth(0).fill('验收配送员')
  await names.nth(1).fill('验收安装师')
  await phones.nth(0).fill('13600001234')
  await phones.nth(1).fill('13700005678')
  await appointmentDrawer.getByRole('button', { name: '保存预约', exact: true }).click()
  await expect(frame.getByText('履约已安排', { exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '开始配送', exact: true }).click()
  await expect(frame.getByRole('button', { name: '开始安装', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '开始安装', exact: true }).click()
  await expect(frame.getByRole('button', { name: '完成安装', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '完成安装', exact: true }).click()
  const completion = frame.locator('.el-dialog').filter({ hasText: '完成安装' })
  await completion.locator('textarea').fill('安装完成并完成现场清理')
  await completion.getByRole('button', { name: '完成并提交', exact: true }).click()
  await expect(frame.getByText('安装完成，等待安装验收', { exact: false }).first()).toBeVisible()

  await setFurnitureRoute(frame, '/admin/after-sales/6003')
  await frame.getByRole('button', { name: '模拟退款', exact: true }).click()
  const refund = frame.locator('.el-dialog').filter({ hasText: '模拟退款确认' })
  await refund.getByRole('button', { name: '确认模拟退款', exact: true }).click()
  await expect(frame.getByText('模拟退款已完成', { exact: true })).toBeVisible()
  await expect(frame.getByText('已完成', { exact: true }).first()).toBeVisible()

  await setFurnitureRoute(frame, '/admin/products/1001/edit')
  await expect(frame.getByRole('button', { name: '保存商品', exact: true })).toBeVisible()
  const upload = frame.locator('input[type="file"]').first()
  await upload.setInputFiles(
    join(
      process.cwd(),
      'demos/furniture-home-store/admin/src/assets/images/collections/living-room-cover.jpg',
    ),
  )
  await expect(frame.locator('.image-upload-grid img')).toHaveCount(3)
  await frame.getByRole('button', { name: '保存商品', exact: true }).click()
  await expect(frame.getByText('商品信息已保存', { exact: true })).toBeVisible()

  if (viewport.name === 'mobile') {
    await page.goto('/demos/furniture-home-store/admin/')
    await expect(page.locator('#app')).not.toBeEmpty()
    await expect(page.locator('.admin-shell')).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBe(true)
  }
}

async function installDecoys(frame) {
  await frame.locator('html').evaluate((_, decoys) => {
    Object.entries(decoys.local).forEach(([key, value]) => localStorage.setItem(key, value))
    Object.entries(decoys.session).forEach(([key, value]) => sessionStorage.setItem(key, value))
  }, DECOYS)
}

async function readStorage(frame) {
  return frame.locator('html').evaluate(() => ({
    local: Object.fromEntries(Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)])),
    session: Object.fromEntries(
      Object.keys(sessionStorage).map((key) => [key, sessionStorage.getItem(key)]),
    ),
  }))
}

function expectDecoys(storage) {
  expect(storage.local).toMatchObject(DECOYS.local)
  expect(storage.session).toMatchObject(DECOYS.session)
}

async function waitForReset(page) {
  await page.getByRole('button', { name: '重置数据', exact: true }).click()
  await expect(
    page.getByRole('status').filter({ hasText: '演示数据已重置' }),
  ).toBeVisible()
}

export async function runFurnitureFrontReset(page, frame) {
  await installDecoys(frame)
  await loginFurnitureFront(frame)
  await setFurnitureRoute(frame, '/products/1001')
  await expect(frame.getByRole('heading', { name: '原木休闲椅', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '加入购物袋', exact: true }).click()
  await expect(frame.getByText(/已加入购物袋/)).toBeVisible()
  await setFurnitureRoute(frame, '/cart')
  await expect(frame.getByRole('button', { name: /去结算/ })).toBeVisible()

  const before = await readStorage(frame)
  expect(JSON.parse(before.session[FURNITURE_STORAGE.frontState]).cart).toHaveLength(1)
  expect(before.local[FURNITURE_STORAGE.frontAuth]).toBeTruthy()
  await waitForReset(page)
  await expectFurnitureHash(page, /^#\/login/)
  await expect(frame.locator('#login-account')).toBeVisible()

  const after = await readStorage(frame)
  expect(after.local[FURNITURE_STORAGE.frontAuth]).toBeUndefined()
  expect(after.session[FURNITURE_STORAGE.frontAuth]).toBeUndefined()
  expect(JSON.parse(after.session[FURNITURE_STORAGE.frontState]).cart).toEqual([])
  expectDecoys(after)

  await loginFurnitureFront(frame)
  await setFurnitureRoute(frame, '/cart')
  await expect(frame.getByText('购物车还是空的', { exact: false })).toBeVisible()
  expectDecoys(await readStorage(frame))
}

export async function runFurnitureAdminReset(page, frame) {
  await installDecoys(frame)
  await loginFurnitureAdmin(frame)
  await openInventoryAdjust(frame)
  let storage = await readStorage(frame)
  expect(storage.session[FURNITURE_STORAGE.adminAuth]).toBeTruthy()
  expect(
    JSON.parse(storage.session[FURNITURE_STORAGE.adminState]).products
      .find((product) => product.productId === 1001)
      .skus.find((sku) => sku.skuId === 10011).onHandQuantity,
  ).toBe(13)

  await waitForReset(page)
  await expectFurnitureHash(page, /^#\/admin\/login/)
  await expect(frame.getByPlaceholder('请输入管理员账号')).toBeVisible()
  storage = await readStorage(frame)
  expect(storage.local[FURNITURE_STORAGE.adminAuth]).toBeUndefined()
  expect(storage.session[FURNITURE_STORAGE.adminAuth]).toBeUndefined()
  expect(
    JSON.parse(storage.session[FURNITURE_STORAGE.adminState]).products
      .find((product) => product.productId === 1001)
      .skus.find((sku) => sku.skuId === 10011).onHandQuantity,
  ).toBe(10)
  expectDecoys(storage)

  await loginFurnitureAdmin(frame)
  await setFurnitureRoute(frame, '/admin/inventory')
  const row = frame.locator('tr').filter({ hasText: 'YM-CHAIR-LITE-01' }).first()
  await expect(row).toBeVisible()
  await expect(row).toContainText('10')
  await expect(row).not.toContainText('13')
  expectDecoys(await readStorage(frame))
}
