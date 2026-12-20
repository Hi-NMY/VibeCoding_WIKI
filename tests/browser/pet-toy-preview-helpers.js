import { expect } from '@playwright/test'

export const PET_TOY_VIEWPORTS = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]
const PET_TOY_FRONT_AUTH_KEY = 'pet-toy-store.auth'
const PET_TOY_ADMIN_AUTH_KEY = 'pet-toy-store-admin.auth'
const PET_TOY_FRONT_STATE_KEY = 'vibe-coding-wiki:pet-toy-store:front:v1'
const PET_TOY_ADMIN_STATE_KEY = 'vibe-coding-wiki:pet-toy-store:admin:v1'
const STORAGE_DECOYS = {
  local: {
    'portfolio:selected-project': 'keep-portfolio-local',
    'other-project.auth': 'keep-other-local',
  },
  session: {
    'portfolio:preview-state': 'keep-portfolio-session',
    'other-project.runtime': 'keep-other-session',
  },
}

export function collectPetToyPreviewProblems(page, context) {
  const failedRequests = []
  const badResponses = []
  const consoleErrors = []
  const pageErrors = []
  const popups = []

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
  context.on('page', (popupPage) => {
    if (popupPage !== page) {
      popups.push(popupPage.url())
    }
  })

  return { failedRequests, badResponses, consoleErrors, pageErrors, popups }
}

export function assertNoPetToyPreviewProblems(problems) {
  expect(problems.failedRequests).toEqual([])
  expect(problems.badResponses).toEqual([])
  expect(problems.consoleErrors).toEqual([])
  expect(problems.pageErrors).toEqual([])
  expect(problems.popups).toEqual([])
}

export async function openPetToyPreview(page, side, { autoStart = true } = {}) {
  const query = autoStart ? '?start=1' : ''
  await page.goto(`/preview/pet-toy-store/${side}${query}`)
  const iframe = page.locator('iframe.preview-frame')
  if (!autoStart) {
    await page.getByRole('button', { name: '加载演示' }).click()
  }
  await expect(iframe).toBeVisible()
  await expect(page.locator('.preview-stage')).toBeVisible()
  return page.frameLocator('iframe.preview-frame')
}

export async function waitForPetToyFrame(frame) {
  await expect(frame.locator('#app')).not.toBeEmpty()
}

export async function setPetToyRoute(frame, route) {
  const hash = route.startsWith('#') ? route : `#${route}`
  await frame.locator('body').evaluate((_, targetHash) => {
    window.location.hash = targetHash
  }, hash)
}

export async function previewRoute(page) {
  return page.locator('iframe.preview-frame').evaluate((iframe) => {
    const demoWindow = iframe.contentWindow
    return {
      pathname: demoWindow.location.pathname,
      hash: demoWindow.location.hash,
    }
  })
}

export async function expectPetToyRoute(page, hash) {
  await expect.poll(async () => (await previewRoute(page)).hash).toBe(hash)
}

export async function readPetToyCanvasMetrics(page) {
  return page.locator('iframe.preview-frame').evaluate((iframe) => {
    const stage = iframe.closest('.preview-stage')
    const canvas = iframe.closest('.preview-canvas')
    const stageRect = stage.getBoundingClientRect()
    const canvasRect = canvas.getBoundingClientRect()
    const iframeRect = iframe.getBoundingClientRect()
    return {
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      documentWidth: {
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      },
      iframeLayout: {
        clientWidth: iframe.clientWidth,
        clientHeight: iframe.clientHeight,
        offsetWidth: iframe.offsetWidth,
        offsetHeight: iframe.offsetHeight,
        innerWidth: iframe.contentWindow.innerWidth,
        innerHeight: iframe.contentWindow.innerHeight,
      },
      stageRect: {
        x: stageRect.x,
        y: stageRect.y,
        width: stageRect.width,
        height: stageRect.height,
        right: stageRect.right,
        bottom: stageRect.bottom,
      },
      canvasRect: {
        x: canvasRect.x,
        y: canvasRect.y,
        width: canvasRect.width,
        height: canvasRect.height,
        right: canvasRect.right,
        bottom: canvasRect.bottom,
      },
      iframeRect: {
        x: iframeRect.x,
        y: iframeRect.y,
        width: iframeRect.width,
        height: iframeRect.height,
      },
      canvasLayout: {
        width: canvas.offsetWidth,
        height: canvas.offsetHeight,
        transform: getComputedStyle(canvas).transform,
      },
      fullscreenClass: document.fullscreenElement?.className ?? null,
    }
  })
}

