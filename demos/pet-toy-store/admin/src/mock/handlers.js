import { createDemoSeed } from './data'

const NOW = '2026-12-15T10:00:00'
const CAPTCHA =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="44"><rect width="108" height="44" rx="6" fill="#4ECDC4"/><text x="54" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#263238">DEMO</text></svg>',
  )

function ok(data, message = 'success') {
  return {
    body: {
      code: 0,
      message,
      data,
      traceID: 'mock-pet-toy-store-admin',
    },
  }
}

function fail(status, message) {
  return {
    status,
    body: {
      code: status,
      message,
      data: null,
      traceID: 'mock-pet-toy-store-admin',
    },
  }
}

function nextId(rows) {
  return Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
}

function asNumber(value, fallback = null) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

async function uploadedFileUrl(request, fallback) {
  try {
    const form = await request.formData()
    const file = [...form.values()].find(
      (value) => typeof value !== 'string' && typeof value?.arrayBuffer === 'function',
    )
    if (!file || file.size > 512 * 1024) return fallback
    const bytes = new Uint8Array(await file.arrayBuffer())
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return `data:${file.type || 'image/png'};base64,${btoa(binary)}`
  } catch {
    return fallback
  }
}

function tokenSession(profile) {
  return {
    accessToken: `mock-access-admin-${profile.id}`,
    refreshToken: `mock-refresh-admin-${profile.id}`,
    accessExpiresIn: 7200,
    identityType: 'ADMIN',
    profile,
  }
}

function findSku(state, skuId) {
  for (const product of state.products) {
    const sku = product.skus.find((candidate) => candidate.id === Number(skuId))
    if (sku) return { product, sku }
  }
  return null
}

function skuLabel(sku) {
  return (sku.specValues || []).map((item) => item.valueName).join(' / ')
}

function productView(state, product) {
  return {
    ...product,
    categoryName:
      state.categories.find((category) => category.id === product.categoryId)
        ?.categoryName || '未分类',
  }
}

function categoryView(state, category) {
  return {
    ...category,
    productCount: state.products.filter((item) => item.categoryId === category.id).length,
  }
}

function tagView(state, tag) {
  return {
    ...tag,
    productCount: state.products.filter((item) => item.tagIds.includes(tag.id)).length,
  }
}

function inventoryRecordView(state, record) {
  const found = findSku(state, record.skuId)
  return {
    ...record,
    skuNo: found?.sku.skuNo || '-',
    productName: found?.product.productName || '已失效商品',
    specText: found ? skuLabel(found.sku) : '默认规格',
  }
}

function orderView(order) {
  return {
    ...order,
    delivery: order.delivery || null,
    logistics: order.logistics || [],
    pickup: order.pickup || null,
    statusRecords: order.statusRecords || [],
  }
}

function adminOrderDetail(order) {
  return {
    order: orderView(order),
    delivery: order.delivery || null,
    logistics: order.logistics || [],
    pickup: order.pickup || null,
    statusRecords: order.statusRecords || [],
  }
}

function afterSaleView(record) {
  return {
    ...record,
    refund: record.refund || null,
  }
}

function adminSummary(state) {
  const paidOrders = state.orders.filter((order) => order.paymentStatus === 2)
  const refunds = state.aftersales.filter((item) => item.status === 3)
  const paidAmount = paidOrders.reduce(
    (sum, order) => sum + Number(order.cashPayableAmount || 0),
    0,
  )
  const refundAmount = refunds.reduce(
    (sum, record) => sum + Number(record.refundAmount || 0),
    0,
  )
  return {
    paidAmount,
    refundAmount,
    netAmount: Math.max(0, paidAmount - refundAmount),
    paidOrders: paidOrders.length,
  }
}

function updateProductReferences(state, product) {
  product.updatedAt = NOW
  product.netSalesCount = product.skus.reduce(
    (sum, sku) => sum + Number(sku.netSalesCount || 0),
    0,
  )
}

