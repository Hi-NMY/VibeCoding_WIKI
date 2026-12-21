import { afterEach, describe, expect, it } from 'vitest'

import { installMockRuntime } from '@vibe-coding-wiki/mock-runtime'
import { createDemoSeed as createAdminSeed } from '../demos/furniture-home-store/admin/src/mock/data.js'
import { createAdminHandlers } from '../demos/furniture-home-store/admin/src/mock/handlers.js'
import { createDemoSeed as createFrontSeed } from '../demos/furniture-home-store/front/src/mock/data.js'
import { createFrontHandlers } from '../demos/furniture-home-store/front/src/mock/handlers.js'

const runtimes = []
const FRONT_AUTH = { authorization: 'Bearer mock-fur-front-access-1001' }
const ADMIN_AUTH = { authorization: 'Bearer mock-fur-admin-access-9001' }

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

afterEach(() => {
  while (runtimes.length) runtimes.pop().uninstall()
})

describe('furniture-home-store mock handlers', () => {
  it('maps every audited front and admin API path to project-owned handlers', () => {
    const front = createFrontHandlers()
    const admin = createAdminHandlers()

    expect(front).toHaveLength(60)
    expect(admin).toHaveLength(74)
    expect(new Set(front.map((item) => `${item.method} ${item.path}`)).size).toBe(60)
    expect(new Set(admin.map((item) => `${item.method} ${item.path}`)).size).toBe(74)
    expect(front.every((item) => item.path.startsWith('/api/user/'))).toBe(true)
    expect(admin.every((item) => item.path.startsWith('/api/admin/'))).toBe(true)
    expect(
      admin.find((item) => item.path === '/api/admin/consumers/:userId')?.method,
    ).toBe('GET')
  })

  it('keeps front and admin runtimes independent in installation order', async () => {
    const front = installFront()
    const admin = installAdmin()

    expect((await request('/api/admin/dashboard', { headers: ADMIN_AUTH })).status).toBe(200)
    expect((await request('/api/user/catalog/products')).payload.data.totalSize).toBe(3)

    admin.uninstall()
    runtimes.splice(runtimes.indexOf(admin), 1)
    expect((await request('/api/user/catalog/products')).status).toBe(200)
    expect((await request('/api/admin/dashboard', { headers: ADMIN_AUTH })).status).toBe(404)

    front.uninstall()
    runtimes.splice(runtimes.indexOf(front), 1)
  })

  it('authenticates the documented consumer, rejects a wrong captcha, and refreshes a session', async () => {
    installFront()
    const wrong = await request('/api/user/auth/login', {
      method: 'POST',
      body: {
        account: 'linzhixia',
        password: 'Test123456',
        captchaId: 'demo-captcha',
        captchaCode: 'NOPE',
      },
    })
    expect(wrong.status).toBe(400)
    expect(wrong.payload).toMatchObject({ success: false, message: '图形验证码错误' })

    const login = await request('/api/user/auth/login', {
      method: 'POST',
      body: {
        account: 'linzhixia',
        password: 'Test123456',
        captchaId: 'demo-captcha',
        captchaCode: 'DEMO',
      },
    })
    expect(login.payload.data).toMatchObject({
      user: { username: 'linzhixia', nickname: '林知夏' },
      tokens: { accessToken: 'mock-fur-front-access-1001' },
    })
    const refreshed = await request('/api/user/auth/refresh', {
      method: 'POST',
      body: { refreshToken: login.payload.data.tokens.refreshToken },
    })
    expect(refreshed.payload.data.tokens.accessToken).toBe('mock-fur-front-access-1001')
    expect((await request('/api/user/account/profile')).status).toBe(401)
    expect(
      (await request('/api/user/account/profile', { headers: FRONT_AUTH })).payload.data,
    ).toMatchObject({ userId: 1001, mobile: '13918130823' })
  })

  it('filters sellable furniture content and returns SKU-aware detail', async () => {
    const runtime = installFront()
    const search = await request(
      '/api/user/catalog/products?keyword=%E5%8E%9F%E6%9C%A8&sceneIds[]=4&sortBy=priceAsc',
    )
    expect(search.payload.data.totalSize).toBe(1)
    expect(search.payload.data.content[0]).toMatchObject({
      productName: '原木休闲椅',
      minPrice: '1299.00',
      skuCount: 4,
    })

    const detail = await request('/api/user/catalog/products/detail?productId=1001')
    expect(detail.payload.data.skus).toHaveLength(4)
    expect(detail.payload.data.specs[0].values[0]).toMatchObject({ specValue: '轻享版' })

    runtime.getState().products[0].status = 3
    const hidden = await request('/api/user/catalog/products/detail?productId=1001')
    expect(hidden.status).toBe(404)
    expect(
      (await request('/api/user/catalog/products')).payload.data.content.map(
        (item) => item.productId,
      ),
    ).not.toContain(1001)
  })

  it('persists cart, checkout, idempotent submit, payment, orders, notifications, and reviews', async () => {
    const runtime = installFront()
    const added = await request('/api/user/cart/add', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { skuId: 10011, quantity: 1 },
    })
    expect(added.payload.data).toMatchObject({
      productId: 1001,
      skuCode: 'YM-CHAIR-LITE-01',
      salePrice: '1299.00',
    })

    const preview = await request('/api/user/orders/preview', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        cartItemIds: [added.payload.data.cartItemId],
        addressId: 4001,
        deliveryMode: 2,
      },
    })
    expect(preview.payload.data).toMatchObject({
      productAmount: 1299,
      serviceFee: 399,
      payableAmount: 1698,
    })

    const submitBody = {
      cartItemIds: [added.payload.data.cartItemId],
      addressId: 4001,
      deliveryMode: 2,
      idempotencyKey: 'furniture-order-key',
    }
    const submitted = await request('/api/user/orders/submit', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: submitBody,
    })
    const repeated = await request('/api/user/orders/submit', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: submitBody,
    })
    expect(repeated.payload.data).toEqual(submitted.payload.data)
    expect(runtime.getState().orders.filter((item) => item.orderId === submitted.payload.data.orderId)).toHaveLength(1)

    const sku = runtime.getState().products[0].skus[0]
    expect(sku).toMatchObject({ availableStock: 9, lockedQuantity: 1, onHandQuantity: 10 })
    const paid = await request('/api/user/orders/pay', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId: submitted.payload.data.orderId, idempotencyKey: 'furniture-pay-key' },
    })
    expect(paid.payload.data).toMatchObject({ status: 2, paidAt: '2026-12-20 10:02:00' })
    expect(sku).toMatchObject({ availableStock: 9, lockedQuantity: 0, onHandQuantity: 9 })

    const orders = await request('/api/user/orders?pageNum=1&pageSize=20', { headers: FRONT_AUTH })
    expect(orders.payload.data.totalSize).toBeGreaterThanOrEqual(6)
    const notifications = await request('/api/user/notifications/unread-count', {
      headers: FRONT_AUTH,
    })
    expect(notifications.payload.data).toBeGreaterThan(1)

    const review = await request('/api/user/reviews/create', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderItemId: 70041,
        rating: 5,
        content: '木色自然，坐感舒适。',
        imageUrls: [],
      },
    })
    expect(review.payload.data).toMatchObject({ orderItemId: 70041, rating: 5 })
    const summary = await request('/api/user/catalog/reviews/summary?productId=1001')
    expect(summary.payload.data.reviewCount).toBe(1)
  })

  it('validates fulfillment actions, after-sales quantity, and local upload fallback', async () => {
    const runtime = installFront()
    const receipt = await request('/api/user/fulfillments/confirm', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: { orderId: 5002 },
    })
    expect(receipt.status).toBe(409)

    const created = await request('/api/user/aftersales/create', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderItemId: 70041,
        afterSaleType: 2,
        quantity: 1,
        reasonCode: 'FUNCTION',
        issueDesc: '椅架在移动时有轻微异响',
        imageUrls: [],
      },
    })
    expect(created.payload.data).toMatchObject({
      afterSaleType: 2,
      quantity: 1,
      refundAmount: '0.00',
      status: 1,
    })
    const tooMany = await request('/api/user/aftersales/create', {
      method: 'POST',
      headers: FRONT_AUTH,
      body: {
        orderItemId: 70041,
        afterSaleType: 2,
        quantity: 3,
        reasonCode: 'FUNCTION',
        issueDesc: '重复申请超出数量',
        imageUrls: [],
      },
    })
    expect(tooMany.status).toBe(409)

    const uploadHandler = createFrontHandlers().find(
      (item) => item.path === '/api/user/files/review-image',
    )
    const upload = await uploadHandler.handle({
      request: {
        formData: async () =>
          new Map([
            [
              'file',
              {
                name: 'drawing.txt',
                type: 'text/plain',
                size: 4,
                arrayBuffer: async () => new TextEncoder().encode('demo').buffer,
              },
            ],
          ]),
      },
      state: runtime.getState(),
      url: new URL('http://mock-runtime.local/api/user/files/review-image'),
      params: {},
    })
    const payload = upload.body
    expect(payload.data).toMatchObject({ fallback: true })
    expect(payload.data.url).toMatch(/^data:image\/svg\+xml/)
    expect(runtime.getState().products[0].mainImageUrl).not.toContain('/profile')
  })
})