export async function assertPetToyCanvasFits(page) {
  const metrics = await readPetToyCanvasMetrics(page)
  expect(metrics.iframeLayout).toEqual({
    clientWidth: 2560,
    clientHeight: 1440,
    offsetWidth: 2560,
    offsetHeight: 1440,
    innerWidth: 2560,
    innerHeight: 1440,
  })
  expect(metrics.canvasLayout.width).toBe(2560)
  expect(metrics.canvasLayout.height).toBe(1440)
  expect(metrics.canvasLayout.transform).not.toBe('none')

  const scaleX = metrics.canvasRect.width / 2560
  const scaleY = metrics.canvasRect.height / 1440
  expect(scaleX).toBeGreaterThan(0)
  expect(Math.abs(scaleX - scaleY)).toBeLessThan(0.001)
  expect(metrics.canvasRect.width / metrics.canvasRect.height).toBeCloseTo(16 / 9, 3)

  expect(metrics.canvasRect.x).toBeGreaterThanOrEqual(metrics.stageRect.x - 1)
  expect(metrics.canvasRect.y).toBeGreaterThanOrEqual(metrics.stageRect.y - 1)
  expect(metrics.canvasRect.right).toBeLessThanOrEqual(metrics.stageRect.right + 1)
  expect(metrics.canvasRect.bottom).toBeLessThanOrEqual(metrics.stageRect.bottom + 1)
  expect(metrics.canvasRect.x + metrics.canvasRect.width / 2).toBeCloseTo(
    metrics.stageRect.x + metrics.stageRect.width / 2,
    0,
  )
  expect(metrics.canvasRect.y + metrics.canvasRect.height / 2).toBeCloseTo(
    metrics.stageRect.y + metrics.stageRect.height / 2,
    0,
  )
  expect(metrics.documentWidth.scroll).toBeLessThanOrEqual(
    metrics.documentWidth.client + 1,
  )
  return metrics
}

export async function assertPetToyPreviewToolbarControls(page) {
  await expect(page.locator('.preview-overlay')).toHaveCount(0)
  const buttons = page.locator('.preview-toolbar button:visible')
  await expect(buttons).toHaveCount(4)
  const bounds = []
  for (const button of await buttons.all()) {
    const box = await button.boundingBox()
    expect(box).not.toBeNull()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual((await page.evaluate(() => innerWidth)) + 1)
    bounds.push(box)
  }

  for (let first = 0; first < bounds.length; first += 1) {
    for (let second = first + 1; second < bounds.length; second += 1) {
      const a = bounds[first]
      const b = bounds[second]
      const overlaps =
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      expect(overlaps, `toolbar buttons ${first} and ${second} overlap`).toBe(false)
    }
  }

  await expect(page.getByRole('button', { name: '重置数据' })).toBeEnabled()
  await expect(page.getByRole('button', { name: '全屏预览' })).toBeEnabled()
}

export async function readPetToyFullscreenState(page) {
  return page.evaluate(() => {
    const element = document.fullscreenElement
    return {
      isStage: Boolean(element?.matches('.preview-stage')),
      isDocumentRoot: element === document.documentElement,
      isPreviewRoot: Boolean(element?.matches('.preview-page')),
      containsPreviewHeading: Boolean(element?.querySelector('.preview-heading')),
      containsSiteHeader: Boolean(element?.querySelector('.site-header')),
      elementClassName: element?.className ?? null,
    }
  })
}