function normalizeProductPayload(state, payload, existing = null) {
  const id = existing?.id || nextId(state.products)
  const specs = (payload.specs || []).map((spec, specIndex) => {
    const specId = Number(spec.id) || id * 100 + specIndex + 1
    return {
      id: specId,
      specName: spec.specName,
      sortNo: Number(spec.sortNo) || (specIndex + 1) * 10,
      values: (spec.values || []).map((value, valueIndex) => ({
        id: Number(value.id) || specId * 10 + valueIndex + 1,
        valueName: value.valueName,
        imageUrl: value.imageUrl || null,
        sortNo: Number(value.sortNo) || (valueIndex + 1) * 10,
      })),
    }
  })
  const skus = (payload.skus || []).map((sku, skuIndex) => {
    const skuId = Number(sku.id) || id * 1000 + skuIndex + 1
    return {
      id: skuId,
      skuNo: sku.skuNo || `SKU${skuId}`,
      price: Number(sku.price) || 0,
      stock: Math.max(0, Number(sku.stock) || 0),
      lowStockThreshold: Math.max(0, Number(sku.lowStockThreshold) || 5),
      netSalesCount: Number(sku.netSalesCount) || 0,
      imageUrl: sku.imageUrl || payload.mainImageUrl || null,
      status: Number(sku.status) || 1,
      specValues: sku.specValues || [],
    }
  })
  return {
    id,
    productNo: existing?.productNo || `SPU${id}`,
    categoryId: Number(payload.categoryId),
    productName: payload.productName,
    subtitle: payload.subtitle || '',
    mainImageUrl: payload.mainImageUrl || skus[0]?.imageUrl || null,
    detailText: payload.detailText || '',
    netSalesCount: existing?.netSalesCount || 0,
    shelfStatus: Number(payload.shelfStatus) || 1,
    status: existing?.status || 1,
    petTypes: payload.petTypes || [],
    tagIds: (payload.tagIds || []).map(Number),
    imageUrls: payload.imageUrls || [],
    specs,
    skus,
    createdAt: existing?.createdAt || NOW,
    updatedAt: NOW,
  }
}