describe('furniture-home-store admin mock', () => {
  it('logs in, exposes all admin menu groups, and serves dashboard and analytics', async () => {
    installAdmin()
    const login = await request('/api/admin/auth/login', {
      method: 'POST',
      body: {
        username: 'admin',
        password: 'Admin123456',
        captchaId: 'demo-captcha',
        captchaCode: 'DEMO',
      },
    })
    expect(login.payload.data.admin).toMatchObject({ username: 'admin' })
    expect(login.payload.data.menus.map((group) => group.menuName)).toEqual([
      '总览',
      '商品与内容',
      '交易与售后',
      '账号与系统',
    ])
    const dashboard = await request('/api/admin/dashboard', { headers: ADMIN_AUTH })
    expect(dashboard.payload.data).toMatchObject({
      pendingFulfillmentCount: 1,
      afterSaleReviewCount: 1,
      pendingRefundCount: 1,
    })
    const analytics = await request('/api/admin/analytics?days=30', { headers: ADMIN_AUTH })
    expect(analytics.payload.data).toMatchObject({
      rangeDays: 30,
      paidOrderCount: 4,
    })
    expect(analytics.payload.data.productSalesRanking).toHaveLength(3)
  })

  it('adjusts inventory with a locked-stock floor and immutable before/after ledger', async () => {
    const runtime = installAdmin()
    const before = await request('/api/admin/inventory?keyword=YM-CHAIR-LITE-01', {
      headers: ADMIN_AUTH,
    })
    expect(before.payload.data.content[0]).toMatchObject({
      onHandQuantity: 10,
      availableQuantity: 10,
    })
    const adjusted = await request('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { skuId: 10011, targetOnHandQuantity: 13, reason: '演示补货' },
    })
    expect(adjusted.payload.data).toMatchObject({
      beforeOnHand: 10,
      afterOnHand: 13,
      changeQuantity: 3,
      remark: '演示补货',
    })

    const role = runtime.getState().products[0].skus[0]
    role.lockedQuantity = 5
    role.availableStock = 8
    const rejected = await request('/api/admin/inventory/adjust', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { skuId: 10011, targetOnHandQuantity: 4, reason: '不应成功' },
    })
    expect(rejected.status).toBe(409)
    expect(role.onHandQuantity).toBe(13)

    runtime.reset()
    const reset = await request('/api/admin/inventory?keyword=YM-CHAIR-LITE-01', {
      headers: ADMIN_AUTH,
    })
    expect(reset.payload.data.content[0].onHandQuantity).toBe(10)
  })

  it('validates fulfillment appointments and legal delivery/install transitions', async () => {
    installAdmin()
    const appointment = await request('/api/admin/fulfillments/appointment', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        fulfillmentId: 6002,
        appointmentDate: '2026-12-22',
        startTime: '09:00',
        endTime: '11:00',
        deliveryName: '验证配送员',
        deliveryMobile: '13600001234',
        installName: '验证安装师',
        installMobile: '13700005678',
        adminRemark: '演示预约',
      },
    })
    expect(appointment.payload.data).toMatchObject({
      status: 2,
      deliveryName: '验证配送员',
      installName: '验证安装师',
    })
    const delivery = await request('/api/admin/fulfillments/status', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { fulfillmentId: 6002, targetStatus: 3 },
    })
    expect(delivery.payload.data.status).toBe(3)
    const install = await request('/api/admin/fulfillments/status', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { fulfillmentId: 6002, targetStatus: 4 },
    })
    expect(install.payload.data.status).toBe(4)
    const completed = await request('/api/admin/fulfillments/status', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: {
        fulfillmentId: 6002,
        targetStatus: 5,
        completedAt: '2026-12-22 11:00:00',
        completedResult: '安装完成并完成现场清理',
      },
    })
    expect(completed.payload.data.status).toBe(5)
    const illegal = await request('/api/admin/fulfillments/status', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { fulfillmentId: 6002, targetStatus: 3 },
    })
    expect(illegal.status).toBe(409)
  })

  it('reviews and completes refunds and free repair without charging a fee', async () => {
    const runtime = installAdmin()
    const reviewed = await request('/api/admin/aftersales/review', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 6001, approved: true, reviewReason: '符合退货条件' },
    })
    expect(reviewed.payload.data.status).toBe(2)
    const rejected = await request('/api/admin/aftersales/review', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 6001, approved: false, reviewReason: '' },
    })
    expect(rejected.status).toBe(409)

    const refunded = await request('/api/admin/aftersales/refund/complete', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 6003, idempotencyKey: 'admin-refund-1' },
    })
    expect(refunded.payload.data).toMatchObject({ status: 5, refundAmount: '1999.00' })
    expect(
      runtime
        .getState()
        .orders.find((order) => order.orderId === 5003)
        .refunds.at(-1),
    ).toMatchObject({ refundAmount: '1999.00', status: 2 })

    const started = await request('/api/admin/aftersales/repair/start?afterSaleId=6002', {
      method: 'POST',
      headers: ADMIN_AUTH,
    })
    expect(started.payload.data.status).toBe(8)
    const finished = await request('/api/admin/aftersales/repair/finish', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { afterSaleId: 6002, success: true, repairResult: '更换连接件并复测正常' },
    })
    expect(finished.payload.data).toMatchObject({ status: 5, refundAmount: '0.00' })
  })

  it('supports review moderation and relation-safe catalog deletion', async () => {
    installAdmin()
    const hidden = await request('/api/admin/reviews/hide', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { reviewId: 7001, hiddenReason: '演示隐藏原因' },
    })
    expect(hidden.payload.data).toMatchObject({ visible: false, status: 2 })
    const restored = await request('/api/admin/reviews/restore', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { reviewId: 7001, restoreReason: '复核后恢复' },
    })
    expect(restored.payload.data).toMatchObject({ visible: true, status: 1 })

    const blocked = await request('/api/admin/styles/delete', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { id: 1 },
    })
    expect(blocked.status).toBe(409)
    const saved = await request('/api/admin/styles/save', {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: { name: '自然中古', sortNo: 3, status: 1 },
    })
    expect(saved.payload.data).toMatchObject({ name: '自然中古', productCount: 0 })
  })
})