async function enterPetToyFullscreen(page) {
  await page.getByRole('button', { name: '全屏预览' }).click()
  await expect
    .poll(async () => (await readPetToyFullscreenState(page)).isStage)
    .toBe(true)
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      }),
  )
}

export async function runPetToyFullscreenRegression(page, problems) {
  const frame = await openPetToyPreview(page, 'front')
  await waitForPetToyFrame(frame)
  await setPetToyRoute(frame, '/products/1002')
  await expect(frame.getByRole('heading', { name: '绿背小恐龙', exact: true })).toBeVisible()

  const before = await previewRoute(page)
  const iframeSource = await page.locator('iframe.preview-frame').getAttribute('src')
  const hostUrl = page.url()

  await enterPetToyFullscreen(page)
  const fullscreen = await readPetToyFullscreenState(page)
  expect(fullscreen).toMatchObject({
    isStage: true,
    isDocumentRoot: false,
    isPreviewRoot: false,
    containsPreviewHeading: false,
    containsSiteHeader: false,
  })
  const metrics = await assertPetToyCanvasFits(page)
  expect(metrics.fullscreenClass).toContain('preview-stage')
  expect(metrics.stageRect.x).toBeCloseTo(0, 0)
  expect(metrics.stageRect.y).toBeCloseTo(0, 0)
  expect(metrics.stageRect.width).toBeCloseTo(metrics.viewport.width, 0)
  expect(metrics.stageRect.height).toBeCloseTo(metrics.viewport.height, 0)

  const controls = page.locator('.preview-fullscreen-controls')
  await expect(controls).toBeVisible()
  const resetButton = controls.getByRole('button', { name: '重置数据' })
  const exitButton = controls.getByRole('button', { name: '退出全屏' })
  await expect(resetButton).toBeEnabled()
  await expect(exitButton).toBeEnabled()
  await resetButton.click({ trial: true })
  await exitButton.click()
  await expect.poll(async () => (await previewRoute(page)).hash).toBe(before.hash)
  expect(await previewRoute(page)).toEqual(before)
  expect(await page.locator('iframe.preview-frame').getAttribute('src')).toBe(iframeSource)
  expect(page.url()).toBe(hostUrl)
  expect((await readPetToyFullscreenState(page)).isStage).toBe(false)

  await enterPetToyFullscreen(page)
  await page.keyboard.press('Escape')
  await expect
    .poll(async () => (await readPetToyFullscreenState(page)).isStage)
    .toBe(false)
  expect(await previewRoute(page)).toEqual(before)
  expect(await page.locator('iframe.preview-frame').getAttribute('src')).toBe(iframeSource)
  expect(page.url()).toBe(hostUrl)

  assertNoPetToyPreviewProblems(problems)
}

async function installStorageDecoys(frame) {
  await frame.locator('html').evaluate((_, decoys) => {
    Object.entries(decoys.local).forEach(([key, value]) => {
      localStorage.setItem(key, value)
    })
    Object.entries(decoys.session).forEach(([key, value]) => {
      sessionStorage.setItem(key, value)
    })
  }, STORAGE_DECOYS)
}

async function readStorage(frame) {
  return frame.locator('html').evaluate(() => {
    const snapshot = (storage) =>
      Object.fromEntries(
        Object.keys(storage).map((key) => [key, storage.getItem(key)]),
      )
    return {
      local: snapshot(localStorage),
      session: snapshot(sessionStorage),
    }
  })
}

function expectStorageDecoys(storage) {
  expect(storage.local).toMatchObject(STORAGE_DECOYS.local)
  expect(storage.session).toMatchObject(STORAGE_DECOYS.session)
}

async function waitForResetAcknowledgement(page) {
  await expect(
    page.getByRole('status').filter({ hasText: '演示数据已重置' }),
  ).toBeVisible()
}