export function createAdminHandlers() {
  return [
    {
      method: 'POST',
      path: '/api/admin/auth/captcha',
      handle: () =>
        ok({
          captchaId: `admin-demo-${Date.now()}`,
          imageDataUrl: CAPTCHA,
          expiresInSeconds: 300,
        }),
    },
    {
      method: 'POST',
      path: '/api/admin/auth/login',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        if (
          body.username !== 'admin' ||
          body.password !== 'Admin123456' ||
          String(body.captchaCode || '').toUpperCase() !== 'DEMO'
        ) {
          return fail(401, '演示管理员账号、密码或验证码不正确')
        }
        return ok(tokenSession(state.adminProfile))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/auth/refresh',
      handle: ({ state }) => ok(tokenSession(state.adminProfile)),
    },
    {
      method: 'POST',
      path: '/api/admin/auth/logout',
      handle: () => ok(null),
    },
    {
      method: 'GET',
      path: '/api/admin/auth/session',
      handle: ({ state }) => ok(state.adminProfile),
    },
    {
      method: 'GET',
      path: '/api/admin/menus/tree',
      handle: ({ state }) => ok(state.adminMenus),
    },
    {
      method: 'GET',
      path: '/api/admin/workbench',
      handle: ({ state }) => {
        const summary = adminSummary(state)
        return ok({
          todayRevenue: summary.netAmount,
          todayPaidOrders: summary.paidOrders,
          pendingShipmentOrders: state.orders.filter(
            (order) => order.fulfillmentType === 1 && order.status === 2,
          ).length,
          pickupPreparingOrders: state.orders.filter(
            (order) => order.fulfillmentType === 2 && order.status === 4,
          ).length,
          pendingAfterSales: state.aftersales.filter((item) => item.status === 1).length,
          lowStockSkus: state.products.reduce(
            (count, product) =>
              count +
              product.skus.filter(
                (sku) =>
                  sku.status === 1 &&
                  sku.stock > 0 &&
                  sku.stock <= sku.lowStockThreshold,
              ).length,
            0,
          ),
        })
      },
    },
    {
      method: 'GET',
      path: '/api/admin/analytics',
      handle: ({ url, state }) => {
        const days = Math.max(7, asNumber(url.searchParams.get('days'), 7))
        const summary = adminSummary(state)
        const statusLabels = {
          1: '待支付',
          2: '待发货',
          3: '待收货',
          4: '备货中',
          5: '待自提',
          6: '已完成',
          7: '已取消',
          8: '售后暂停',
        }
        const petLabels = { 1: '猫', 2: '狗', 3: '仓鼠', 4: '兔', 5: '鸟' }
        return ok({
          summary,
          trend: Array.from({ length: days }, (_, index) => {
            const day = dayOfMonth(days - index)
            const amount = 680 + ((index * 137) % 540)
            return {
              date: `2026-12-${String(day).padStart(2, '0')}`,
              paidAmount: amount,
              refundAmount: index % 5 === 0 ? 86 : 0,
              netAmount: amount - (index % 5 === 0 ? 86 : 0),
            }
          }),
          orderStatusDistribution: Object.entries(statusLabels).map(([status, statusLabel]) => ({
            status: Number(status),
            statusLabel,
            total: state.orders.filter((order) => order.status === Number(status)).length,
          })),
          productRanking: [...state.products]
            .sort((a, b) => b.netSalesCount - a.netSalesCount)
            .slice(0, 5)
            .map((product) => ({
              productId: product.id,
              productName: product.productName,
              netSalesCount: product.netSalesCount,
            })),
          petTypeSalesDistribution: Object.entries(petLabels).map(([petType, petTypeLabel]) => ({
            petType: Number(petType),
            petTypeLabel,
            salesCount: state.products
              .filter((product) => product.petTypes.includes(Number(petType)))
              .reduce((sum, product) => sum + product.netSalesCount, 0),
          })),
        })
      },
    },
    {
      method: 'GET',
      path: '/api/admin/categories',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim()
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.categories
            .filter(
              (category) =>
                (!keyword || category.categoryName.includes(keyword)) &&
                (!status || category.status === status),
            )
            .sort((a, b) => a.sortNo - b.sortNo)
            .map((category) => categoryView(state, category)),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/admin/categories',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const id = nextId(state.categories)
        const category = {
          id,
          categoryNo: `CAT${String(id).padStart(3, '0')}`,
          categoryName: body.categoryName,
          sortNo: Number(body.sortNo) || 1,
          status: Number(body.status) || 1,
          createdAt: NOW,
          updatedAt: NOW,
        }
        state.categories.push(category)
        return ok(categoryView(state, category))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/categories/:categoryId',
      handle: async ({ request, params, state }) => {
        const category = state.categories.find((item) => item.id === Number(params.categoryId))
        if (!category) return fail(404, '分类不存在')
        const body = await readJson(request)
        Object.assign(category, {
          categoryName: body.categoryName,
          sortNo: Number(body.sortNo),
          status: Number(body.status),
          updatedAt: NOW,
        })
        if (category.status === 2 && body.confirmOffShelf) {
          state.products.forEach((product) => {
            if (product.categoryId === category.id) product.shelfStatus = 2
          })
        }
        return ok(categoryView(state, category))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/tags',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim()
        const tagType = asNumber(url.searchParams.get('tagType'))
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.tags
            .filter(
              (tag) =>
                (!keyword || tag.tagName.includes(keyword)) &&
                (!tagType || tag.tagType === tagType) &&
                (!status || tag.status === status),
            )
            .sort((a, b) => a.sortNo - b.sortNo)
            .map((tag) => tagView(state, tag)),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/admin/tags',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const id = nextId(state.tags)
        const tag = {
          id,
          tagNo: `TAG${String(id).padStart(3, '0')}`,
          tagType: Number(body.tagType),
          tagName: body.tagName,
          sortNo: Number(body.sortNo) || 1,
          status: Number(body.status) || 1,
          createdAt: NOW,
          updatedAt: NOW,
        }
        state.tags.push(tag)
        return ok(tagView(state, tag))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/tags/:tagId',
      handle: async ({ request, params, state }) => {
        const tag = state.tags.find((item) => item.id === Number(params.tagId))
        if (!tag) return fail(404, '标签不存在')
        const body = await readJson(request)
        Object.assign(tag, {
          tagType: Number(body.tagType),
          tagName: body.tagName,
          sortNo: Number(body.sortNo),
          status: Number(body.status),
          updatedAt: NOW,
        })
        if (tag.status === 2 && body.confirmOffShelf) {
          state.products.forEach((product) => {
            if (product.tagIds.includes(tag.id)) product.shelfStatus = 2
          })
        }
        return ok(tagView(state, tag))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const categoryId = asNumber(url.searchParams.get('categoryId'))
        const shelfStatus = asNumber(url.searchParams.get('shelfStatus'))
        return ok(
          state.products
            .filter(
              (product) =>
                (!keyword ||
                  `${product.productName} ${product.productNo}`
                    .toLowerCase()
                    .includes(keyword)) &&
                (!categoryId || product.categoryId === categoryId) &&
                (!shelfStatus || product.shelfStatus === shelfStatus),
            )
            .sort((a, b) => b.id - a.id)
            .map((product) => productView(state, product)),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products/:productId',
      handle: ({ params, state }) => {
        const product = state.products.find((item) => item.id === Number(params.productId))
        return product ? ok(productView(state, product)) : fail(404, '商品不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products',
      handle: async ({ request, state }) => {
        const product = normalizeProductPayload(state, await readJson(request))
        state.products.push(product)
        return ok(productView(state, product))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/:productId',
      handle: async ({ request, params, state }) => {
        const index = state.products.findIndex((item) => item.id === Number(params.productId))
        if (index < 0) return fail(404, '商品不存在')
        const product = normalizeProductPayload(state, await readJson(request), state.products[index])
        updateProductReferences(state, product)
        state.products[index] = product
        return ok(productView(state, product))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/skus/:skuId/status',
      handle: async ({ request, params, state }) => {
        const found = findSku(state, params.skuId)
        if (!found) return fail(404, 'SKU 不存在')
        found.sku.status = Number((await readJson(request)).status) || 1
        found.sku.updatedAt = NOW
        return ok(found.sku)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory/records',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const changeType = asNumber(url.searchParams.get('changeType'))
        return ok(
          state.inventoryRecords
            .filter((record) => {
              const view = inventoryRecordView(state, record)
              return (
                (!keyword ||
                  `${view.skuNo} ${view.productName}`.toLowerCase().includes(keyword)) &&
                (!changeType || record.changeType === changeType)
              )
            })
            .sort((a, b) => b.id - a.id)
            .map((record) => inventoryRecordView(state, record)),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory/skus',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const rows = []
        for (const product of state.products) {
          for (const sku of product.skus) {
            if (keyword && !`${sku.skuNo} ${product.productName}`.toLowerCase().includes(keyword)) {
              continue
            }
            rows.push({
              skuId: sku.id,
              skuNo: sku.skuNo,
              productId: product.id,
              productName: product.productName,
              specText: skuLabel(sku),
              stock: sku.stock,
              lowStockThreshold: sku.lowStockThreshold,
              status: sku.status,
            })
          }
        }
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/skus/:skuId/stock',
      handle: async ({ request, params, state }) => {
        const found = findSku(state, params.skuId)
        if (!found) return fail(404, 'SKU 不存在')
        const body = await readJson(request)
        const targetStock = Number(body.targetStock)
        if (!Number.isInteger(targetStock) || targetStock < 0) {
          return fail(400, '库存必须是非负整数')
        }
        if (!String(body.reason || '').trim()) return fail(400, '请填写调整原因')
        const before = found.sku.stock
        if (before === targetStock) return fail(400, '库存没有发生变化')
        found.sku.stock = targetStock
        found.sku.updatedAt = NOW
        const changeType = targetStock > before ? 3 : 4
        const record = {
          id: nextId(state.inventoryRecords),
          recordNo: `INV${String(nextId(state.inventoryRecords)).padStart(4, '0')}`,
          skuId: found.sku.id,
          productId: found.product.id,
          changeType,
          changeTypeLabel: changeType === 3 ? '管理员补货' : '管理员修正',
          beforeStock: before,
          changeStock: targetStock - before,
          afterStock: targetStock,
          relatedOrderId: null,
          reason: body.reason.trim(),
          operatorId: 1,
          createdAt: NOW,
        }
        state.inventoryRecords.push(record)
        return ok(inventoryRecordView(state, record))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/orders',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const userId = asNumber(url.searchParams.get('userId'))
        const status = asNumber(url.searchParams.get('status'))
        const fulfillmentType = asNumber(url.searchParams.get('fulfillmentType'))
        return ok(
          state.orders
            .filter(
              (order) =>
                (!keyword ||
                  `${order.orderNo} ${order.recipientName || ''}`
                    .toLowerCase()
                    .includes(keyword)) &&
                (!userId || order.userId === userId) &&
                (!status || order.status === status) &&
                (!fulfillmentType || order.fulfillmentType === fulfillmentType),
            )
            .sort((a, b) => b.id - a.id)
            .map((order) => ({
              id: order.id,
              orderNo: order.orderNo,
              userId: order.userId,
              fulfillmentType: order.fulfillmentType,
              status: order.status,
              paymentStatus: order.paymentStatus,
              afterSaleStatus: order.afterSaleStatus,
              cashPayableAmount: order.cashPayableAmount,
              createdAt: order.createdAt,
              paidAt: order.paidAt,
            })),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/orders/:orderId',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        return order ? ok(adminOrderDetail(order)) : fail(404, '订单不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/:orderId/ship',
      handle: async ({ request, params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.fulfillmentType !== 1 || order.status !== 2) {
          return fail(400, '当前订单不能发货')
        }
        const body = await readJson(request)
        if (!body.logisticsCompany || !body.trackingNo) {
          return fail(400, '物流公司和运单号不能为空')
        }
        order.delivery = {
          id: order.delivery?.id || order.id + 100,
          deliveryNo: order.delivery?.deliveryNo || `DLV${order.id}`,
          logisticsCompany: body.logisticsCompany,
          trackingNo: body.trackingNo,
          currentStatus: Number(body.logisticsStatus) || 1,
          shippedAt: NOW,
          signedAt: null,
        }
        order.logistics.push({
          id: nextId(order.logistics),
          logisticsStatus: Number(body.logisticsStatus) || 1,
          description: body.description || '商家已发货',
          recordTime: NOW,
          operatorId: 1,
        })
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: 2,
          toStatus: 3,
          reasonText: '商家发货',
          operatorType: 2,
          operatorId: 1,
          createdAt: NOW,
        })
        order.status = 3
        return ok(adminOrderDetail(order))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/:orderId/logistics',
      handle: async ({ request, params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (!order.delivery) return fail(400, '订单尚未发货')
        const body = await readJson(request)
        order.delivery.logisticsCompany =
          body.logisticsCompany || order.delivery.logisticsCompany
        order.delivery.trackingNo = body.trackingNo || order.delivery.trackingNo
        order.delivery.currentStatus = Number(body.logisticsStatus) || order.delivery.currentStatus
        order.logistics.push({
          id: nextId(order.logistics),
          logisticsStatus: order.delivery.currentStatus,
          description: body.description || '物流状态已更新',
          recordTime: NOW,
          operatorId: 1,
        })
        if (order.delivery.currentStatus === 4) {
          order.status = 6
          order.completedAt = NOW
          order.delivery.signedAt = NOW
        }
        return ok(adminOrderDetail(order))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/:orderId/pickup-ready',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.fulfillmentType !== 2 || order.status !== 4) {
          return fail(400, '当前订单不能完成备货')
        }
        order.pickup = {
          id: order.pickup?.id || order.id + 300,
          pickupNo: order.pickup?.pickupNo || `PICK${order.id}`,
          pickupCode: String(480000 + (order.id % 20000)),
          codeStatus: 1,
          generatedAt: NOW,
          verifiedAt: null,
          verifiedBy: null,
          regenerateCount: order.pickup?.regenerateCount || 0,
        }
        order.status = 5
        order.logistics.push({
          id: nextId(order.logistics),
          logisticsStatus: 1,
          description: '商品已备货完成，等待到店自提',
          recordTime: NOW,
          operatorId: 1,
        })
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: 4,
          toStatus: 5,
          reasonText: '门店完成备货并生成自提码',
          operatorType: 2,
          operatorId: 1,
          createdAt: NOW,
        })
        return ok(adminOrderDetail(order))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/pickups/verify',
      handle: async ({ request, state }) => {
        const code = String((await readJson(request)).pickupCode || '')
        const order = state.orders.find((item) => item.pickup?.pickupCode === code)
        if (!order || order.pickup.codeStatus !== 1) {
          return fail(400, '自提码无效或已使用')
        }
        if (order.status !== 5) return fail(400, '订单尚未进入待自提状态')
        order.pickup.codeStatus = 2
        order.pickup.verifiedAt = NOW
        order.pickup.verifiedBy = 1
        order.status = 6
        order.completedAt = NOW
        order.logistics.push({
          id: nextId(order.logistics),
          logisticsStatus: 4,
          description: '门店已核验自提码并完成交付',
          recordTime: NOW,
          operatorId: 1,
        })
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: 5,
          toStatus: 6,
          reasonText: '自提码核验成功',
          operatorType: 2,
          operatorId: 1,
          createdAt: NOW,
        })
        return ok(adminOrderDetail(order))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/:orderId/pickup-code/regenerate',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order || !order.pickup) return fail(404, '自提信息不存在')
        if (order.pickup.codeStatus !== 1) return fail(400, '旧自提码已失效')
        order.pickup.regenerateCount += 1
        order.pickup.pickupCode = String(
          421000 + ((order.id * 73 + order.pickup.regenerateCount * 131) % 90000),
        )
        order.pickup.generatedAt = NOW
        return ok(adminOrderDetail(order))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/aftersales',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const type = asNumber(url.searchParams.get('type'))
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.aftersales
            .filter(
              (record) =>
                (!keyword ||
                  `${record.afterSaleNo} ${record.reasonText || ''}`
                    .toLowerCase()
                    .includes(keyword)) &&
                (!type || record.afterSaleType === type) &&
                (!status || record.status === status),
            )
            .sort((a, b) => b.id - a.id)
            .map(afterSaleView),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/aftersales/:afterSaleId',
      handle: ({ params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        return record ? ok(afterSaleView(record)) : fail(404, '售后记录不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/:afterSaleId/approve',
      handle: ({ params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        if (!record) return fail(404, '售后记录不存在')
        if (record.status !== 1) return fail(400, '当前售后不在待审核状态')
        record.status = 2
        record.statusLabel = '待退款'
        record.approvedAt = NOW
        return ok(afterSaleView(record))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/:afterSaleId/reject',
      handle: async ({ request, params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        if (!record) return fail(404, '售后记录不存在')
        if (record.status !== 1) return fail(400, '当前售后不在待审核状态')
        const body = await readJson(request)
        if (!String(body.rejectReason || '').trim()) return fail(400, '请填写拒绝原因')
        record.status = 4
        record.statusLabel = '已拒绝'
        record.rejectedAt = NOW
        record.rejectReason = body.rejectReason.trim()
        const order = state.orders.find((item) => item.id === record.orderId)
        if (order) {
          order.afterSaleStatus = 1
          order.status = order.previousOrderStatus || 6
        }
        return ok(afterSaleView(record))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/:afterSaleId/refund',
      handle: ({ params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        if (!record) return fail(404, '售后记录不存在')
        if (record.status !== 2) return fail(400, '当前售后不在待退款状态')
        record.status = 3
        record.statusLabel = '已完成'
        record.completedAt = NOW
        record.refund = {
          refundNo: `RF${record.id}2026`,
          refundAmount: record.refundAmount,
          pointsReturned: record.pointsReturned,
          pointsDeducted: record.pointsDeducted,
          status: 1,
          operatorId: 1,
          refundedAt: NOW,
        }
        const order = state.orders.find((item) => item.id === record.orderId)
        if (order) {
          order.afterSaleStatus = 3
          order.paymentStatus = 3
          order.status = record.afterSaleType === 1 ? 7 : 6
          order.cancelledAt = record.afterSaleType === 1 ? NOW : order.cancelledAt
          if (record.orderItemId) {
            const item = order.items.find((row) => row.id === record.orderItemId)
            if (item) item.afterSaleStatus = 3
          }
        }
        return ok(afterSaleView(record))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/users',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.users
            .filter(
              (user) =>
                (!keyword ||
                  `${user.username} ${user.nickname} ${user.userNo}`
                    .toLowerCase()
                    .includes(keyword)) &&
                (!status || user.status === status),
            )
            .map((user) => ({
              ...user,
              orderCount: state.orders.filter((order) => order.userId === user.id).length,
            })),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/users/:userId',
      handle: ({ params, state }) => {
        const user = state.users.find((item) => item.id === Number(params.userId))
        return user ? ok(user) : fail(404, '用户不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/users/:userId/status',
      handle: async ({ request, params, state }) => {
        const user = state.users.find((item) => item.id === Number(params.userId))
        if (!user) return fail(404, '用户不存在')
        user.status = Number((await readJson(request)).status) || 1
        return ok(user)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/store',
      handle: ({ state }) => ok(state.store),
    },
    {
      method: 'POST',
      path: '/api/admin/store',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        Object.assign(state.store, body, { updatedAt: NOW })
        return ok(state.store)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/articles',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.articles
            .filter(
              (article) =>
                (!keyword || article.title.toLowerCase().includes(keyword)) &&
                (!status || article.status === status),
            )
            .sort((a, b) => a.sortNo - b.sortNo),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/articles/:articleId',
      handle: ({ params, state }) => {
        const article = state.articles.find((item) => item.id === Number(params.articleId))
        return article ? ok(article) : fail(404, '文章不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/articles',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const id = nextId(state.articles)
        const article = {
          ...body,
          id,
          articleNo: `ARTICLE${id}`,
          featured: Boolean(body.featured),
          status: Number(body.status) || 1,
          createdAt: NOW,
          updatedAt: NOW,
        }
        state.articles.push(article)
        return ok(article)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/articles/:articleId',
      handle: async ({ request, params, state }) => {
        const article = state.articles.find((item) => item.id === Number(params.articleId))
        if (!article) return fail(404, '文章不存在')
        Object.assign(article, await readJson(request), { updatedAt: NOW })
        article.featured = Boolean(article.featured)
        return ok(article)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/articles/:articleId/status',
      handle: async ({ request, params, state }) => {
        const article = state.articles.find((item) => item.id === Number(params.articleId))
        if (!article) return fail(404, '文章不存在')
        article.status = Number((await readJson(request)).status) || 1
        article.updatedAt = NOW
        return ok(article)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/files/product-images',
      handle: async ({ request }) => ok({ url: await uploadedFileUrl(request, CAPTCHA) }),
    },
    {
      method: 'POST',
      path: '/api/admin/files/article-images',
      handle: async ({ request }) => ok({ url: await uploadedFileUrl(request, CAPTCHA) }),
    },
  ]
}

function dayOfMonth(offset) {
  const value = 15 - offset
  return value > 0 ? value : 30 + value
}

export { createDemoSeed, ok, fail, adminSummary }
