import { join } from 'node:path'

import { expect } from '@playwright/test'

export const MENS_VIEWPORTS = [
  { name: 'desktop', width: 2560, height: 1440 },
  { name: 'mobile', width: 390, height: 844 },
]

export const MENS_STORAGE = {
  frontState: 'vibe-coding-wiki:mens-formalwear-store:front:state:v1',
  adminState: 'vibe-coding-wiki:mens-formalwear-store:admin:state:v1',
  frontToken: 'vibe-coding-wiki:mens-formalwear-store:front:token:v1',
  frontSession: 'vibe-coding-wiki:mens-formalwear-store:front:session:v1',
  adminToken: 'vibe-coding-wiki:mens-formalwear-store:admin:token:v1',
  adminSession: 'vibe-coding-wiki:mens-formalwear-store:admin:session:v1',
}

const DECOYS = {
  local: {
    'portfolio:selected-project': 'keep-portfolio-local',
    'vibe-coding-wiki:pet-toy-store:front:auth:v1': 'keep-pet-local',
    'vibe-coding-wiki:furniture-home-store:admin:auth:v1': 'keep-furniture-local',
    'vibe-coding-wiki:mens-formalwear-store:admin:token:v1': 'keep-admin-local',
  },
  session: {
    'portfolio:preview-state': 'keep-portfolio-session',
    'vibe-coding-wiki:pet-toy-store:front:state:v1': 'keep-pet-session',
    'vibe-coding-wiki:furniture-home-store:admin:state:v1': 'keep-furniture-session',
    'vibe-coding-wiki:mens-formalwear-store:admin:state:v1': 'keep-admin-state',
  },
}

const ADMIN_DECOYS = {
  local: {
    'portfolio:selected-project': 'keep-portfolio-local',
    'vibe-coding-wiki:pet-toy-store:front:auth:v1': 'keep-pet-local',
    'vibe-coding-wiki:furniture-home-store:admin:auth:v1': 'keep-furniture-local',
    [MENS_STORAGE.frontToken]: 'keep-front-local',
  },
  session: {
    'portfolio:preview-state': 'keep-portfolio-session',
    'vibe-coding-wiki:pet-toy-store:front:state:v1': 'keep-pet-session',
    'vibe-coding-wiki:furniture-home-store:admin:state:v1': 'keep-furniture-session',
    [MENS_STORAGE.frontState]: 'keep-front-state',
  },
}