export async function runPetToyFrontResetRegression(page, problems) {
  let frame = await openPetToyPreview(page, 'front')
  await waitForPetToyFrame(frame)
  await installStorageDecoys(frame)
  await loginPetToyFront(frame)

  await setPetToyRoute(frame, '/account/pets')
  await expect(frame.locator('.pet-card').filter({ hasText: '年糕' })).toBeVisible()
  await page.waitForTimeout(200)
  await expect(frame.getByRole('button', { name: '新增宠物', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '新增宠物', exact: true }).click()
  await frame.getByPlaceholder('例如：年糕').fill('重置验收犬')
  await frame.locator('.type-grid button').filter({ hasText: '狗' }).click()
  await frame.getByRole('button', { name: '保存档案' }).click()
  const addedPet = frame.locator('.pet-card').filter({ hasText: '重置验收犬' })
  try {
    await addedPet.waitFor({ state: 'visible', timeout: 15_000 })
  } catch (error) {
    const formError = frame.locator('.form-error')
    if (await formError.isVisible()) {
      throw new Error(`Pet creation returned a form error: ${await formError.textContent()}`, {
        cause: error,
      })
    }
    throw error
  }

  const beforeReset = await readStorage(frame)
  expect(Object.hasOwn(beforeReset.local, PET_TOY_FRONT_AUTH_KEY)).toBe(true)
  expect(JSON.parse(beforeReset.session[PET_TOY_FRONT_STATE_KEY]).pets).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ petName: '重置验收犬' }),
    ]),
  )

  await page.getByRole('button', { name: '重置数据' }).click()
  await waitForResetAcknowledgement(page)
  await expect
    .poll(async () => (await previewRoute(page)).hash.startsWith('#/login'))
    .toBe(true)
  await expect(frame.getByRole('heading', { name: '欢迎回来。' })).toBeVisible()

  const afterReset = await readStorage(frame)
  expect(Object.hasOwn(afterReset.local, PET_TOY_FRONT_AUTH_KEY)).toBe(false)
  expect(Object.hasOwn(afterReset.session, PET_TOY_FRONT_AUTH_KEY)).toBe(false)
  expect(JSON.parse(afterReset.session[PET_TOY_FRONT_STATE_KEY]).pets).not.toEqual(
    expect.arrayContaining([
      expect.objectContaining({ petName: '重置验收犬' }),
    ]),
  )
  expectStorageDecoys(afterReset)

  await loginPetToyFront(frame)
  await setPetToyRoute(frame, '/account/pets')
  await expect(frame.getByRole('button', { name: '新增宠物', exact: true })).toBeVisible()
  await expect(frame.locator('.pet-card').filter({ hasText: '重置验收犬' })).toHaveCount(0)
  expectStorageDecoys(await readStorage(frame))

  assertNoPetToyPreviewProblems(problems)
}

