import axios from 'axios'
import { afterEach, describe, expect, it } from 'vitest'

import { installMockRuntime } from '@vibe-coding-wiki/mock-runtime'
import { createAdminHandlers } from '../demos/pet-toy-store/admin/src/mock/handlers.js'
import { createDemoSeed as createAdminSeed } from '../demos/pet-toy-store/admin/src/mock/data.js'
import { createFrontHandlers } from '../demos/pet-toy-store/front/src/mock/handlers.js'
import { createDemoSeed as createFrontSeed } from '../demos/pet-toy-store/front/src/mock/data.js'

const runtimes = []

function installFront() {
  const runtime = installMockRuntime({
    seed: createFrontSeed(),
    handlers: createFrontHandlers(),
  })
  runtimes.push(runtime)
  return runtime
}

function installAdmin() {
  const runtime = installMockRuntime({
    seed: createAdminSeed(),
    handlers: createAdminHandlers(),
  })
  runtimes.push(runtime)
  return runtime
}

async function jsonFetch(path, init) {
  const response = await fetch(path, init)
  return { status: response.status, payload: await response.json() }
}

async function post(path, body) {
  return jsonFetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
}

afterEach(() => {
  while (runtimes.length) runtimes.pop().uninstall()
})

describe('pet toy store front mock', () => {
  it('returns the exact response envelope for public catalog queries', async () => {
    installFront()
    const { status, payload } = await jsonFetch(
      '/api/catalog/products?petTypes[]=1&sort=sales&page=1&pageSize=6',
    )

    expect(status).toBe(200)
    expect(payload).toMatchObject({
      code: 0,
      message: 'success',
      traceID: 'mock-pet-toy-store',
    })
    expect(payload.data.records.length).toBeGreaterThan(0)
    expect(payload.data.records.every((item) => item.petTypes.includes(1))).toBe(true)
    expect(payload.data).toMatchObject({ page: 1, pageSize: 6 })
  })

  it('persists pet adaptation, cart, checkout, payment and fulfillment transitions', async () => {
    const runtime = installFront()

    const pet = await post('/api/account/pets', {
      petName: '测试兔',
      petType: 4,
      sizeLevel: 1,
      chewLevel: 1,
    })
    expect(pet.payload.data).toMatchObject({ id: 4003, isCurrent: false })
    await post('/api/account/pets/4003/current')
    expect(runtime.getState().pets.find((item) => item.id === 4003).isCurrent).toBe(true)

    await post('/api/cart/add', { skuId: 3001, quantity: 1 })
    const preview = await post('/api/cart/checkout/preview', {
      fulfillmentType: 1,
      addressId: 1,
      pointsToUse: 100,
    })
    expect(preview.payload.data).toMatchObject({
      itemAmount: 42,
      cashPayableAmount: 41,
      ready: true,
    })

    const created = await post('/api/orders', {
      fulfillmentType: 1,
      addressId: 1,
      pointsToUse: 100,
    })
    expect(created.payload.data).toMatchObject({
      status: 1,
      paymentStatus: 1,
      cashPayableAmount: 41,
    })
    const orderId = created.payload.data.id
    const paid = await post(`/api/orders/${orderId}/pay`)
    expect(paid.payload.data).toMatchObject({
      orderId,
      orderStatus: 2,
      paymentStatus: 2,
    })
    expect(runtime.getState().cart).toHaveLength(0)
    expect(runtime.getState().member.pointsBalance).toBe(580)

    const fulfillment = await jsonFetch(`/api/orders/${orderId}/fulfillment`)
    expect(fulfillment.payload.data.order).toMatchObject({ id: orderId, status: 2 })
  })

  it('supports after-sale application, withdrawal and account state changes', async () => {
    const runtime = installFront()
    const applied = await post('/api/aftersales', {
      orderId: 5001,
      orderItemId: 50011,
      reasonCode: 'DAMAGED',
      reasonText: '收到时外包装破损',
    })
    expect(applied.payload.data).toMatchObject({
      orderId: 5001,
      status: 1,
      afterSaleType: 2,
    })
    expect(runtime.getState().orders.find((item) => item.id === 5001).status).toBe(8)

    const withdrawn = await post(`/api/aftersales/${applied.payload.data.id}/withdraw`)
    expect(withdrawn.payload.data.status).toBe(5)
    expect(runtime.getState().orders.find((item) => item.id === 5001).status).toBe(3)
  })

  it('intercepts Axios when its fetch adapter is enabled', async () => {
    installFront()
    const client = axios.create({
      baseURL: 'http://static.invalid/api',
      adapter: 'fetch',
    })
    const response = await client.get('/catalog/filters')

    expect(response.data.code).toBe(0)
    expect(response.data.data.categories.length).toBeGreaterThan(0)
    expect(response.data.data.tags.length).toBeGreaterThan(0)
  })
})

describe('pet toy store admin mock', () => {
  it('logs in, mutates inventory and restores seed data on reset', async () => {
    const runtime = installAdmin()
    const login = await post('/api/admin/auth/login', {
      username: 'admin',
      password: 'Admin123456',
      captchaId: 'demo',
      captchaCode: 'DEMO',
    })
    expect(login.payload.data).toMatchObject({
      identityType: 'ADMIN',
      profile: { username: 'admin' },
    })

    const before = await jsonFetch('/api/admin/inventory/skus?keyword=SKU3001')
    expect(before.payload.data[0].stock).toBe(7)
    const adjusted = await post('/api/admin/skus/3001/stock', {
      targetStock: 12,
      reason: '浏览器验收补货',
    })
    expect(adjusted.payload.data).toMatchObject({
      beforeStock: 7,
      changeStock: 5,
      afterStock: 12,
    })
    expect(runtime.getState().products[0].skus[0].stock).toBe(12)

    runtime.reset()
    const after = await jsonFetch('/api/admin/inventory/skus?keyword=SKU3001')
    expect(after.payload.data[0].stock).toBe(7)
  })

  it('handles shipment, pickup verification and after-sale refund state transitions', async () => {
    const runtime = installAdmin()
    const shipped = await post('/api/admin/orders/5005/ship', {
      logisticsCompany: '验收快递',
      trackingNo: 'QA20261215',
      logisticsStatus: 2,
      description: '演示发货',
    })
    expect(shipped.payload.data.order.status).toBe(3)
    expect(shipped.payload.data.delivery.trackingNo).toBe('QA20261215')

    const pickup = await post('/api/admin/pickups/verify', { pickupCode: '482615' })
    expect(pickup.payload.data.order).toMatchObject({ id: 5002, status: 6 })
    expect(pickup.payload.data.pickup.codeStatus).toBe(2)

    const approved = await post('/api/admin/aftersales/6002/approve')
    expect(approved.payload.data.status).toBe(2)
    const refunded = await post('/api/admin/aftersales/6002/refund')
    expect(refunded.payload.data).toMatchObject({ status: 3 })
    expect(runtime.getState().orders.find((item) => item.id === 5006).paymentStatus).toBe(3)
  })
})