export function collectMensPreviewProblems(page, context) {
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

export function assertNoMensPreviewProblems(problems, origin) {
  expect(problems.failedRequests).toEqual([])
  expect(problems.badResponses).toEqual([])
  expect(problems.consoleErrors).toEqual([])
  expect(problems.pageErrors).toEqual([])
  expect(problems.popups).toEqual([])
  expect(
    problems.httpRequests.filter((url) => {
      const parsed = new URL(url)
      return (
        parsed.origin !== origin ||
        parsed.pathname === '/api' ||
        parsed.pathname.startsWith('/api/')
      )
    }),
  ).toEqual([])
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

async function assertNoHorizontalOverflow(page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true)
}

export async function assertMensPortfolioDetail(page) {
  await page.goto('/projects')
  await expect(page.locator('.catalog-shell')).toBeVisible()
  await assertNoHorizontalOverflow(page)
  const card = page.locator('.project-sample[data-project-slug="mens-formalwear-store"]')
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeVisible()
  await expect(card.getByRole('heading', { name: '男士正装独立站', exact: true })).toBeVisible()
  const cardImage = card.locator('.sample-screen img')
  await expect(cardImage).toHaveAttribute(
    'src',
    '/assets/images/projects/mens-formalwear-store.png',
  )
  await expect
    .poll(() =>
      cardImage.evaluate((image) => ({
        complete: image.complete,
        width: image.naturalWidth,
        height: image.naturalHeight,
      })),
    )
    .toEqual({ complete: true, width: 2560, height: 1440 })
  await card.locator('.project-card-link').click()
  await expect(page).toHaveURL(/\/projects\/mens-formalwear-store$/)
  await expect(page.getByRole('heading', { name: '男士正装独立站', exact: true })).toBeVisible()
  await expect(page.locator('.feature-list')).toContainText('结构化尺码表与尺码助手')
  const screenshot = page.locator('.case-screenshot img')
  await expect(screenshot).toHaveAttribute(
    'src',
    '/assets/images/projects/mens-formalwear-store.png',
  )
  await expect
    .poll(() =>
      screenshot.evaluate((image) => ({
        complete: image.complete,
        width: image.naturalWidth,
        height: image.naturalHeight,
        fit: getComputedStyle(image).objectFit,
      })),
    )
    .toEqual({ complete: true, width: 2560, height: 1440, fit: 'contain' })
  await assertNoHorizontalOverflow(page)
}

export async function waitForMensFrame(page) {
  const iframe = page.locator('iframe.preview-frame')
  await expect(iframe).toBeVisible()
  await expect(iframe).toHaveClass(/is-ready/)
  const frame = page.frameLocator('iframe.preview-frame')
  await expect(frame.locator('#app')).not.toBeEmpty()
  await expect(page.locator('.preview-overlay')).toHaveCount(0)
  return frame
}

export async function openMensSideFromDetail(page, side) {
  await page.getByRole('link', { name: side === 'front' ? '打开用户端' : '打开管理端' }).click()
  await expect(page).toHaveURL(`/preview/mens-formalwear-store/${side}`)
  const iframe = page.locator('iframe.preview-frame')
  await expect(iframe).toHaveAttribute(
    'src',
    new RegExp(`^/demos/mens-formalwear-store/${side}/\\?`),
  )
  const sandbox = await iframe.getAttribute('sandbox')
  expect(sandbox).toContain('allow-scripts')
  expect(sandbox).toContain('allow-forms')
  expect(sandbox).toContain('allow-same-origin')
  expect(sandbox).not.toContain('allow-popups')
  return waitForMensFrame(page)
}

export async function openMensPreview(page, side) {
  await page.goto(`/preview/mens-formalwear-store/${side}?start=1`)
  return waitForMensFrame(page)
}

export async function setMensRoute(frame, route) {
  await frame.locator('body').evaluate((_, target) => {
    window.location.hash = `#${target}`
  }, route)
}

export async function expectMensHash(page, pattern) {
  await expect
    .poll(() =>
      page.locator('iframe.preview-frame').evaluate((iframe) => iframe.contentWindow.location.hash),
    )
    .toMatch(pattern)
}

export async function loginMensFront(frame, { navigate = true } = {}) {
  if (navigate) await setMensRoute(frame, '/login')
  await expect(frame.getByPlaceholder('请输入 11 位手机号')).toBeVisible()
  await frame.getByPlaceholder('请输入 11 位手机号').fill('13800008206')
  await frame.getByPlaceholder('请输入登录密码').fill('Customer123')
  await frame.getByPlaceholder('输入右侧字符').fill('DEMO')
  await frame.getByRole('button', { name: '登录', exact: true }).click()
  await expect(frame.getByText('林川', { exact: true }).first()).toBeVisible()
}

export async function loginMensAdmin(frame) {
  await frame.getByPlaceholder('请输入用户名').fill('admin')
  await frame.getByPlaceholder('请输入密码').fill('Admin12345')
  await frame.getByPlaceholder('请输入验证码').fill('DEMO')
  await frame.getByRole('button', { name: '登录', exact: true }).click()
  await expect(frame.locator('.admin-shell')).toBeVisible()
}

export async function assertMensCanvasFits(page) {
  const metrics = await page.locator('iframe.preview-frame').evaluate((iframe) => {
    const stage = iframe.closest('.preview-stage')
    const canvas = iframe.closest('.preview-canvas')
    const stageRect = stage.getBoundingClientRect()
    const canvasRect = canvas.getBoundingClientRect()
    return {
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
      stageRect: {
        x: stageRect.x,
        y: stageRect.y,
        width: stageRect.width,
        height: stageRect.height,
      },
      canvasRect: {
        x: canvasRect.x,
        y: canvasRect.y,
        width: canvasRect.width,
        height: canvasRect.height,
        right: canvasRect.right,
        bottom: canvasRect.bottom,
      },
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
  expect(metrics.canvasRect.right).toBeLessThanOrEqual(
    metrics.stageRect.x + metrics.stageRect.width + 1,
  )
  expect(metrics.canvasRect.bottom).toBeLessThanOrEqual(
    metrics.stageRect.y + metrics.stageRect.height + 1,
  )
  expect(metrics.document.scroll).toBeLessThanOrEqual(metrics.document.client + 1)
}

export async function assertMensToolbar(page) {
  const buttons = page.locator('.preview-toolbar button:visible')
  const count = await buttons.count()
  expect(count).toBeGreaterThanOrEqual(3)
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
        a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y,
      ).toBe(false)
    }
  }
}

export async function runMensFullscreenRegression(page, frame) {
  const before = await page
    .locator('iframe.preview-frame')
    .evaluate((iframe) => iframe.contentWindow.location.hash)
  await page.getByRole('button', { name: '全屏预览', exact: true }).click()
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement?.matches('.preview-stage'))))
    .toBe(true)
  expect(
    await page.evaluate(() => ({
      isStage: Boolean(document.fullscreenElement?.matches('.preview-stage')),
      isRoot: document.fullscreenElement === document.documentElement,
      hasPageHeading: Boolean(document.fullscreenElement?.querySelector('.preview-heading')),
    })),
  ).toEqual({ isStage: true, isRoot: false, hasPageHeading: false })
  await expect(page.getByRole('button', { name: '退出全屏', exact: true }).last()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  expect(
    await page
      .locator('iframe.preview-frame')
      .evaluate((iframe) => iframe.contentWindow.location.hash),
  ).toBe(before)
  expect(await page.locator('iframe.preview-frame').count()).toBe(1)
}