export async function runPetToyAdminResetRegression(page, problems) {
  let frame = await openPetToyPreview(page, 'admin')
  await waitForPetToyFrame(frame)
  await installStorageDecoys(frame)
  await loginPetToyAdmin(frame)

  await setPetToyRoute(frame, '/admin/inventory-records')
  await expect(frame.getByRole('heading', { name: '库存变动明细' })).toBeVisible()
  let inventoryRow = frame.locator('tr').filter({ hasText: 'SKU3001' }).first()
  await inventoryRow.getByRole('button', { name: '调整' }).click()
  const drawer = frame.locator('.el-drawer').filter({ hasText: '调整库存' })
  await drawer.locator('.el-input-number input').fill('12')
  await drawer.locator('textarea').fill('重置协议验收补货')
  await drawer.getByRole('button', { name: '确认调整' }).click()
  await expect(frame.getByText('7 → 12').first()).toBeVisible()

  const beforeReset = await readStorage(frame)
  expect(Object.hasOwn(beforeReset.local, PET_TOY_ADMIN_AUTH_KEY)).toBe(true)
  expect(
    JSON.parse(beforeReset.session[PET_TOY_ADMIN_STATE_KEY])
      .products.find((product) => product.id === 1001)
      .skus.find((sku) => sku.id === 3001).stock,
  ).toBe(12)

  await page.getByRole('button', { name: '重置数据' }).click()
  await waitForResetAcknowledgement(page)
  await expect
    .poll(async () => (await previewRoute(page)).hash.startsWith('#/admin/login'))
    .toBe(true)
  await expect(frame.getByRole('heading', { name: '欢迎回来' })).toBeVisible()

  const afterReset = await readStorage(frame)
  expect(Object.hasOwn(afterReset.local, PET_TOY_ADMIN_AUTH_KEY)).toBe(false)
  expect(Object.hasOwn(afterReset.session, PET_TOY_ADMIN_AUTH_KEY)).toBe(false)
  expect(
    JSON.parse(afterReset.session[PET_TOY_ADMIN_STATE_KEY])
      .products.find((product) => product.id === 1001)
      .skus.find((sku) => sku.id === 3001).stock,
  ).toBe(7)
  expectStorageDecoys(afterReset)

  await loginPetToyAdmin(frame)
  await setPetToyRoute(frame, '/admin/inventory-records')
  await expect(frame.getByRole('heading', { name: '库存变动明细' })).toBeVisible()
  inventoryRow = frame.locator('tr').filter({ hasText: 'SKU3001' }).first()
  await expect(inventoryRow).toContainText('6 → 7')
  await expect(frame.getByText('7 → 12')).toHaveCount(0)
  expectStorageDecoys(await readStorage(frame))

  assertNoPetToyPreviewProblems(problems)
}

export async function loginPetToyFront(frame) {
  await setPetToyRoute(frame, '/login')
  await expect(frame.getByRole('heading', { name: '欢迎回来。' })).toBeVisible()
  await expect(frame.getByAltText('图形验证码')).toBeVisible()
  await frame.locator('input[autocomplete="username"]').fill('demo_user')
  await frame.locator('input[autocomplete="current-password"]').fill('User123456')
  await frame.locator('#captcha').fill('DEMO')
  await frame.getByRole('button', { name: '登录', exact: true }).click()
  await expect(frame.getByRole('link', { name: '毛球研究所首页' })).toBeVisible()
}

export async function loginPetToyAdmin(frame) {
  await setPetToyRoute(frame, '/admin/login')
  await expect(frame.getByRole('heading', { name: '欢迎回来' })).toBeVisible()
  await expect(frame.getByAltText('图形验证码')).toBeVisible()
  await frame.getByPlaceholder('请输入用户名').fill('admin')
  await frame.getByPlaceholder('请输入登录密码').fill('Admin123456')
  await frame.getByPlaceholder('输入右侧字符').fill('DEMO')
  await frame.getByRole('button', { name: '登录管理后台' }).click()
  await expect(
    frame.getByRole('heading', { name: /今天还有新的订单要处理/ }),
  ).toBeVisible()
}

async function expectInternalLink(frame, locator, targetHash, page) {
  await expect(locator).not.toHaveAttribute('target', '_blank')
  await locator.click()
  await expectPetToyRoute(page, targetHash)
  await expect(page.locator('iframe.preview-frame')).toHaveCount(1)
}

async function expectVisibleRoute(frame, route, assertion, page) {
  await setPetToyRoute(frame, route)
  await expectPetToyRoute(page, route.startsWith('#') ? route : `#${route}`)
  await assertion()
}

