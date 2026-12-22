import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { installMockRuntime } from '@vibe-coding-wiki/mock-runtime'
import { createDemoSeed as createAdminSeed } from '../demos/mens-formalwear-store/admin/src/mock/data.js'
import { createAdminHandlers } from '../demos/mens-formalwear-store/admin/src/mock/handlers.js'
import { createDemoSeed as createFrontSeed } from '../demos/mens-formalwear-store/front/src/mock/data.js'
import { createFrontHandlers } from '../demos/mens-formalwear-store/front/src/mock/handlers.js'

const runtimes = []
const FRONT_AUTH = { authorization: 'Bearer mock-mf-front-access-1' }
const FRONT_SECONDARY_AUTH = { authorization: 'Bearer mock-mf-front-access-10' }
const ADMIN_AUTH = { authorization: 'Bearer mock-mf-admin-access-1' }
const PRODUCT_OPS_AUTH = { authorization: 'Bearer mock-mf-admin-access-2' }

function install(handlers, seed) {
  const runtime = installMockRuntime({ handlers, seed })
  runtimes.push(runtime)
  return runtime
}

function installFront() {
  return install(createFrontHandlers(), createFrontSeed())
}

function installAdmin() {
  return install(createAdminHandlers(), createAdminSeed())
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const init = { method, headers: { ...headers } }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const response = await fetch(path, init)
  return { status: response.status, payload: await response.json() }
}

async function loginFront(account = '13800008206', password = 'Customer123') {
  return request('/api/customer/auth/sessions', {
    method: 'POST',
    body: {
      account,
      password,
      captchaId: 'demo-captcha',
      captchaCode: 'DEMO',
    },
  })
}

async function loginAdmin(account = 'admin', password = 'Admin12345') {
  return request('/api/admin/auth/sessions', {
    method: 'POST',
    body: {
      account,
      password,
      captchaId: 'demo-captcha',
      captchaCode: 'DEMO',
    },
  })
}