async function visitRoute(frame, route, text) {
  await setMensRoute(frame, route)
  await expect(frame.getByText(text, { exact: false }).first()).toBeVisible()
}

async function assertOverlayCycle(frame, { trigger, overlay, focus, closeWithEscape = true }) {
  const triggerLocator = trigger()
  await triggerLocator.click()
  const overlayLocator = overlay()
  await expect(overlayLocator).toBeVisible()
  await expect(overlayLocator.locator(focus).first()).toBeFocused()
  expect(await frame.locator('body').evaluate((element) => element.style.overflow)).toBe('hidden')
  if (closeWithEscape) {
    await frame.locator('body').press('Escape')
  }
  await expect(overlayLocator).toHaveCount(0)
  await expect(triggerLocator).toBeFocused()
  expect(await frame.locator('body').evaluate((element) => element.style.overflow)).not.toBe(
    'hidden',
  )
}

export async function runMensFrontApp(page, frame, viewport) {
  await assertMensCanvasFits(page)
  await assertMensToolbar(page)
  await runMensFullscreenRegression(page, frame)
  await expect(frame.locator('.site-header')).toBeVisible()
  await expect(frame.getByRole('heading', { name: /把一天/ })).toBeVisible()
  await assertVisibleImagesLoaded(frame)

  for (const [route, text] of [
    ['/philosophy', '穿得正确'],
    ['/scenes/meeting', '正式会议 / 清晰表达'],
    ['/outfits/1', '会议提案 / 深海蓝一套到底'],
    ['/coupons', '把礼遇留给下一次选择'],
    ['/announcements', '来自正式的消息'],
    ['/announcements/8', '年末服务公告'],
  ]) {
    await visitRoute(frame, route, text)
    await assertVisibleImagesLoaded(frame)
  }

  await setMensRoute(frame, '/products')
  await expect(frame.getByRole('heading', { name: /工作日正装/ })).toBeVisible()
  await assertOverlayCycle(frame, {
    trigger: () => frame.locator('.filter-trigger'),
    overlay: () => frame.locator('.filter-drawer'),
    focus: '[aria-label="关闭筛选"]',
  })
  await frame.getByPlaceholder('搜索商品、场景或面料').fill('午夜蓝')
  await expect(frame.locator('.catalog-product')).toHaveCount(1)
  await frame.getByRole('button', { name: '查看午夜蓝双排扣套装', exact: true }).click()
  await expectMensHash(page, /^#\/products\/1$/)
  await expect(frame.getByRole('heading', { name: '午夜蓝双排扣套装', exact: true })).toBeVisible()

  const sizeTrigger = frame.getByRole('button', { name: '尺码助手', exact: true })
  await sizeTrigger.click()
  const sizeDialog = frame.locator('.size-assistant-modal')
  await expect(sizeDialog).toBeVisible()
  await expect(sizeDialog.getByRole('button', { name: '关闭尺码助手' })).toBeFocused()
  await sizeDialog.getByRole('button', { name: '获取尺码建议', exact: true }).click()
  await expect(sizeDialog.getByText('主要建议', { exact: true })).toBeVisible()
  await expect(sizeDialog.getByText('备选建议', { exact: true }).first()).toBeVisible()
  await expect(frame.locator('.size-options button.active')).toHaveCount(0)
  await frame.locator('body').press('Escape')
  await expect(sizeDialog).toHaveCount(0)
  await expect(sizeTrigger).toBeFocused()

  const previewTrigger = frame.getByRole('button', { name: '全屏查看商品图片', exact: true })
  await previewTrigger.click()
  const previewLayer = frame.locator('.preview-layer')
  await expect(previewLayer).toBeVisible()
  await expect(previewLayer.locator('.preview-toolbar button')).toBeFocused()
  await frame.locator('body').press('Escape')
  await expect(previewLayer).toHaveCount(0)
  await expect(previewTrigger).toBeFocused()

  await loginMensFront(frame)
  await setMensRoute(frame, '/products/1')
  await expect(frame.getByRole('heading', { name: '午夜蓝双排扣套装', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '选择石墨灰', exact: true }).click()
  await frame.locator('.size-options button').filter({ hasText: /^48$/ }).click()
  await expect(frame.getByText(/现货 \d+ 件/)).toBeVisible()
  await frame.getByRole('button', { name: '加入购物袋', exact: true }).click()
  await expect(frame.locator('.toast-host')).toContainText('已加入购物袋')

  await setMensRoute(frame, '/cart')
  await expect(frame.getByRole('heading', { name: '整理本次选择', exact: true })).toBeVisible()
  await expect(
    frame.locator('.cart-product[href="#/products/1"]').filter({ hasText: '石墨灰 / 48' }),
  ).toBeVisible()
  await frame.getByRole('button', { name: /进入结算/ }).click()
  await expectMensHash(page, /^#\/checkout$/)
  await expect(frame.getByRole('heading', { name: '确认订单信息', exact: true })).toBeVisible()
  await expect(frame.locator('.submit-order')).toBeEnabled()

  await assertOverlayCycle(frame, {
    trigger: () => frame.getByRole('button', { name: '选择其他地址', exact: true }),
    overlay: () => frame.locator('.portal-drawer').filter({ hasText: '选择收货地址' }),
    focus: '[aria-label="关闭地址选择"]',
  })
  await assertOverlayCycle(frame, {
    trigger: () => frame.locator('.checkout-option'),
    overlay: () => frame.locator('.portal-modal').filter({ hasText: '选择优惠券' }),
    focus: '[aria-label="关闭优惠券选择"]',
  })

  await frame.locator('.submit-order').click()
  await expectMensHash(page, /^#\/payment\/\d+$/)
  await expect(frame.getByRole('heading', { name: '确认支付', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '模拟支付成功', exact: true }).click()
  await expect(frame.locator('.payment-result')).toContainText('模拟支付成功')
  await expect(frame.locator('.toast-host')).toContainText('订单已进入待发货')
  await frame.getByRole('link', { name: '查看订单详情', exact: true }).click()
  await expectMensHash(page, /^#\/orders\/\d+$/)
  await expect(frame.getByText('商品信息', { exact: true })).toBeVisible()

  for (const [route, text] of [
    ['/account/profile', '你的账户资料'],
    ['/account/addresses', '收货地址'],
    ['/account/preferences', '你的正装偏好档案'],
    ['/account/product-favorites', '商品收藏'],
    ['/account/outfit-favorites', '搭配收藏'],
    ['/account/orders', '订单列表'],
    ['/account/reviews', '我的评价'],
    ['/orders/92139', '商品信息'],
    ['/orders/92139/after-sales/new', '提交售后申请'],
    ['/after-sales/36', '售后商品'],
    ['/orders/92139/reviews/new', '分享真实穿着反馈'],
    ['/cart', '购物车还是空的'],
  ]) {
    await visitRoute(frame, route, text)
    await assertVisibleImagesLoaded(frame)
  }

  await setMensRoute(frame, '/after-sales/49')
  await expect(frame.locator('.after-sale-detail-main')).toContainText('待审核')
  const cancelAfterSale = frame.getByRole('button', { name: '取消售后', exact: true })
  await expect(cancelAfterSale).toBeVisible()
  await cancelAfterSale.click()
  const cancelDialog = frame.locator('.portal-modal').filter({ hasText: '取消售后申请' })
  await expect(cancelDialog).toBeVisible()
  await expect(cancelDialog.locator('[aria-label="关闭"]').first()).toBeFocused()
  await frame.locator('body').press('Escape')
  await expect(cancelDialog).toHaveCount(0)
  await expect(cancelAfterSale).toBeFocused()
  await cancelAfterSale.click()
  await frame.getByRole('button', { name: '确认取消', exact: true }).click()
  await expect(frame.locator('.toast-host')).toContainText('售后申请已取消')
  await expect(frame.locator('.after-sale-detail-main')).toContainText('已取消')

  if (viewport.name === 'mobile') {
    const origin = new URL(page.url()).origin
    await page.goto(`${origin}/demos/mens-formalwear-store/front/`)
    await expect(page.locator('.site-header')).toBeVisible()
    await expect(page.locator('.mobile-menu-button')).toBeVisible()
    await assertNoHorizontalOverflow(page)
    const menuButton = page.locator('.mobile-menu-button')
    await menuButton.click()
    const mobileNav = page.locator('#mobile-navigation')
    await expect(mobileNav).toBeVisible()
    await expect(page.locator('.mobile-menu-head button')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(mobileNav).toHaveCount(0)
    await expect(menuButton).toBeFocused()
    await page.goto(`${origin}/demos/mens-formalwear-store/front/#/products`)
    await expect(page.locator('.products-page')).toBeVisible()
    await assertNoHorizontalOverflow(page)
    const filterTrigger = page.locator('.filter-trigger')
    await filterTrigger.click()
    await expect(page.locator('.filter-drawer')).toBeVisible()
    await expect(page.locator('[aria-label="关闭筛选"]').first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('.filter-drawer')).toHaveCount(0)
    await expect(filterTrigger).toBeFocused()
    await page.goto(`${origin}/demos/mens-formalwear-store/front/#/after-sales/36`)
    await expect(page.locator('.after-sale-detail-main')).toBeVisible()
    await assertNoHorizontalOverflow(page)
  }
}

export async function adjustMensInventory(
  frame,
  { skuCode = 'SUIT-NAVY-48', quantity = 2, reason = '浏览器验收补货' } = {},
) {
  await setMensRoute(frame, '/inventory')
  const row = frame.locator('.el-table__body tr').filter({ hasText: skuCode }).first()
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: '调整库存', exact: true }).click()
  const drawer = frame.locator('.el-drawer').filter({ hasText: '调整库存' })
  await expect(drawer).toBeVisible()
  await drawer.locator('.el-input-number input').fill(String(quantity))
  await drawer.locator('textarea').fill(reason)
  await drawer.getByRole('button', { name: '确认调整', exact: true }).click()
  await expectAdminMessage(frame, '库存已调整并生成流水')
  return row
}

async function chooseElementOption(frame, select, label) {
  await select.click()
  const option = frame
    .locator('.el-select-dropdown__item:visible')
    .filter({ hasText: label })
    .first()
  await expect(option).toBeVisible()
  await option.click()
}

async function expectAdminMessage(frame, text) {
  await expect(frame.locator('.el-message').filter({ hasText: text }).last()).toBeVisible()
}

export async function runMensAdminJourney(page, frame, viewport) {
  await loginMensAdmin(frame)
  await assertMensCanvasFits(page)
  await assertMensToolbar(page)
  await runMensFullscreenRegression(page, frame)

  for (const [route, text] of [
    ['/workbench', '常用操作'],
    ['/dashboard', '支付与退款趋势'],
    ['/admin-users', '管理员账号'],
    ['/roles', '角色与页面权限'],
    ['/products', '商品管理'],
    ['/products/new', '基础信息'],
    ['/products/1/edit', '尺码与 SKU 矩阵'],
    ['/inventory', 'SUIT-NAVY-48'],
    ['/dictionaries', '商品分类'],
    ['/orders', '订单管理'],
    ['/orders/92009', '商品快照'],
    ['/after-sales', '售后管理'],
    ['/after-sales/36', '处理时间线'],
    ['/customers', '顾客管理'],
    ['/coupons', '优惠券管理'],
    ['/reviews', '评价管理'],
    ['/content/home', '首页内容管理'],
    ['/content/scenes', '场景专题管理'],
    ['/content/outfits', '成套搭配管理'],
    ['/content/announcements', '公告管理'],
  ]) {
    await visitRoute(frame, route, text)
    await assertVisibleImagesLoaded(frame)
  }

  const adjustedRow = await adjustMensInventory(frame)
  await expect(adjustedRow.locator('td').nth(4)).toHaveText('8')

  await setMensRoute(frame, '/orders/92139')
  await expect(frame.locator('.admin-content')).toContainText('待发货')
  await frame.getByRole('button', { name: '订单发货', exact: true }).click()
  const shipDrawer = frame.locator('.el-drawer').filter({ hasText: '订单发货' })
  await expect(shipDrawer).toBeVisible()
  await chooseElementOption(
    frame,
    shipDrawer.locator('.el-form-item').filter({ hasText: '快递公司' }).locator('.el-select'),
    '顺丰速运',
  )
  await shipDrawer
    .locator('.el-form-item')
    .filter({ hasText: '运单号' })
    .locator('input')
    .fill('SF-BROWSER-92139')
  await shipDrawer.getByRole('button', { name: '确认发货', exact: true }).click()
  await expectAdminMessage(frame, '发货成功')
  await expect(frame.getByRole('button', { name: '推进物流', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '推进物流', exact: true }).click()
  const advanceDrawer = frame.locator('.el-drawer').filter({ hasText: '推进物流' })
  await expect(advanceDrawer).toBeVisible()
  await advanceDrawer.locator('textarea').fill('浏览器验收物流推进')
  await advanceDrawer.getByRole('button', { name: '确认推进', exact: true }).click()
  await expectAdminMessage(frame, '物流状态已推进')

  await setMensRoute(frame, '/after-sales/36')
  await expect(frame.locator('.admin-content')).toContainText('待退款')
  await frame.getByRole('button', { name: '处理退款', exact: true }).click()
  const refundDialog = frame.locator('.el-dialog').filter({ hasText: '模拟退款' })
  await expect(refundDialog).toBeVisible()
  await refundDialog.getByRole('button', { name: '模拟退款成功', exact: true }).click()
  await expectAdminMessage(frame, '退款成功')
  await expect(frame.locator('.admin-content')).toContainText('已完成')

  await setMensRoute(frame, '/products/1/edit')
  await expect(frame.getByRole('button', { name: '保存商品', exact: true })).toBeVisible()
  await frame
    .locator('.color-list article')
    .first()
    .getByRole('button', { name: '编辑', exact: true })
    .click()
  const colorDialog = frame.locator('.el-dialog').filter({ hasText: '编辑颜色与图集' })
  await expect(colorDialog).toBeVisible()
  const beforeImages = await colorDialog.locator('.image-preview-grid img').count()
  await colorDialog
    .locator('input[type="file"]')
    .setInputFiles(
      join(
        process.cwd(),
        'demos/mens-formalwear-store/admin/public/media/product/home-scenes-1600.webp',
      ),
    )
  await expectAdminMessage(frame, '商品图片上传成功')
  await expect(colorDialog.locator('.image-preview-grid img')).toHaveCount(beforeImages + 1)
  await colorDialog.getByRole('button', { name: '保存颜色', exact: true }).click()
  await expectAdminMessage(frame, '颜色已更新')
  await frame.getByRole('button', { name: '保存商品', exact: true }).click()
  await expectAdminMessage(frame, '商品已保存')

  if (viewport.name === 'mobile') {
    const origin = new URL(page.url()).origin
    await page.goto(`${origin}/demos/mens-formalwear-store/admin/`)
    await expect(page.locator('.admin-shell')).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await assertVisibleImagesLoaded(page)
    await page.goto(`${origin}/demos/mens-formalwear-store/admin/#/inventory`)
    const firstInventoryRow = page.locator('.el-table__body tbody tr.el-table__row').first()
    await firstInventoryRow.locator('td.el-table-fixed-column--right .el-button').first().click()
    const drawer = page.locator('.el-drawer.open')
    await expect(drawer).toBeVisible()
    await expect
      .poll(() =>
        drawer.evaluate((element) => {
          const rect = element.getBoundingClientRect()
          return {
            left: rect.left,
            right: rect.right,
            width: rect.width,
            viewport: innerWidth,
          }
        }),
      )
      .toEqual({ left: 0, right: 390, width: 390, viewport: 390 })
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
  }
}

async function installDecoys(frame, decoys) {
  await frame.locator('html').evaluate((_, values) => {
    Object.entries(values.local).forEach(([key, value]) => {
      if (value !== undefined) localStorage.setItem(key, value)
    })
    Object.entries(values.session).forEach(([key, value]) => {
      if (value !== undefined) sessionStorage.setItem(key, value)
    })
  }, decoys)
}

async function readStorage(frame) {
  return frame.locator('html').evaluate(() => ({
    local: Object.fromEntries(
      Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)]),
    ),
    session: Object.fromEntries(
      Object.keys(sessionStorage).map((key) => [key, sessionStorage.getItem(key)]),
    ),
  }))
}

function expectDecoys(storage, decoys) {
  for (const [area, values] of Object.entries(decoys)) {
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined) expect(storage[area][key]).toBe(value)
    }
  }
}

async function waitForReset(page) {
  await page.getByRole('button', { name: '重置数据', exact: true }).click()
  await expect(page.locator('.reset-feedback')).toContainText('演示数据已重置')
}

export async function runMensFrontReset(page, frame) {
  await installDecoys(frame, DECOYS)
  await loginMensFront(frame)
  await setMensRoute(frame, '/products/1')
  await expect(frame.getByRole('heading', { name: '午夜蓝双排扣套装', exact: true })).toBeVisible()
  await frame.getByRole('button', { name: '选择石墨灰', exact: true }).click()
  await frame.locator('.size-options button').filter({ hasText: /^48$/ }).click()
  await frame.getByRole('button', { name: '加入购物袋', exact: true }).click()
  await expect(frame.locator('.toast-host')).toContainText('已加入购物袋')
  await setMensRoute(frame, '/cart')
  await expect(
    frame.locator('.cart-product[href="#/products/1"]').filter({ hasText: '石墨灰 / 48' }),
  ).toBeVisible()

  const before = await readStorage(frame)
  expect(before.local[MENS_STORAGE.frontToken]).toBeTruthy()
  expect(before.local[MENS_STORAGE.frontSession]).toBeTruthy()
  expect(
    JSON.parse(before.session[MENS_STORAGE.frontState]).cartItems.some(
      (item) => item.skuId === 4 && item.status === 1,
    ),
  ).toBe(true)

  await waitForReset(page)
  await expectMensHash(page, /^#\/login/)
  await expect(frame.getByPlaceholder('请输入 11 位手机号')).toBeVisible()
  const after = await readStorage(frame)
  expect(after.local[MENS_STORAGE.frontToken]).toBeUndefined()
  expect(after.local[MENS_STORAGE.frontSession]).toBeUndefined()
  expect(
    JSON.parse(after.session[MENS_STORAGE.frontState]).cartItems.some(
      (item) => item.skuId === 4 && item.status === 1,
    ),
  ).toBe(false)
  expectDecoys(after, DECOYS)

  await loginMensFront(frame, { navigate: false })
  await setMensRoute(frame, '/cart')
  await expect(
    frame.locator('.cart-product[href="#/products/1"]').filter({ hasText: '石墨灰 / 48' }),
  ).toHaveCount(0)
  expectDecoys(await readStorage(frame), DECOYS)
}

export async function runMensAdminReset(page, frame) {
  await installDecoys(frame, ADMIN_DECOYS)
  await loginMensAdmin(frame)
  const row = await adjustMensInventory(frame)
  await expect(row.locator('td').nth(4)).toHaveText('8')
  let storage = await readStorage(frame)
  expect(storage.local[MENS_STORAGE.adminToken]).toBeTruthy()
  expect(storage.local[MENS_STORAGE.adminSession]).toBeTruthy()
  expect(
    JSON.parse(storage.session[MENS_STORAGE.adminState]).skus.find((sku) => sku.id === 1)
      .stockQuantity,
  ).toBe(8)

  await waitForReset(page)
  await expectMensHash(page, /^#\/login/)
  await expect(frame.getByPlaceholder('请输入用户名')).toBeVisible()
  storage = await readStorage(frame)
  expect(storage.local[MENS_STORAGE.adminToken]).toBeUndefined()
  expect(storage.local[MENS_STORAGE.adminSession]).toBeUndefined()
  expect(
    JSON.parse(storage.session[MENS_STORAGE.adminState]).skus.find((sku) => sku.id === 1)
      .stockQuantity,
  ).toBe(6)
  expectDecoys(storage, ADMIN_DECOYS)

  await loginMensAdmin(frame)
  await setMensRoute(frame, '/inventory')
  const restoredRow = frame
    .locator('.el-table__body tr')
    .filter({ hasText: 'SUIT-NAVY-48' })
    .first()
  await expect(restoredRow).toBeVisible()
  await expect(restoredRow.locator('td').nth(4)).toHaveText('6')
  expectDecoys(await readStorage(frame), ADMIN_DECOYS)
}