export async function runPetToyNavigationRegression(page, problems) {
  let frame = await openPetToyPreview(page, 'front')
  await waitForPetToyFrame(frame)

  await setPetToyRoute(frame, '/products')
  await expect(
    frame.getByRole('heading', { name: /找到它的.*那一类好玩具/ }),
  ).toBeVisible()
  const productCard = frame.locator('.product-card').filter({ hasText: '绿背小恐龙' }).first()
  await expectInternalLink(
    frame,
    productCard.locator('.product-image-link'),
    '#/products/1002',
    page,
  )

  await setPetToyRoute(frame, '/products')
  await expect(productCard.locator('h3 a')).toBeVisible()
  await expectInternalLink(
    frame,
    productCard.locator('h3 a'),
    '#/products/1002',
    page,
  )
  await loginPetToyFront(frame)
  await setPetToyRoute(frame, '/products/1002')
  await expect(frame.getByRole('heading', { name: '绿背小恐龙', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '加入玩具袋' }).click()

  await setPetToyRoute(frame, '/cart')
  await expect(frame.getByRole('heading', { name: '我的玩具袋。' })).toBeVisible()
  let cartItem = frame.locator('.cart-item').filter({ hasText: '绿背小恐龙' })
  await expectInternalLink(
    frame,
    cartItem.locator('.item-image'),
    '#/products/1002',
    page,
  )

  await setPetToyRoute(frame, '/cart')
  cartItem = frame.locator('.cart-item').filter({ hasText: '绿背小恐龙' })
  await expectInternalLink(
    frame,
    cartItem.locator('.item-copy h2 a'),
    '#/products/1002',
    page,
  )

  await setPetToyRoute(frame, '/checkout')
  await expect(frame.getByRole('heading', { name: '确认这一单。' })).toBeVisible()
  await expectInternalLink(
    frame,
    frame.locator('.checkout-items article a').first(),
    '#/products/1002',
    page,
  )

  await setPetToyRoute(frame, '/account/orders/5001')
  await expect(frame.getByRole('heading', { name: '物流时间线' })).toBeVisible()
  const orderItemLink = frame.locator('.detail-items article a').first()
  const orderItemTarget = await orderItemLink.getAttribute('href')
  expect(orderItemTarget).toMatch(/^#\/products\/\d+$/)
  await expectInternalLink(
    frame,
    orderItemLink,
    orderItemTarget,
    page,
  )

  const frontRoutes = [
    ['/products', () => frame.getByRole('heading', { name: /找到它的.*那一类好/ })],
    ['/cart', () => frame.getByRole('heading', { name: '我的玩具袋。' })],
    ['/checkout', () => frame.getByRole('heading', { name: '确认这一单。' })],
    [
      '/account/aftersales',
      () => frame.getByRole('button', { name: /全部售后/ }),
    ],
    ['/knowledge', () => frame.getByRole('heading', { name: /养宠这件小事/ })],
    ['/about', () => frame.getByRole('heading', { name: /先把.*放在.*前面/ })],
  ]
  for (const [route, locate] of frontRoutes) {
    await expectVisibleRoute(frame, route, () => expect(locate()).toBeVisible(), page)
    await expect(frame.locator('a[target="_blank"]')).toHaveCount(0)
  }

  await page.getByRole('button', { name: /管理端/ }).click()
  frame = page.frameLocator('iframe.preview-frame')
  await expect(page.locator('iframe.preview-frame')).toHaveAttribute(
    'src',
    /\/admin\/\?/,
  )
  await waitForPetToyFrame(frame)
  await loginPetToyAdmin(frame)
  const adminRoutes = [
    ['/admin/workbench', () => frame.getByText('待处理事项', { exact: true })],
    ['/admin/products', () => frame.getByRole('heading', { name: '全部商品' })],
    ['/admin/orders', () => frame.getByRole('heading', { name: '订单列表' })],
    ['/admin/aftersales', () => frame.getByRole('heading', { name: '售后申请' })],
    ['/admin/inventory-records', () => frame.getByRole('heading', { name: '库存变动明细' })],
    ['/admin/users', () => frame.getByRole('heading', { name: '用户列表' })],
    ['/admin/store', () => frame.locator('.store-page h1, h1').first()],
    ['/admin/articles', () => frame.getByRole('heading', { name: '知识文章' })],
  ]
  for (const [route, locate] of adminRoutes) {
    await expectVisibleRoute(frame, route, () => expect(locate()).toBeVisible(), page)
    await expect(frame.locator('a[target="_blank"]')).toHaveCount(0)
  }

  assertNoPetToyPreviewProblems(problems)
}