function nowText() {
  const date = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function collectApiPaths(root) {
  const paths = []
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const file = join(dir, name)
      return statSync(file).isDirectory() ? walk(file) : [file]
    })
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/\b(get|post)\(\s*([`'"])(.*?)\2/g)) {
      const normalized = match[3].replace(/\$\{[^}]+\}/g, ':param')
      if (normalized.startsWith('/customer/') || normalized.startsWith('/admin/')) {
        paths.push(`${match[1].toUpperCase()} /api${normalized}`)
      }
    }
  }
  return [...new Set(paths)]
}

function pathShape(path) {
  return path
    .split('/')
    .map((segment) => (segment.startsWith(':') ? ':param' : segment))
    .join('/')
}

afterEach(() => {
  while (runtimes.length) runtimes.pop().uninstall()
})

describe('mens-formalwear-store mock coverage and isolation', () => {
  it('maps every audited front and admin API to unique project-owned handlers', () => {
    const front = createFrontHandlers()
    const admin = createAdminHandlers()
    expect(front).toHaveLength(62)
    expect(admin).toHaveLength(58)
    expect(new Set(front.map((item) => `${item.method} ${item.path}`)).size).toBe(62)
    expect(new Set(admin.map((item) => `${item.method} ${item.path}`)).size).toBe(58)
    expect(front.every((item) => item.path.startsWith('/api/customer/'))).toBe(true)
    expect(admin.every((item) => item.path.startsWith('/api/admin/'))).toBe(true)

    const projectRoot = resolve(process.cwd(), 'demos/mens-formalwear-store')
    const compare = (side, handlers) => {
      const apiPaths = collectApiPaths(resolve(projectRoot, side, 'src/api'))
      const handlerShapes = new Set(
        handlers.map((item) => `${item.method.toUpperCase()} ${pathShape(item.path)}`),
      )
      const missing = apiPaths.filter(
        (entry) => !handlerShapes.has(`${entry.split(' ')[0]} ${pathShape(entry.split(' ')[1])}`),
      )
      expect(missing).toEqual([])
    }
    compare('front', front)
    compare('admin', admin)
  })

  it('keeps front and admin seeds and runtimes independent in either order', async () => {
    const front = installFront()
    const admin = installAdmin()

    expect((await request('/api/admin/workbench', { headers: ADMIN_AUTH })).status).toBe(200)
    expect((await request('/api/customer/catalog/products')).payload.data.totalSize).toBe(6)

    const adminState = admin.getState()
    adminState.products.find((item) => item.id === 1).productName = '仅管理端修改'
    expect(
      (await request('/api/customer/catalog/products/1')).payload.data.name,
    ).toBe('午夜蓝双排扣套装')

    admin.uninstall()
    runtimes.splice(runtimes.indexOf(admin), 1)
    expect((await request('/api/customer/catalog/products')).status).toBe(200)
    expect((await request('/api/admin/workbench', { headers: ADMIN_AUTH })).status).toBe(404)

    front.uninstall()
    runtimes.splice(runtimes.indexOf(front), 1)
  })

  it('authenticates both demo customers, renews sessions, and isolates customer data', async () => {
    installFront()
    const badCaptcha = await request('/api/customer/auth/sessions', {
      method: 'POST',
      body: {
        account: '13800008206',
        password: 'Customer123',
        captchaId: 'demo-captcha',
        captchaCode: 'WRONG',
      },
    })
    expect(badCaptcha.status).toBe(400)
    expect(badCaptcha.payload.message).toBe('图形验证码错误')

    const login = await loginFront()
    expect(login.payload.data).toMatchObject({
      token: 'mock-mf-front-access-1',
      userId: '1',
      displayName: '林川',
    })
    expect((await request('/api/customer/account/profile')).status).toBe(401)
    expect(
      (await request('/api/customer/account/profile', { headers: FRONT_AUTH })).payload.data,
    ).toMatchObject({ nickname: '林川', phone: '13800008206' })
    expect(
      (
        await request('/api/customer/cart', { headers: FRONT_SECONDARY_AUTH })
      ).status,
    ).toBe(200)
    expect(
      (await request('/api/customer/orders/92009', { headers: FRONT_SECONDARY_AUTH })).status,
    ).toBe(404)
    const renewed = await request('/api/customer/auth/sessions/renew', {
      method: 'POST',
      headers: FRONT_AUTH,
    })
    expect(renewed.payload.data.token).toBe('mock-mf-front-access-1')

    const sms = await request('/api/customer/auth/smsCodes', {
      method: 'POST',
      body: { phone: '13800009999', scene: 'REGISTER' },
    })
    expect(sms.payload.data).toMatchObject({ mockCode: '123456', cooldownSeconds: 60 })
    const registered = await request('/api/customer/auth/registrations', {
      method: 'POST',
      body: { phone: '13800009999', smsCode: '123456', password: 'NewUser123' },
    })
    expect(registered.payload.data).toMatchObject({
      userId: '11',
      displayName: '正装会员9999',
      token: 'mock-mf-front-access-11',
    })
    expect((await loginFront('13800009999', 'NewUser123')).status).toBe(200)
    const duplicate = await request('/api/customer/auth/registrations', {
      method: 'POST',
      body: { phone: '13800009999', smsCode: '123456', password: 'NewUser123' },
    })
    expect(duplicate.status).toBe(409)
  })

  it('serves catalog search/filter/sort/detail with structured size data and outfit snapshots', async () => {
    const runtime = installFront()
    const all = await request('/api/customer/catalog/products?pageNum=1&pageSize=6')
    expect(all.payload.data.totalSize).toBe(6)
    expect(all.payload.data.content).toHaveLength(6)

    const search = await request('/api/customer/catalog/products?keyword=%E5%8D%88%E5%A4%9C%E8%93%9D')
    expect(search.payload.data.content.map((item) => item.id)).toEqual(['1'])

    const scene = await request('/api/customer/catalog/products?sceneId=8')
    expect(scene.payload.data.content.map((item) => item.id).sort()).toEqual(['1', '5'])

    const color = await request('/api/customer/catalog/products?colorCategoryId=17')
    expect(color.payload.data.content.map((item) => item.id).sort()).toEqual([
      '1',
      '3',
      '5',
      '6',
    ])

    const byPrice = await request('/api/customer/catalog/products?sort=priceAsc')
    const prices = byPrice.payload.data.content.map((item) => Number(item.minPrice))
    expect(prices).toEqual([...prices].sort((a, b) => a - b))

    const filters = await request('/api/customer/catalog/products/filters')
    expect(filters.payload.data.scenes).toHaveLength(3)
    expect(filters.payload.data.sizes).toEqual(expect.arrayContaining(['48', '50', '52', 'M', 'L', 'ONE']))

    const detail = await request('/api/customer/catalog/products/1')
    expect(detail.payload.data).toMatchObject({
      id: '1',
      name: '午夜蓝双排扣套装',
      categoryName: '西服套装',
      fabricName: '精纺羊毛',
    })
    expect(detail.payload.data.colors).toHaveLength(2)
    expect(detail.payload.data.sizes).toHaveLength(3)
    expect(detail.payload.data.skus).toHaveLength(5)
    expect(detail.payload.data.measureItems).toHaveLength(4)
    expect(detail.payload.data.skus.find((sku) => sku.skuCode === 'SUIT-NAVY-52')).toMatchObject({
      salePrice: '2980.00',
      stockQuantity: 0,
    })
    expect(
      detail.payload.data.measureItems
        .find((item) => item.name === '胸围')
        .values.find((value) => value.sizeName === '48').value,
    ).toBe('104')
    expect((await request('/api/customer/catalog/products/999')).status).toBe(404)

    const byIds = await request('/api/customer/catalog/products/byIds?ids=3,1,999')
    expect(byIds.payload.data.map((item) => item.id)).toEqual(['3', '1'])
    const similar = await request('/api/customer/catalog/products/1/similar')
    expect(similar.payload.data.length).toBeGreaterThan(0)
    expect(similar.payload.data.every((item) => item.id !== '1')).toBe(true)

    const favoritesBefore = await request('/api/customer/account/outfitFavorites', {
      headers: FRONT_AUTH,
    })
    expect(favoritesBefore.payload.data[0]).toMatchObject({
      sourceContentId: '1',
      sourceVersion: 2,
      name: '会议提案 / 深海蓝一套到底',
    })
    expect(favoritesBefore.payload.data[0].items.map((item) => item.productId)).toEqual(['1', '5'])

    const content = runtime.getState().contents.find((item) => item.id === 1)
    content.title = '后台改版后的新搭配'
    content.publishVersion = 3
    const favoritesAfter = await request('/api/customer/account/outfitFavorites', {
      headers: FRONT_AUTH,
    })
    expect(favoritesAfter.payload.data[0].name).toBe('会议提案 / 深海蓝一套到底')
    expect(favoritesAfter.payload.data[0].sourceVersion).toBe(2)
    expect(favoritesAfter.payload.data[0].sourceAvailable).toBe(true)
  })

  it('persists cart, coupon checkout, idempotent order/payment, stock, cancellation, and receipt rules', async () => {
    const runtime = installFront()
    const cart = await request('/api/customer/cart', { headers: FRONT_AUTH })
    expect(cart.payload.data).toHaveLength(3)
    expect((await request('/api/customer/cart', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { skuId: 15, quantity: 1 },
    })).status).toBe(200)
    expect((await request('/api/customer/cart', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { skuId: 15, quantity: 1 },
    })).status).toBe(200)
    const cartAfterAdd = await request('/api/customer/cart', { headers: FRONT_AUTH })
    expect(cartAfterAdd.payload.data).toHaveLength(4)
    expect(cartAfterAdd.payload.data.find((item) => item.skuId === '15').quantity).toBe(2)
    const tooMany = await request('/api/customer/cart/quantity', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { cartItemId: cartAfterAdd.payload.data.find((item) => item.skuId === '15').id, quantity: 999 },
    })
    expect(tooMany.status).toBe(409)

    const preview = await request('/api/customer/checkout/preview', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { addressId: 1, userCouponId: 91038, giftEnabled: true, giftPackType: '深海蓝礼盒', giftMessage: '从容', hidePrice: true },
    })
    expect(preview.status).toBe(200)
    expect(preview.payload.data.items).toHaveLength(4)
    expect(preview.payload.data.selectedCouponId).toBe('91038')
    expect(preview.payload.data.discountAmount).toBe('80.00')
    expect(preview.payload.data.hidePrice).toBe(true)
    expect(Number(preview.payload.data.payableAmount)).toBe(
      Number(preview.payload.data.productAmount) - 80,
    )

    const couponRuntime = runtime.getState()
    const unpaidBody = {
      addressId: 1,
      userCouponId: 91038,
      giftEnabled: false,
      hidePrice: false,
      requestNo: 'mf-unpaid-order',
    }
    const unpaid = await request('/api/customer/orders', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: unpaidBody,
    })
    expect(unpaid.status).toBe(200)
    const unpaidId = unpaid.payload.data.id
    expect(
      couponRuntime.userCoupons.find((coupon) => coupon.id === 91038),
    ).toMatchObject({ status: 2, frozenOrderId: Number(unpaidId) })
    const repeatedUnpaid = await request('/api/customer/orders', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: unpaidBody,
    })
    expect(repeatedUnpaid.payload.data.id).toBe(unpaidId)
    expect(couponRuntime.orders.filter((order) => order.requestNo === 'mf-unpaid-order')).toHaveLength(1)

    const canceledOrder = await request('/api/customer/orders/cancel', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId: unpaidId, reason: '冒烟取消' },
    })
    expect(canceledOrder.status).toBe(200)
    expect(couponRuntime.orders.find((order) => String(order.id) === unpaidId).status).toBe(5)
    expect(couponRuntime.userCoupons.find((coupon) => coupon.id === 91038)).toMatchObject({
      status: 1,
      frozenOrderId: null,
    })

    expect((await request('/api/customer/cart', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { skuId: 12, quantity: 1 },
    })).status).toBe(200)
    expect((await request('/api/customer/cart', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { skuId: 15, quantity: 2 },
    })).status).toBe(200)

    const payableBody = {
      addressId: 1,
      userCouponId: 91038,
      giftEnabled: true,
      giftPackType: '经典礼盒',
      giftMessage: '愿每次出场都从容',
      hidePrice: false,
      requestNo: 'mf-paid-order',
    }
    const created = await request('/api/customer/orders', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: payableBody,
    })
    expect(created.status).toBe(200)
    const orderId = created.payload.data.id
    const sku15Before = couponRuntime.skus.find((sku) => sku.id === 15).stockQuantity
    const failedPay = await request('/api/customer/payments', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId, result: 'FAIL', requestNo: 'mf-pay-fail' },
    })
    expect(failedPay.payload.data).toMatchObject({ paymentResult: 3 })
    expect(couponRuntime.orders.find((order) => String(order.id) === orderId)).toMatchObject({
      status: 1,
      paymentStatus: 3,
    })
    const paid = await request('/api/customer/payments', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId, result: 'SUCCESS', requestNo: 'mf-pay-ok' },
    })
    const repeatedPay = await request('/api/customer/payments', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId, result: 'SUCCESS', requestNo: 'mf-pay-ok' },
    })
    expect(paid.payload.data).toMatchObject({ paymentResult: 2, amount: created.payload.data.payableAmount })
    expect(repeatedPay.payload.data.paymentNo).toBe(paid.payload.data.paymentNo)
    expect(couponRuntime.orders.filter((order) => order.requestNo === 'mf-paid-order')).toHaveLength(1)
    expect(couponRuntime.skus.find((sku) => sku.id === 15).stockQuantity).toBe(sku15Before - 2)
    expect(couponRuntime.userCoupons.find((coupon) => coupon.id === 91038)).toMatchObject({
      status: 3,
      usedOrderId: Number(orderId),
    })
    const paidDetail = await request(`/api/customer/orders/${orderId}`, { headers: FRONT_AUTH })
    expect(paidDetail.payload.data).toMatchObject({
      status: 2,
      paymentStatus: 2,
      giftEnabled: true,
      giftPackType: '经典礼盒',
    })
    expect(paidDetail.payload.data.payments).toHaveLength(2)
    expect((await request('/api/customer/orders/cancel', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId, reason: '已支付不可取消' },
    })).status).toBe(409)

    expect((await request('/api/customer/orders/confirmReceipt', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId: 92180 },
    })).status).toBe(409)
    const confirmed = await request('/api/customer/orders/confirmReceipt', {
      method: 'POST',
      headers: FRONT_SECONDARY_AUTH,
      body: { orderId: 92185 },
    })
    expect(confirmed.payload.data).toMatchObject({ status: 4 })
    expect((await request('/api/customer/orders/confirmReceipt', {
      method: 'POST',
      headers: FRONT_SECONDARY_AUTH,
      body: { orderId: 92185 },
    })).status).toBe(409)
  })

  it('enforces after-sales eligibility/quantity/transitions and review uniqueness', async () => {
    const runtime = installFront()
    const state = runtime.getState()
    const completedOrder = state.orders.find((order) => order.id === 92184)
    completedOrder.completedAt = nowText()

    expect((await request('/api/customer/afterSales', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderId: 92180,
        type: 1,
        reasonId: 25,
        description: '运输中不可申请',
        items: [{ orderItemId: 251, quantity: 1 }],
      },
    })).status).toBe(409)
    expect((await request('/api/customer/afterSales', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderId: 92183,
        type: 2,
        reasonId: 25,
        description: '待发货仅支持仅退款',
        items: [{ orderItemId: 243, quantity: 1 }],
      },
    })).status).toBe(409)
    expect((await request('/api/customer/afterSales', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderId: 92184,
        type: 2,
        reasonId: 25,
        description: '超数量',
        items: [{ orderItemId: 252, quantity: 2 }],
      },
    })).status).toBe(409)

    const applied = await request('/api/customer/afterSales', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderId: 92184,
        type: 2,
        reasonId: 25,
        description: '尺码偏小，申请退货退款。',
        items: [{ orderItemId: 252, quantity: 1, targetSkuId: null }],
        imageUrls: [],
      },
    })
    expect(applied.status).toBe(200)
    const detail = await request(`/api/customer/afterSales/${applied.payload.data}`, {
      headers: FRONT_AUTH,
    })
    expect(detail.payload.data).toMatchObject({
      status: 1,
      afterSaleType: 2,
      totalRefundAmount: '2280.00',
      reasonName: '尺码不合适',
    })
    expect(detail.payload.data.items).toHaveLength(1)
    expect(detail.payload.data.events).toHaveLength(1)
    const canceled = await request('/api/customer/afterSales/cancel', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { afterSaleId: applied.payload.data },
    })
    expect(canceled.payload.data.status).toBe(9)

    const readyToShipBack = state.afterSales.find((item) => item.id === 50)
    expect(readyToShipBack.status).toBe(3)
    const shipped = await request('/api/customer/afterSales/shipments', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { afterSaleId: 50, courierId: 22, trackingNo: 'SFTESTRETURN001' },
    })
    expect(shipped.payload.data.status).toBe(4)
    expect(shipped.payload.data.shipments.at(-1)).toMatchObject({
      direction: 1,
      trackingNo: 'SFTESTRETURN001',
      status: 1,
    })
    expect(
      (await request('/api/customer/afterSales/cancel', {
        method: 'POST',
        headers: FRONT_AUTH,
        body: { afterSaleId: 50 },
      })).status,
    ).toBe(409)

    const exchange = state.afterSales.find((item) => item.id === 52)
    exchange.status = 7
    const receipt = await request('/api/customer/afterSales/exchangeReceipt', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { afterSaleId: 52 },
    })
    expect(receipt.payload.data.status).toBe(8)
    expect(receipt.payload.data.events.at(-1).type).toBe('EXCHANGE_RECEIVED')

    const reviewBody = {
      orderId: 92184,
      orderItemId: 252,
      rating: 5,
      content: '面料和版型都很稳，通勤一整天也保持平整舒适。',
      heightCm: 178,
      weightKg: 72,
      fitFeedback: 2,
      sizeAdvice: 2,
      imageUrls: [],
    }
    expect((await request('/api/customer/reviews', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { ...reviewBody, content: '太短' },
    })).status).toBe(400)
    const review = await request('/api/customer/reviews', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: reviewBody,
    })
    expect(review.status).toBe(200)
    expect((await request('/api/customer/reviews', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: reviewBody,
    })).status).toBe(409)
    const mine = await request('/api/customer/reviews', { headers: FRONT_AUTH })
    expect(mine.payload.data).toHaveLength(4)
    const productReviews = await request('/api/customer/catalog/products/4/reviews')
    expect(productReviews.payload.data.some((item) => item.id === review.payload.data)).toBe(true)
  })

  it('returns local upload previews and rejects unsupported uploads honestly', async () => {
    const runtime = installFront()
    const handler = runtime.getState() && createFrontHandlers().find(
      (item) => item.path === '/api/customer/files',
    )
    const makeRequest = (file) => ({
      headers: new Headers({ authorization: FRONT_AUTH.authorization }),
      formData: async () =>
        new Map([
          ['scene', 'review'],
          ['files[0]', file],
        ]),
    })
    const tiny = {
      name: 'tiny.png',
      type: 'image/png',
      size: 4,
      arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
    }
    const uploaded = await handler.handle({
      request: makeRequest(tiny),
      state: runtime.getState(),
      url: new URL('http://mock-runtime.local/api/customer/files'),
      params: {},
    })
    expect(uploaded.status).toBe(200)
    expect(uploaded.body.data[0].url).toMatch(/^data:image\/png;base64,/)
    expect(uploaded.body.data[0].originalName).toBe('tiny.png')

    const tooLarge = {
      ...tiny,
      name: 'huge.png',
      size: 600 * 1024,
    }
    const rejected = await handler.handle({
      request: makeRequest(tooLarge),
      state: runtime.getState(),
      url: new URL('http://mock-runtime.local/api/customer/files'),
      params: {},
    })
    expect(rejected.status).toBe(400)
    expect(rejected.body.message).toContain('512 KB')
  })
})

describe('mens-formalwear-store admin mock', () => {
  it('logs in with role menus, enforces super-only pages, and computes workbench/dashboard metrics', async () => {
    const runtime = installAdmin()
    const badCaptcha = await request('/api/admin/auth/sessions', {
      method: 'POST',
      body: {
        account: 'admin',
        password: 'Admin12345',
        captchaId: 'demo-captcha',
        captchaCode: 'WRONG',
      },
    })
    expect(badCaptcha.status).toBe(400)
    const login = await loginAdmin()
    expect(login.payload.data).toMatchObject({
      token: 'mock-mf-admin-access-1',
      userId: '1',
      roles: ['超级管理员'],
    })
    expect(login.payload.data.pages).toHaveLength(16)
    expect(
      (await request('/api/admin/adminUsers', { headers: ADMIN_AUTH })).payload.data,
    ).toHaveLength(5)
    const productOps = await loginAdmin('product_ops', 'Product12345')
    expect(productOps.payload.data.roles).toEqual(['商品运营'])
    expect(productOps.payload.data.pages.map((page) => page.route)).not.toContain(
      '/admin-users',
    )
    expect((await request('/api/admin/adminUsers', { headers: PRODUCT_OPS_AUTH })).status).toBe(403)
    expect((await request('/api/admin/products', { headers: PRODUCT_OPS_AUTH })).status).toBe(200)

    const state = runtime.getState()
    const workbench = await request('/api/admin/workbench', { headers: ADMIN_AUTH })
    expect(workbench.payload.data).toMatchObject({
      pendingShipmentCount: 5,
      pendingAfterSaleCount: 5,
      activeAnnouncementCount: 2,
    })
    expect(workbench.payload.data.pendingOrders).toHaveLength(5)
    expect(workbench.payload.data.lowStockCount).toBe(
      state.skus.filter((sku) => Number(sku.stockQuantity) <= Number(sku.lowStockThreshold)).length,
    )
    expect(workbench.payload.data.trend).toHaveLength(7)

    const dashboard = await request(
      '/api/admin/dashboard?startTime=2026-12-01%2000:00:00&endTime=2026-12-31%2023:59:59',
      { headers: ADMIN_AUTH },
    )
    expect(dashboard.status).toBe(200)
    expect(Number(dashboard.payload.data.paymentOrderCount)).toBeGreaterThan(10)
    expect(Number(dashboard.payload.data.paymentAmount)).toBeGreaterThan(0)
    expect(Number(dashboard.payload.data.netReceiptAmount)).toBeCloseTo(
      Number(dashboard.payload.data.paymentAmount) - Number(dashboard.payload.data.refundAmount),
      2,
    )
    expect(dashboard.payload.data.orderStatuses.length).toBeGreaterThan(0)
    expect(dashboard.payload.data.afterSaleStatuses.length).toBeGreaterThan(0)
    expect(dashboard.payload.data.productRanking.length).toBeGreaterThan(0)
    expect(dashboard.payload.data.trend).toHaveLength(31)
    expect(
      (await request('/api/admin/dashboard?startTime=bad&endTime=bad', { headers: ADMIN_AUTH })).status,
    ).toBe(400)
  })

  it('saves full product structures and applies validated batch status/price/stock operations', async () => {
    const runtime = installAdmin()
    const payload = {
      id: null,
      name: '测试羊毛单西',
      subtitle: '仅用于契约验证',
      categoryId: 2,
      fitId: 11,
      fabricCategoryId: 13,
      fabricComposition: '100% 绵羊毛',
      careInstruction: '建议干洗',
      description: '契约测试商品',
      status: 2,
      sortNo: 9,
      sceneIds: [8],
      colors: [
        {
          id: null,
          name: '测试蓝',
          categoryId: 17,
          value: '#123456',
          sortNo: 1,
          status: 1,
          imageUrls: ['/demos/mens-formalwear-store/admin/media/product/home-hero-1600.webp'],
        },
      ],
      sizes: [
        {
          id: null,
          name: '50',
          heightMin: 176,
          heightMax: 182,
          weightMin: 70,
          weightMax: 80,
          suggestedFitId: 11,
          sortNo: 1,
          status: 1,
        },
      ],
      skus: [
        {
          id: null,
          colorName: '测试蓝',
          sizeName: '50',
          skuCode: 'TEST-BLAZER-50',
          salePrice: 1999,
          stockQuantity: 5,
          lowStockThreshold: 2,
          status: 1,
        },
      ],
      measureItems: [
        {
          name: '胸围',
          unit: 'cm',
          sortNo: 1,
          values: [{ sizeName: '50', value: '108' }],
        },
      ],
    }
    const saved = await request('/api/admin/products', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: payload,
    })
    expect(saved.status).toBe(200)
    expect(saved.payload.data).toMatchObject({
      name: '测试羊毛单西',
      status: 2,
      colors: [expect.objectContaining({ name: '测试蓝', images: [expect.any(String)] })],
      sizes: [expect.objectContaining({ name: '50' })],
      skus: [expect.objectContaining({ skuCode: 'TEST-BLAZER-50', salePrice: '1999.00' })],
      measureItems: [expect.objectContaining({ name: '胸围' })],
    })
    const newId = saved.payload.data.id
    const duplicateSku = await request('/api/admin/products', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { ...payload, skus: [{ ...payload.skus[0], id: null }] },
    })
    expect(duplicateSku.status).toBe(409)

    const priced = await request('/api/admin/products/prices/skus', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        skuIds: [saved.payload.data.skus[0].id],
        priceMode: 'fixed',
        priceValue: 100,
      },
    })
    expect(priced.payload.data[0]).toMatchObject({ success: true, reason: '调价完成' })
    const stocked = await request('/api/admin/products/stocks/skus', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        skuIds: [saved.payload.data.skus[0].id],
        stockMode: 'increase',
        stockValue: 3,
        reason: '契约补货',
      },
    })
    expect(stocked.payload.data[0].success).toBe(true)
    const detail = await request(`/api/admin/products/${newId}`, { headers: ADMIN_AUTH })
    expect(detail.payload.data.skus[0]).toMatchObject({
      salePrice: '2099.00',
      stockQuantity: 8,
    })
    const logs = await request(
      `/api/admin/inventory/logs?skuId=${saved.payload.data.skus[0].id}`,
      { headers: ADMIN_AUTH },
    )
    expect(logs.payload.data.some((log) => log.changeQuantity === 3 && log.changeReason === '契约补货')).toBe(true)
    const badPrice = await request('/api/admin/products/prices/skus', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        skuIds: [saved.payload.data.skus[0].id],
        priceMode: 'fixed',
        priceValue: -3000,
      },
    })
    expect(badPrice.payload.data[0].success).toBe(false)
    expect(runtime.getState().products.find((product) => String(product.id) === newId)).toBeTruthy()
  })

  it('adjusts stock with immutable ledger entries and protects referenced dictionaries', async () => {
    const runtime = installAdmin()
    const before = await request('/api/admin/inventory?keyword=SUIT-NAVY-48', { headers: ADMIN_AUTH })
    expect(before.payload.data[0]).toMatchObject({ stock: 6, threshold: 5, status: '正常' })
    const adjusted = await request('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { skuId: 1, mode: 'decrease', quantity: 10, reason: '不可减为负' },
    })
    expect(adjusted.status).toBe(409)
    const increased = await request('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { skuId: 1, mode: 'increase', quantity: 4, reason: '补货验收' },
    })
    expect(increased.payload.data).toMatchObject({ stock: 10, status: '正常' })
    const logs = await request('/api/admin/inventory/logs?skuId=1', { headers: ADMIN_AUTH })
    expect(logs.payload.data[0]).toMatchObject({
      changeQuantity: 4,
      beforeQuantity: 6,
      afterQuantity: 10,
      changeReason: '补货验收',
    })
    const referenced = await request('/api/admin/dictionaries/delete', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { id: 1 },
    })
    expect(referenced.status).toBe(409)
    const createdDict = await request('/api/admin/dictionaries', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        dictType: 'CATEGORY',
        itemCode: 'TEST_CATEGORY',
        itemName: '测试分类',
        sortNo: 99,
        status: 1,
      },
    })
    expect(createdDict.status).toBe(200)
    const removed = await request('/api/admin/dictionaries/delete', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { id: createdDict.payload.data.id },
    })
    expect(removed.status).toBe(200)
    expect(runtime.getState().skus.find((sku) => sku.id === 1).stockQuantity).toBe(10)
  })

  it('ships orders, advances logistics only to delivering, and corrects tracking before signing', async () => {
    installAdmin()
    const shipped = await request('/api/admin/orders/ship', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { orderId: 92182, courierId: 22, trackingNo: 'SFTESTADMIN001' },
    })
    expect(shipped.status).toBe(200)
    expect(shipped.payload.data).toMatchObject({
      status: 3,
      logistics: {
        courierName: '顺丰速运',
        trackingNo: 'SFTESTADMIN001',
        status: 1,
      },
    })
    expect(shipped.payload.data.logisticsEvents.at(-1).eventStatus).toBe(1)
    const advanceOne = await request('/api/admin/orders/logistics/advance', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { orderId: 92182, eventDesc: null },
    })
    expect(advanceOne.payload.data.logistics.status).toBe(2)
    const advanceTwo = await request('/api/admin/orders/logistics/advance', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { orderId: 92182, eventDesc: '已到配送网点' },
    })
    expect(advanceTwo.payload.data.logistics.status).toBe(3)
    expect(advanceTwo.payload.data.logisticsEvents.at(-1).description).toBe('已到配送网点')
    const advanceThree = await request('/api/admin/orders/logistics/advance', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { orderId: 92182, eventDesc: '不应成功' },
    })
    expect(advanceThree.status).toBe(409)
    const corrected = await request('/api/admin/orders/logistics/tracking', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        orderId: 92182,
        courierId: 23,
        trackingNo: 'JDTEST002',
        reason: '录错快递公司',
      },
    })
    expect(corrected.payload.data.logistics).toMatchObject({
      courierName: '京东物流',
      trackingNo: 'JDTEST002',
      status: 3,
    })
    expect(corrected.payload.data.logisticsEvents.at(-1).eventStatus).toBe(5)
    expect((await request('/api/admin/orders/ship', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { orderId: 92182, courierId: 22, trackingNo: 'DUP' },
    })).status).toBe(409)
  })

  it('processes after-sales audit, receive, refund fail/retry, exchange shipment and internal notes', async () => {
    const runtime = installAdmin()
    const state = runtime.getState()
    const audited = await request('/api/admin/afterSales/audit', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 49, approved: true, opinion: '符合退货条件' },
    })
    expect(audited.payload.data.status).toBe(3)
    expect((await request('/api/admin/afterSales/audit', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 49, approved: false, opinion: '重复审核' },
    })).status).toBe(409)

    const sku12Before = state.skus.find((sku) => sku.id === 12).stockQuantity
    const received = await request('/api/admin/afterSales/receive', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        afterSaleId: 51,
        items: [{ afterSaleItemId: 52, sellableQuantity: 1, unsellableQuantity: 0 }],
      },
    })
    expect(received.payload.data.status).toBe(5)
    expect(state.skus.find((sku) => sku.id === 12).stockQuantity).toBe(sku12Before + 1)
    expect(state.stockLogs.some((log) => log.bizNo === 'DEMO20261220ASN07')).toBe(true)

    const failRefund = await request('/api/admin/afterSales/refunds', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 36, result: 'FAIL', requestNo: 'mf-refund-fail' },
    })
    expect(failRefund.payload.data.status).toBe(5)
    const successRefund = await request('/api/admin/afterSales/refunds', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 36, result: 'SUCCESS', requestNo: 'mf-refund-ok' },
    })
    expect(successRefund.payload.data.status).toBe(8)
    expect(successRefund.payload.data.refunds.at(-1)).toMatchObject({
      amount: '2820.00',
      refundResult: 2,
    })
    const duplicateRefund = await request('/api/admin/afterSales/refunds', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 36, result: 'SUCCESS', requestNo: 'mf-refund-ok' },
    })
    expect(duplicateRefund.status).toBe(200)
    expect(state.refunds.filter((refund) => refund.requestNo === 'mf-refund-ok')).toHaveLength(1)

    const sku16Before = state.skus.find((sku) => sku.id === 16).stockQuantity
    const exchange = await request('/api/admin/afterSales/exchangeShipments', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 52, courierId: 22, trackingNo: 'EXCHANGETEST001' },
    })
    expect(exchange.payload.data.status).toBe(7)
    expect(state.skus.find((sku) => sku.id === 16).stockQuantity).toBe(sku16Before - 1)
    const note = await request('/api/admin/afterSales/notes', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 52, content: '仓库复核包装完好' },
    })
    expect(note.payload.data.events.at(-1)).toMatchObject({
      type: 'INTERNAL_NOTE',
      visibility: 2,
      description: '仓库复核包装完好',
    })
    const list = await request('/api/admin/afterSales?status=8&pageNum=1&pageSize=20', {
      headers: ADMIN_AUTH,
    })
    expect(list.payload.data.content.every((item) => item.status === 8)).toBe(true)
  })

  it('manages coupons, content versions, reviews, customers, admins, roles and local uploads', async () => {
    const runtime = installAdmin()
    const state = runtime.getState()
    const newTemplate = await request('/api/admin/coupons', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        id: null,
        templateName: '契约定向礼券',
        issueType: 3,
        scopeType: 1,
        thresholdAmount: '500.00',
        discountAmount: '50.00',
        validStart: '2026-12-01 00:00:00',
        validEnd: '2027-12-31 23:59:59',
        totalQuantity: 10,
        perUserLimit: 2,
        status: 2,
      },
    })
    expect(newTemplate.status).toBe(200)
    const issued = await request('/api/admin/coupons/issue', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { templateId: newTemplate.payload.data.id, customerIds: [10] },
    })
    expect(issued.payload.data).toHaveLength(1)
    expect(state.userCoupons.some((coupon) => coupon.templateId === Number(newTemplate.payload.data.id))).toBe(true)
    const locked = await request('/api/admin/coupons', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        ...newTemplate.payload.data,
        thresholdAmount: '999.00',
      },
    })
    expect(locked.status).toBe(409)
    const rename = await request('/api/admin/coupons', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        ...newTemplate.payload.data,
        templateName: '契约定向礼券（新版）',
      },
    })
    expect(rename.status).toBe(200)
    expect(rename.payload.data.templateName).toBe('契约定向礼券（新版）')
    expect((await request('/api/admin/coupons', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        ...newTemplate.payload.data,
        id: null,
        templateName: '第二个新人券',
        issueType: 2,
        status: 2,
      },
    })).status).toBe(409)

    const outfit = state.contents.find((content) => content.id === 1)
    const oldVersion = outfit.publishVersion
    const savedContent = await request('/api/admin/content', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        id: 1,
        contentType: 3,
        title: '会议提案 / 深海蓝新版',
        subtitle: outfit.subtitle,
        summary: outfit.summary,
        bodyText: outfit.bodyText,
        coverUrl: outfit.coverUrl,
        sceneId: outfit.sceneId,
        sortNo: outfit.sortNo,
        startAt: outfit.startAt,
        endAt: outfit.endAt,
        status: 2,
        productIds: [1, 5],
      },
    })
    expect(savedContent.payload.data).toMatchObject({
      title: '会议提案 / 深海蓝新版',
      publishVersion: oldVersion + 1,
      productIds: ['1', '5'],
    })
    expect((await request('/api/admin/content', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        id: 18,
        contentType: 1,
        title: '非法首页位置',
        positionCode: 'FREE_DRAG',
        status: 1,
      },
    })).status).toBe(400)
    const offline = await request('/api/admin/content/status', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { id: 1, status: 3 },
    })
    expect(offline.payload.data.status).toBe(3)

    const reply = await request('/api/admin/reviews/reply', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { reviewId: 14, content: '感谢反馈，我们会持续优化。' },
    })
    expect(reply.payload.data.adminReply).toBe('感谢反馈，我们会持续优化。')
    expect((await request('/api/admin/reviews/reply', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { reviewId: 14, content: '重复回复' },
    })).status).toBe(409)

    const customerUpdated = await request('/api/admin/customers', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { id: 10, nickname: '正装会员（已维护）', gender: 1, birthday: '1992-06-01' },
    })
    expect(customerUpdated.payload.data).toMatchObject({
      nickname: '正装会员（已维护）',
      birthday: '1992-06-01',
    })
    const customerDetail = await request('/api/admin/customers/10', { headers: ADMIN_AUTH })
    expect(customerDetail.payload.data).toMatchObject({
      customer: expect.objectContaining({ id: '10', nickname: '正装会员（已维护）' }),
    })
    expect(Array.isArray(customerDetail.payload.data.coupons)).toBe(true)

    const role = await request('/api/admin/roles', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { roleName: '契约测试角色', roleDesc: '仅用于验证页面授权', status: 1 },
    })
    expect(role.status).toBe(200)
    const permissions = await request('/api/admin/roles/pagePermissions', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { roleId: role.payload.data.id, pageIds: [1, 5] },
    })
    expect(permissions.status).toBe(200)
    const savedPermissions = await request(
      `/api/admin/roles/pagePermissions?roleId=${role.payload.data.id}`,
      { headers: ADMIN_AUTH },
    )
    expect(savedPermissions.payload.data).toEqual(['1', '5'])

    const adminCreated = await request('/api/admin/adminUsers', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        username: 'contract_ops',
        displayName: '契约运营',
        password: 'Contract12345',
        roleIds: [role.payload.data.id],
        status: 1,
      },
    })
    expect(adminCreated.status).toBe(200)
    const newAdminLogin = await loginAdmin('contract_ops', 'Contract12345')
    expect(newAdminLogin.status).toBe(200)
    expect(newAdminLogin.payload.data.roles).toEqual(['契约测试角色'])
    expect(
      (
        await request('/api/admin/roles/pages', {
          headers: { authorization: `Bearer ${newAdminLogin.payload.data.token}` },
        })
      ).status,
    ).toBe(403)

    const fileHandler = createAdminHandlers().find((item) => item.path === '/api/admin/files')
    const tiny = {
      name: 'tiny.png',
      type: 'image/png',
      size: 4,
      arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
    }
    const uploadRequest = {
      headers: new Headers({ authorization: ADMIN_AUTH.authorization }),
      formData: async () =>
        new Map([
          ['scene', 'product'],
          ['pageCode', 'B-P7'],
          ['files[0]', tiny],
        ]),
    }
    const uploaded = await fileHandler.handle({
      request: uploadRequest,
      state,
      url: new URL('http://mock-runtime.local/api/admin/files'),
      params: {},
    })
    expect(uploaded.status).toBe(200)
    expect(uploaded.body.data[0].url).toMatch(/^data:image\/png;base64,/)
    const badUpload = await fileHandler.handle({
      request: {
        ...uploadRequest,
        formData: async () =>
          new Map([
            ['scene', 'product'],
            ['pageCode', 'B-P15'],
            ['files[0]', tiny],
          ]),
      },
      state,
      url: new URL('http://mock-runtime.local/api/admin/files'),
      params: {},
    })
    expect(badUpload.status).toBe(400)
  })
})
