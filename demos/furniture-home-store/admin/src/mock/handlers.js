const TRACE_ID = 'mock-furniture-home-store-admin'
const MAX_UPLOAD_BYTES = 512 * 1024
const SUPPORTED_IMAGES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function envelope(data, message = '操作成功') {
  return {
    code: 200,
    success: true,
    message,
    data,
    timestamp: 1797828000000,
    traceID: TRACE_ID,
  }
}

function ok(data = null, message = '操作成功') {
  return { status: 200, body: envelope(data, message) }
}

function fail(status, message, data = null) {
  return {
    status,
    body: {
      code: status,
      success: false,
      message,
      data,
      timestamp: 1797828000000,
      traceID: TRACE_ID,
    },
  }
}

async function readJson(request) {
  const text = await request.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

function queryValue(url, key) {
  return url.searchParams.get(key)
}

function queryValues(url, key) {
  return [...url.searchParams.getAll(`${key}[]`), ...url.searchParams.getAll(key)]
    .flatMap((value) => String(value).split(','))
    .filter(Boolean)
}

function numberValue(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function paged(items, url, fallbackSize = 10) {
  const pageNum = Math.max(1, numberValue(queryValue(url, 'pageNum'), 1))
  const pageSize = Math.max(1, numberValue(queryValue(url, 'pageSize'), fallbackSize))
  const start = (pageNum - 1) * pageSize
  return {
    content: items.slice(start, start + pageSize),
    totalSize: items.length,
    pageNum,
    pageSize,
    totalPages: Math.ceil(items.length / pageSize),
  }
}

function hasAdminSession(request) {
  return (request.headers.get('authorization') || '').startsWith('Bearer mock-fur-admin-')
}

function requireAdmin(request) {
  return hasAdminSession(request) ? null : fail(401, '管理员登录已失效')
}

function tokenSession(state, admin = state.adminProfile) {
  return {
    tokens: {
      accessToken: `mock-fur-admin-access-${admin.adminId}`,
      refreshToken: `mock-fur-admin-refresh-${admin.adminId}`,
      expiresIn: 7200,
    },
    admin: { ...admin },
    menus: structuredClone(state.menus),
  }
}

function productView(product) {
  return {
    productId: product.productId,
    productName: product.productName,
    subtitle: product.subtitle,
    categoryId: product.categoryId,
    categoryName: product.categoryName,
    styleId: product.styleId,
    styleName: product.styleName,
    mainImageUrl: product.mainImageUrl,
    status: product.status,
    salesCount: product.salesCount,
    skuCount: product.skus.length,
    minPrice: product.minPrice,
    maxPrice: product.maxPrice,
    minLengthCm: product.minLengthCm,
    minWidthCm: product.minWidthCm,
    minHeightCm: product.minHeightCm,
    availableStock: product.availableStock,
    visible: product.status === 2,
    sceneIds: product.scenes.map((scene) => scene.sceneId),
    sceneNames: product.scenes.map((scene) => scene.sceneName),
    materialIds: product.materials.map((material) => material.itemId),
    materialNames: product.materials.map((material) => material.name),
    publishedAt: product.publishedAt,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  }
}

function inventoryItems(state) {
  return state.products.flatMap((product) =>
    product.skus.map((sku) => ({
      stockId: sku.skuId + 5000,
      skuId: sku.skuId,
      productId: product.productId,
      productName: product.productName,
      skuCode: sku.skuCode,
      imageUrl: sku.imageUrl || product.mainImageUrl,
      salePrice: sku.salePrice,
      skuStatus: sku.status,
      onHandQuantity: sku.onHandQuantity,
      lockedQuantity: sku.lockedQuantity,
      availableQuantity: Math.max(0, sku.onHandQuantity - sku.lockedQuantity),
      warningThreshold: sku.warningThreshold,
      stockStatus: sku.onHandQuantity <= sku.warningThreshold ? 2 : 1,
      lowStock: sku.onHandQuantity <= sku.warningThreshold,
    })),
  )
}

function findSku(state, skuId) {
  for (const product of state.products) {
    const sku = product.skus.find((entry) => String(entry.skuId) === String(skuId))
    if (sku) return { product, sku }
  }
  return null
}

function syncProductStock(product) {
  product.availableStock = product.skus.reduce((sum, sku) => sum + Math.max(0, sku.availableStock), 0)
  product.skuCount = product.skus.length
  const prices = product.skus.map((sku) => Number(sku.salePrice))
  if (prices.length) {
    product.minPrice = Math.min(...prices)
    product.maxPrice = Math.max(...prices)
  }
}

function findCategoryLeaf(state, categoryId) {
  return state.categories.flatMap((root) => root.children || []).find(
    (category) => String(category.categoryId) === String(categoryId),
  )
}

function findOrder(state, orderId) {
  return state.orders.find((order) => String(order.orderId) === String(orderId))
}

function appendTimeline(order, toStatus, reason, createdAt = '2026-12-20 11:00:00') {
  const fromStatus = order.status
  order.status = toStatus
  order.updatedAt = createdAt
  order.timeline.push({
    logId: Math.max(0, ...order.timeline.map((item) => item.logId)) + 1,
    fromStatus,
    toStatus,
    changeReason: reason,
    createdAt,
  })
}

function addInventoryRecord(state, sku, beforeOnHand, afterOnHand, reason, relatedType = 'MANUAL') {
  const record = {
    recordId: ++state.sequence,
    skuId: sku.skuId,
    skuCode: sku.skuCode,
    recordType: relatedType === 'RETURN' ? 6 : 2,
    changeQuantity: afterOnHand - beforeOnHand,
    beforeOnHand,
    afterOnHand,
    beforeLocked: sku.lockedQuantity,
    afterLocked: sku.lockedQuantity,
    relatedType,
    relatedBusinessNo: null,
    operatorAdminId: state.adminProfile.adminId,
    remark: reason,
    createdAt: '2026-12-20 11:00:00',
  }
  state.inventoryRecords.unshift(record)
  return record
}

function placeholderUrl(label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#F4F0EC"/><text x="320" y="210" text-anchor="middle" font-family="serif" font-size="32" fill="#7A563D">${label}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

async function uploadFile(request, label) {
  let form
  try {
    form = await request.formData()
  } catch {
    return ok({ url: placeholderUrl(label), fileName: label, size: 0, fallback: true })
  }
  const file = [...form.values()].find((value) => value && typeof value === 'object' && 'arrayBuffer' in value)
  if (!file || !SUPPORTED_IMAGES.has(file.type) || file.size > MAX_UPLOAD_BYTES) {
    return ok({
      url: placeholderUrl(label),
      fileName: file?.name || label,
      size: file?.size || 0,
      fallback: true,
      warning: '演示模式仅保留 512 KB 以内的 JPG、PNG 或 WebP 图片预览',
    })
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return ok({
    url: `data:${file.type};base64,${btoa(binary)}`,
    fileName: file.name,
    size: file.size,
    fallback: false,
  })
}

function saveAttribute(state, list, payload, productRefField) {
  const name = String(payload.name || '').trim()
  if (!name) return { error: fail(400, '名称不能为空') }
  if (
    list.some(
      (item) =>
        item.name === name && String(item.itemId) !== String(payload.itemId || payload.id || ''),
    )
  ) {
    return { error: fail(409, '名称已存在') }
  }
  let item = list.find(
    (entry) => String(entry.itemId) === String(payload.itemId || payload.id || ''),
  )
  if (!item) {
    item = {
      itemId: ++state.sequence,
      productCount: 0,
      createdAt: '2026-12-20 11:00:00',
    }
    list.push(item)
  }
  Object.assign(item, {
    name,
    sortNo: numberValue(payload.sortNo, 0),
    status: numberValue(payload.status, 1),
    updatedAt: '2026-12-20 11:00:00',
  })
  item.productCount = state.products.filter((product) => {
    const reference = product[productRefField]
    return Array.isArray(reference)
      ? reference.some((entry) => entry.itemId === item.itemId)
      : reference === item.itemId
  }).length
  return { item }
}

function dashboardView(state) {
  const paidOrders = state.orders.filter((order) => order.paidAt && order.status !== 4)
  const recentOrders = [...state.orders]
    .sort((a, b) => b.orderId - a.orderId)
    .slice(0, 6)
    .map((order) => ({
      orderId: order.orderId,
      orderNo: order.orderNo,
      consumer: order.nickname || order.username,
      amount: order.payableAmount,
      status: order.status,
      createdAt: order.createdAt,
    }))
  const recentActivities = state.afterSales.map((item) => ({
    afterSaleId: item.afterSaleId,
    businessNo: item.businessNo,
    title: ['待审核', '待退回', '待确认收货', '退款处理中', '已完成', '已拒绝', '待送修', '维修中', '维修失败', '已取消'][item.status - 1] || '待处理',
    productName: item.productName,
    quantity: item.quantity,
    status: item.status,
    statusLabel: '售后进度',
    tone: item.status === 5 ? 'success' : 'pending',
    createdAt: item.createdAt,
  }))
  return {
    todayOrderCount: state.orders.filter((order) => order.createdAt.startsWith('2026-12-20')).length,
    todayRevenue: paidOrders
      .filter((order) => order.paidAt.startsWith('2026-12-20'))
      .reduce((sum, order) => sum + Number(order.payableAmount), 0)
      .toFixed(2),
    pendingFulfillmentCount: state.orders.filter((order) => order.status === 2).length,
    cancelReviewCount: state.orders.filter((order) => order.status === 3).length,
    afterSaleReviewCount: state.afterSales.filter((item) => item.status === 1).length,
    pendingRefundCount: state.afterSales.filter((item) => item.status === 4).length,
    lowStockCount: inventoryItems(state).filter((item) => item.lowStock).length,
    recentOrders,
    recentActivities,
    salesTrend: ['12-14', '12-15', '12-16', '12-17', '12-18', '12-19', '12-20'].map((label, index) => ({
      label,
      amount: index === 0 ? '2598.00' : index === 1 ? '0.00' : '0.00',
    })),
  }
}

function analyticsView(state, days) {
  const paid = state.orders.filter((order) => order.paidAt && order.status !== 4)
  const totalRevenue = paid.reduce((sum, order) => sum + Number(order.payableAmount), 0)
  const statuses = [
    [1, '待支付'],
    [2, '待履约'],
    [3, '取消审核'],
    [4, '已取消'],
    [5, '履约中'],
    [6, '待收货'],
    [7, '待验收'],
    [8, '已完成'],
  ]
  const products = state.products.map((product, index) => ({
    rank: index + 1,
    productId: product.productId,
    productName: product.productName,
    categoryName: product.categoryName,
    salesQuantity: product.salesCount,
    salesAmount: (product.salesCount * Number(product.minPrice)).toFixed(2),
  }))
  return {
    rangeDays: days,
    totalRevenue: totalRevenue.toFixed(2),
    paidOrderCount: paid.length,
    averageOrderValue: paid.length ? (totalRevenue / paid.length).toFixed(2) : '0.00',
    afterSaleCount: state.afterSales.length,
    salesTrend: [
      { label: '12-14', amount: '2598.00' },
      { label: '12-15', amount: '2598.00' },
      { label: '12-16', amount: '1799.00' },
      { label: '12-17', amount: '0.00' },
      { label: '12-18', amount: '0.00' },
      { label: '12-19', amount: '1998.00' },
      ...(days === 30 ? [{ label: '12-20', amount: '0.00' }] : []),
    ],
    orderStatusDistribution: statuses.map(([status, label]) => ({
      status,
      label,
      orderCount: state.orders.filter((order) => order.status === status).length,
    })),
    productSalesRanking: products,
    afterSaleTypeStats: [
      {
        afterSaleType: 1,
        label: '退货退款',
        totalCount: state.afterSales.filter((item) => item.afterSaleType === 1).length,
        completedCount: state.afterSales.filter(
          (item) => item.afterSaleType === 1 && item.status === 5,
        ).length,
        failedCount: 0,
        percent: '50.00',
      },
      {
        afterSaleType: 2,
        label: '免费维修',
        totalCount: state.afterSales.filter((item) => item.afterSaleType === 2).length,
        completedCount: state.afterSales.filter(
          (item) => item.afterSaleType === 2 && item.status === 5,
        ).length,
        failedCount: state.afterSales.filter(
          (item) => item.afterSaleType === 2 && item.status === 9,
        ).length,
        percent: '50.00',
      },
    ],
    repairCompletionRate: '0.00',
    returnCompletionRate: '0.00',
  }
}

export function createAdminHandlers() {
  return [
    {
      method: 'GET',
      path: '/api/admin/auth/captcha',
      handle: () => ok({ captchaId: 'demo-captcha', image: placeholderUrl('DEMO'), expiresIn: 300 }),
    },
    {
      method: 'POST',
      path: '/api/admin/auth/login',
      handle: async ({ state, request }) => {
        const payload = await readJson(request)
        if (String(payload.captchaCode || '').toUpperCase() !== state.captcha.code) {
          return fail(400, '图形验证码错误')
        }
        const admin = state.admins.find(
          (item) => item.username === payload.username && item.password === payload.password,
        )
        if (!admin) return fail(401, '管理员账号或密码错误')
        if (admin.status !== 1) return fail(403, '管理员账号已停用')
        state.adminProfile = { ...admin, password: undefined }
        return ok(tokenSession(state, admin), '登录成功')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/auth/refresh',
      handle: async ({ state, request }) => {
        const payload = await readJson(request)
        if (!String(payload.refreshToken || '').startsWith('mock-fur-admin-refresh-')) {
          return fail(401, '刷新凭证已失效')
        }
        return ok(tokenSession(state))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/auth/logout',
      handle: () => ok(null, '已退出登录'),
    },
    {
      method: 'GET',
      path: '/api/admin/adminUsers',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const rows = state.admins
          .filter(
            (item) =>
              !keyword ||
              `${item.username}${item.nickname}${item.mobile}`.toLowerCase().includes(keyword),
          )
          .map(({ password: _password, ...item }) => item)
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/adminUsers/me',
      handle: ({ state, request }) => requireAdmin(request) || ok(state.adminProfile),
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/create',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (state.admins.some((item) => item.username === payload.username)) {
          return fail(409, '管理员用户名已存在')
        }
        const admin = {
          adminId: ++state.sequence,
          username: payload.username,
          password: payload.password,
          nickname: payload.nickname || payload.username,
          mobile: payload.mobile,
          status: 1,
          createdAt: '2026-12-20 11:00:00',
        }
        state.admins.push(admin)
        const { password: _password, ...view } = admin
        return ok(view, '管理员已新增')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/profile',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const admin = state.admins.find((item) => item.adminId === state.adminProfile.adminId)
        Object.assign(admin, { nickname: payload.nickname, mobile: payload.mobile })
        state.adminProfile = { ...admin, password: undefined }
        return ok(state.adminProfile, '资料已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/password',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const admin = state.admins.find((item) => item.adminId === state.adminProfile.adminId)
        if (admin.password !== payload.oldPassword) return fail(400, '原密码错误')
        admin.password = payload.newPassword
        return ok(null, '密码已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/status',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const activeCount = state.admins.filter((item) => item.status === 1).length
        const admin = state.admins.find((item) => String(item.adminId) === String(payload.adminId))
        if (!admin) return fail(404, '管理员不存在')
        if (admin.status === 1 && numberValue(payload.status, 1) !== 1 && activeCount <= 1) {
          return fail(409, '至少保留一个启用的管理员')
        }
        admin.status = numberValue(payload.status, admin.status)
        const { password: _password, ...view } = admin
        return ok(view, '状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/consumers',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const status = queryValue(url, 'status')
        const rows = state.consumers.filter(
          (item) =>
            (!keyword ||
              `${item.username}${item.nickname}${item.mobile}`.toLowerCase().includes(keyword)) &&
            (!status || String(item.status) === status),
        )
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/consumers/:userId',
      handle: ({ state, request, params }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const user = state.consumers.find((item) => String(item.userId) === String(params.userId))
        return user ? ok(structuredClone(user)) : fail(404, '消费者不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/consumers/status',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const user = state.consumers.find((item) => String(item.userId) === String(payload.userId))
        if (!user) return fail(404, '消费者不存在')
        if (numberValue(payload.status, 1) === 2 && !String(payload.disabledReason || '').trim()) {
          return fail(400, '停用消费者必须填写原因')
        }
        user.status = numberValue(payload.status, user.status)
        user.disabledReason = payload.disabledReason || null
        return ok(user, '消费者状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/styles',
      handle: ({ state, request }) => requireAdmin(request) || ok(state.styles),
    },
    {
      method: 'POST',
      path: '/api/admin/styles/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const result = saveAttribute(state, state.styles, await readJson(request), 'styleId')
        return result.error || ok(result.item, '风格已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/styles/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const id = payload.id ?? payload.itemId
        if (state.products.some((product) => String(product.styleId) === String(id))) {
          return fail(409, '风格已关联商品，不能删除')
        }
        state.styles = state.styles.filter((item) => String(item.itemId) !== String(id))
        return ok(null, '风格已删除')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/materials',
      handle: ({ state, request }) => requireAdmin(request) || ok(state.materials),
    },
    {
      method: 'POST',
      path: '/api/admin/materials/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const result = saveAttribute(state, state.materials, await readJson(request), 'materials')
        return result.error || ok(result.item, '材质已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/materials/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const id = payload.id ?? payload.itemId
        if (state.products.some((product) => product.materials.some((entry) => String(entry.itemId) === String(id)))) {
          return fail(409, '材质已关联商品，不能删除')
        }
        state.materials = state.materials.filter((item) => String(item.itemId) !== String(id))
        return ok(null, '材质已删除')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/categories',
      handle: ({ state, request }) => requireAdmin(request) || ok(structuredClone(state.categories)),
    },
    {
      method: 'POST',
      path: '/api/admin/categories/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const id = payload.categoryId || payload.id
        let category
        if (id) {
          category = state.categories.flatMap((root) => [root, ...(root.children || [])]).find((item) => String(item.categoryId) === String(id))
        }
        if (!category) {
          const parentId = payload.parentId || state.categories[0]?.categoryId
          const parent = state.categories.find((item) => String(item.categoryId) === String(parentId))
          if (!parent) return fail(404, '父级分类不存在')
          category = { categoryId: ++state.sequence, parentId: parent.categoryId, categoryLevel: 2, children: [] }
          parent.children.push(category)
        }
        Object.assign(category, {
          categoryName: payload.categoryName,
          sortNo: numberValue(payload.sortNo, 0),
          status: numberValue(payload.status, 1),
          updatedAt: '2026-12-20 11:00:00',
        })
        return ok(category, '分类已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/categories/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const id = payload.id ?? payload.categoryId
        if (state.products.some((product) => String(product.categoryId) === String(id))) {
          return fail(409, '分类已关联商品，不能删除')
        }
        state.categories.forEach((root) => {
          root.children = (root.children || []).filter((item) => String(item.categoryId) !== String(id))
        })
        state.categories = state.categories.filter((item) => String(item.categoryId) !== String(id))
        return ok(null, '分类已删除')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const lowStockOnly = queryValue(url, 'lowStockOnly') === 'true' || queryValue(url, 'lowStockOnly') === '1'
        const rows = inventoryItems(state).filter(
          (item) =>
            (!keyword || `${item.productName}${item.skuCode}`.toLowerCase().includes(keyword)) &&
            (!lowStockOnly || item.lowStock),
        )
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory/records',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const skuId = queryValue(url, 'skuId')
        return ok(
          state.inventoryRecords
            .filter((item) => String(item.skuId) === String(skuId))
            .sort((a, b) => b.recordId - a.recordId),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/admin/inventory/adjust',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const entry = findSku(state, payload.skuId)
        if (!entry) return fail(404, 'SKU 不存在')
        const target = numberValue(payload.targetOnHandQuantity, -1)
        if (!String(payload.reason || '').trim()) return fail(400, '请填写调整原因')
        if (target < entry.sku.lockedQuantity) return fail(409, '调整后库存不能低于锁定库存')
        const before = entry.sku.onHandQuantity
        entry.sku.onHandQuantity = target
        entry.sku.availableStock = target - entry.sku.lockedQuantity
        syncProductStock(entry.product)
        const record = addInventoryRecord(state, entry.sku, before, target, payload.reason)
        return ok(record, '库存已调整')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/inventory/threshold',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const entry = findSku(state, payload.skuId)
        if (!entry) return fail(404, 'SKU 不存在')
        const threshold = numberValue(payload.warningThreshold, 0)
        if (threshold < 0) return fail(400, '预警阈值不能小于 0')
        entry.sku.warningThreshold = threshold
        return ok({ skuId: entry.sku.skuId, warningThreshold: threshold }, '预警阈值已保存')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const categoryId = queryValue(url, 'categoryId')
        const styleIds = queryValues(url, 'styleIds')
        const sceneIds = [
          ...queryValues(url, 'sceneIds'),
          queryValue(url, 'sceneId'),
        ].filter(Boolean)
        const status = queryValue(url, 'status')
        const stockState = queryValue(url, 'stockState')
        const rows = state.products.filter((product) => {
          const stock = product.availableStock
          return (
            (!keyword || `${product.productName}${product.subtitle}`.toLowerCase().includes(keyword)) &&
            (!categoryId || String(product.categoryId) === categoryId) &&
            (!styleIds.length || styleIds.includes(String(product.styleId))) &&
            (!sceneIds.length ||
              sceneIds.some((id) =>
                product.scenes.some((scene) => String(scene.sceneId) === String(id)),
              )) &&
            (!status || String(product.status) === status) &&
            (!stockState ||
              (stockState === 'OUT' && stock === 0) ||
              (stockState === 'LOW' && stock > 0 && stock <= 5) ||
              (stockState === 'IN' && stock > 0))
          )
        })
        return ok(paged(rows.map(productView), url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const product = state.products.find(
          (item) => String(item.productId) === String(queryValue(url, 'productId')),
        )
        return product ? ok(structuredClone(product)) : fail(404, '商品不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (!String(payload.productName || '').trim()) return fail(400, '商品名称不能为空')
        const leaf = findCategoryLeaf(state, payload.leafCategoryId)
        if (!leaf) return fail(400, '请选择有效的末级分类')
        const style = state.styles.find((item) => String(item.itemId) === String(payload.styleId))
        if (!style) return fail(400, '请选择有效风格')
        if (!payload.images?.length) return fail(400, '至少上传一张商品图片')
        let product = state.products.find((item) => String(item.productId) === String(payload.productId))
        if (!product) {
          product = {
            productId: ++state.sequence,
            salesCount: 0,
            createdAt: '2026-12-20 11:00:00',
          }
          state.products.push(product)
        }
        const scenes = state.scenes.filter((item) => payload.sceneIds?.map(String).includes(String(item.sceneId)))
        const materials = state.materials.filter((item) => payload.materialIds?.map(String).includes(String(item.itemId)))
        const specs = (payload.specs || []).map((spec, specIndex) => ({
          specId: spec.specId || specIndex + 1,
          specName: spec.specName,
          values: (spec.values || []).map((value, valueIndex) => ({
            specValueId: value.specValueId || valueIndex + 1,
            specValue: value.specValue,
          })),
        }))
        const existingSkus = new Map(product.skus?.map((sku) => [String(sku.skuId), sku]) || [])
        const skus = (payload.skus || []).map((sku, index) => {
          const existing = existingSkus.get(String(sku.skuId)) || {}
          const stock = numberValue(
            existing.onHandQuantity ?? sku.initialStock,
            numberValue(sku.initialStock, 0),
          )
          const locked = numberValue(existing.lockedQuantity, 0)
          const specValues = (sku.specValueIds || []).flatMap((valueId) =>
            specs.flatMap((spec) =>
              spec.values
                .filter((value) => String(value.specValueId) === String(valueId))
                .map((value) => ({
                  skuId: sku.skuId || ++state.sequence,
                  specId: spec.specId,
                  specName: spec.specName,
                  specValueId: value.specValueId,
                  specValue: value.specValue,
                })),
            ),
          )
          return {
            skuId: sku.skuId || ++state.sequence,
            skuCode: sku.skuCode,
            salePrice: String(sku.salePrice),
            imageUrl: sku.imageUrl,
            lengthCm: sku.lengthCm,
            widthCm: sku.widthCm,
            heightCm: sku.heightCm,
            status: numberValue(sku.status, 1),
            onHandQuantity: stock,
            lockedQuantity: locked,
            availableStock: stock - locked,
            initialStock: stock,
            warningThreshold: numberValue(sku.warningThreshold, existing.warningThreshold ?? 2),
            specValues: specValues.map((value) => ({ ...value, skuId: sku.skuId || value.skuId })),
            specValueIds: sku.specValueIds || [],
          }
        })
        Object.assign(product, {
          productName: payload.productName,
          subtitle: payload.subtitle || '',
          descriptionText: payload.descriptionText || '',
          categoryId: leaf.categoryId,
          categoryName: leaf.categoryName,
          styleId: style.itemId,
          styleName: style.name,
          mainImageUrl: payload.mainImageUrl || payload.images[0].imageUrl,
          status: numberValue(payload.status, 1),
          images: payload.images,
          scenes: scenes.map((scene) => ({ sceneId: scene.sceneId, sceneName: scene.sceneName })),
          materials: materials.map((material) => ({ itemId: material.itemId, name: material.name })),
          specs,
          skus,
          updatedAt: '2026-12-20 11:00:00',
        })
        syncProductStock(product)
        return ok({ productId: product.productId }, '商品已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.products = state.products.filter((item) => String(item.productId) !== String(payload.id))
        return ok(null, '商品已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/batch-status',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const failures = []
        let successCount = 0
        for (const id of payload.productIds || []) {
          const product = state.products.find((item) => String(item.productId) === String(id))
          if (!product) {
            failures.push({ productId: id, reason: '商品不存在' })
            continue
          }
          if (payload.action === 'ONLINE' || payload.action === 'PUBLISH') product.status = 2
          else if (payload.action === 'OFFLINE' || payload.action === 'UNPUBLISH') product.status = 3
          else if (payload.action === 'DRAFT') product.status = 1
          else if (payload.action === 'SKU_ENABLE') product.skus.forEach((sku) => (sku.status = 1))
          else if (payload.action === 'SKU_DISABLE') product.skus.forEach((sku) => (sku.status = 2))
          successCount += 1
        }
        return ok({ successCount, failureCount: failures.length, failures }, '批量操作已完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/image',
      handle: ({ request }) => uploadFile(request, '商品图片'),
    },
    {
      method: 'GET',
      path: '/api/admin/scenes',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const status = queryValue(url, 'status')
        const rows = state.scenes.filter(
          (item) =>
            (!keyword || item.sceneName.toLowerCase().includes(keyword)) &&
            (!status || String(item.status) === status),
        )
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/scenes/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        let scene = state.scenes.find((item) => String(item.sceneId) === String(payload.sceneId))
        if (!scene) {
          scene = { sceneId: ++state.sequence, createdAt: '2026-12-20 11:00:00', productCount: 0 }
          state.scenes.push(scene)
        }
        Object.assign(scene, {
          sceneName: payload.sceneName,
          coverUrl: payload.coverUrl,
          descriptionText: payload.descriptionText || '',
          sortNo: numberValue(payload.sortNo, 0),
          status: numberValue(payload.status, 1),
          updatedAt: '2026-12-20 11:00:00',
        })
        return ok(scene, '场景已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/scenes/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const id = payload.id ?? payload.sceneId
        if (state.products.some((product) => product.scenes.some((scene) => String(scene.sceneId) === String(id)))) {
          return fail(409, '场景已关联商品，不能删除')
        }
        state.scenes = state.scenes.filter((item) => String(item.sceneId) !== String(id))
        return ok(null, '场景已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/scenes/image',
      handle: ({ request }) => uploadFile(request, '场景封面'),
    },
    {
      method: 'GET',
      path: '/api/admin/spaceCollections',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const sceneId = queryValue(url, 'sceneId')
        const status = queryValue(url, 'status')
        const rows = state.spaceCollections.filter(
          (item) =>
            (!keyword || item.collectionName.toLowerCase().includes(keyword)) &&
            (!sceneId || String(item.sceneId) === sceneId) &&
            (!status || String(item.status) === status),
        )
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/spaceCollections/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const item = state.spaceCollections.find(
          (entry) => String(entry.collectionId) === String(queryValue(url, 'collectionId')),
        )
        if (!item) return fail(404, '搭配方案不存在')
        const detail = structuredClone(item)
        detail.items = detail.items.map((entry) => {
          const product = state.products.find(
            (candidate) => candidate.productId === entry.productId,
          )
          return { ...entry, product: product ? structuredClone(product) : null }
        })
        return ok(detail)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/spaceCollections/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (!payload.items?.length) return fail(400, '上线方案至少关联一件商品')
        const scene = state.scenes.find((item) => String(item.sceneId) === String(payload.sceneId))
        if (!scene) return fail(400, '场景无效')
        const products = payload.items.map((item) =>
          state.products.find((product) => String(product.productId) === String(item.productId)),
        )
        if (products.some((product) => !product)) return fail(400, '方案中包含不存在的商品')
        if (products.some((product) => !product.scenes.some((entry) => String(entry.sceneId) === String(scene.sceneId)))) {
          return fail(409, '方案商品必须属于同一场景')
        }
        let collection = state.spaceCollections.find(
          (item) => String(item.collectionId) === String(payload.collectionId),
        )
        if (!collection) {
          collection = { collectionId: ++state.sequence, createdAt: '2026-12-20 11:00:00' }
          state.spaceCollections.push(collection)
        }
        const items = products.map((product, index) => ({
          itemId: payload.items[index].itemId || ++state.sequence,
          productId: product.productId,
          productName: product.productName,
          recommendQuantity: numberValue(payload.items[index].recommendQuantity, 1),
          sortNo: numberValue(payload.items[index].sortNo, index + 1),
        }))
        const prices = products.flatMap((product) => [Number(product.minPrice), Number(product.maxPrice)])
        Object.assign(collection, {
          sceneId: scene.sceneId,
          sceneName: scene.sceneName,
          collectionName: payload.collectionName,
          coverUrl: payload.coverUrl,
          descriptionText: payload.descriptionText || '',
          sortNo: numberValue(payload.sortNo, 0),
          status: numberValue(payload.status, 1),
          items,
          productCount: items.length,
          minPrice: Math.min(...prices).toFixed(2),
          maxPrice: Math.max(...prices).toFixed(2),
          updatedAt: '2026-12-20 11:00:00',
        })
        return ok(collection, '搭配方案已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/spaceCollections/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.spaceCollections = state.spaceCollections.filter(
          (item) => String(item.collectionId) !== String(payload.id),
        )
        return ok(null, '搭配方案已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/spaceCollections/image',
      handle: ({ request }) => uploadFile(request, '搭配封面'),
    },
    {
      method: 'GET',
      path: '/api/admin/orders',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const payStatus = queryValue(url, 'payStatus')
        const status = queryValue(url, 'status')
        const cancelStatus = queryValue(url, 'cancelStatus')
        const rows = state.orders.filter((order) => {
          const text = `${order.orderNo}${order.username}${order.nickname}${order.receiverMobile}`.toLowerCase()
          const paid = Boolean(order.paidAt)
          return (
            (!keyword || text.includes(keyword)) &&
            (!payStatus || (payStatus === 'PAID' ? paid : !paid)) &&
            (!status || String(order.status) === status) &&
            (!cancelStatus ||
              (cancelStatus === 'REVIEWING' &&
                order.cancelRequest &&
                order.cancelRequest.status === 1) ||
              (cancelStatus === 'NONE' && !order.cancelRequest))
          )
        })
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/orders/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const order = findOrder(state, queryValue(url, 'orderId'))
        return order ? ok(structuredClone(order)) : fail(404, '订单不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/cancel/review',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((item) => item.cancelRequest?.requestId === payload.requestId)
        if (!order || order.status !== 3 || order.cancelRequest.status !== 1) {
          return fail(409, '取消申请状态已变化')
        }
        order.cancelRequest.status = payload.approved ? 2 : 3
        order.cancelRequest.reviewReason = payload.reviewReason || null
        order.cancelRequest.reviewedBy = state.adminProfile.adminId
        order.cancelRequest.reviewedAt = '2026-12-20 11:10:00'
        if (payload.approved) {
          appendTimeline(order, 4, '取消申请审核通过', '2026-12-20 11:10:00')
          order.cancelledAt = '2026-12-20 11:10:00'
          order.refunds.push({
            refundId: ++state.sequence,
            sourceType: 1,
            sourceBusinessNo: order.orderNo,
            productRefundAmount: order.productAmount,
            serviceFeeRefundAmount: order.serviceFee,
            refundAmount: order.payableAmount,
            status: 2,
            completedAt: '2026-12-20 11:10:00',
          })
        } else {
          appendTimeline(order, 2, '取消申请已拒绝', '2026-12-20 11:10:00')
        }
        return ok(structuredClone(order), '取消申请已审核')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/cancel',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 2) return fail(409, '仅待履约的已支付订单可由管理员取消')
        appendTimeline(order, 4, payload.reason || '管理员取消订单', '2026-12-20 11:12:00')
        order.cancelReason = payload.reason
        order.cancelledAt = '2026-12-20 11:12:00'
        order.refunds.push({
          refundId: ++state.sequence,
          sourceType: 1,
          sourceBusinessNo: order.orderNo,
          productRefundAmount: order.productAmount,
          serviceFeeRefundAmount: order.serviceFee,
          refundAmount: order.payableAmount,
          status: 2,
          completedAt: '2026-12-20 11:12:00',
        })
        return ok(structuredClone(order), '订单已取消并完成模拟退款')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/fulfillments',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const order = findOrder(state, queryValue(url, 'orderId'))
        return order?.fulfillment
          ? ok(structuredClone(order.fulfillment))
          : fail(404, '履约记录不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/fulfillments/appointment',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((entry) => entry.fulfillment?.fulfillmentId === payload.fulfillmentId)
        if (!order || ![1, 2, 8].includes(order.fulfillment.status)) {
          return fail(409, '当前履约状态不可预约')
        }
        order.fulfillment.appointments.forEach((item) => {
          if (item.status === 1) item.status = 2
        })
        const appointment = {
          appointmentId: ++state.sequence,
          appointmentStart: `${payload.appointmentDate} ${payload.startTime}:00`,
          appointmentEnd: `${payload.appointmentDate} ${payload.endTime}:00`,
          status: 1,
          changeReason: payload.changeReason || '首次预约',
          operatorAdminId: state.adminProfile.adminId,
          createdAt: '2026-12-20 11:20:00',
        }
        order.fulfillment.appointments.unshift(appointment)
        Object.assign(order.fulfillment, {
          status: 2,
          currentAppointmentId: appointment.appointmentId,
          deliveryName: payload.deliveryName,
          deliveryMobile: payload.deliveryMobile,
          installName: payload.installName,
          installMobile: payload.installMobile,
          adminRemark: payload.adminRemark,
        })
        return ok(structuredClone(order.fulfillment), '预约已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/fulfillments/status',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((entry) => entry.fulfillment?.fulfillmentId === payload.fulfillmentId)
        if (!order) return fail(404, '履约记录不存在')
        const current = order.fulfillment.status
        const target = numberValue(payload.targetStatus, 0)
        let legal = false
        if (current === 2 && [3, 4].includes(target)) legal = true
        if (current === 3 && target === 4 && order.deliveryMode === 2) legal = true
        if (current === 3 && target === 6 && order.deliveryMode === 1) legal = true
        if (current === 4 && target === 5 && order.deliveryMode === 2) legal = true
        if (current === 3 && target === 5 && order.deliveryMode === 2) legal = true
        if (!legal) return fail(409, '不允许跳过或回退履约状态')
        if ([6, 5].includes(target) && (!payload.completedAt || !String(payload.completedResult || '').trim())) {
          return fail(400, '完成时间与完成结果不能为空')
        }
        order.fulfillment.status = target
        order.fulfillment.completedAt = payload.completedAt || order.fulfillment.completedAt
        order.fulfillment.completedResult = payload.completedResult || order.fulfillment.completedResult
        if (target === 3) appendTimeline(order, 5, '商家开始配送', '2026-12-20 11:22:00')
        else if (target === 4) appendTimeline(order, 5, '配送完成，开始安装', '2026-12-20 11:22:00')
        else if (target === 6) {
          appendTimeline(order, 6, '配送完成，等待确认收货', payload.completedAt)
          order.fulfillment.confirmDeadline = '2026-12-27 11:00:00'
        } else if (target === 5) {
          appendTimeline(order, 7, '安装完成，等待安装验收', payload.completedAt)
          order.fulfillment.confirmDeadline = '2026-12-27 11:00:00'
        }
        return ok(structuredClone(order.fulfillment), '履约状态已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/fulfillments/exception',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((entry) => entry.fulfillment?.fulfillmentId === payload.fulfillmentId)
        if (!order || !payload.exceptionType || !String(payload.exceptionDesc || '').trim()) {
          return fail(400, '请选择异常类型并填写说明')
        }
        order.fulfillment.exceptions.unshift({
          exceptionId: ++state.sequence,
          exceptionType: payload.exceptionType,
          exceptionDesc: payload.exceptionDesc,
          exceptionStage: [3, 4].includes(order.fulfillment.status) ? order.fulfillment.status : 2,
          status: 1,
          resolutionDesc: null,
          resolvedBy: null,
          resolvedAt: null,
          createdAt: '2026-12-20 11:25:00',
        })
        order.fulfillment.status = 8
        return ok(structuredClone(order.fulfillment), '履约异常已登记')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/fulfillments/exception/resolve',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((entry) =>
          entry.fulfillment?.exceptions?.some((item) => item.exceptionId === payload.exceptionId),
        )
        const exception = order?.fulfillment.exceptions.find((item) => item.exceptionId === payload.exceptionId)
        if (!order || !exception || exception.status !== 1) return fail(409, '异常记录状态已变化')
        if (!String(payload.resolutionDesc || '').trim()) return fail(400, '请填写异常处理说明')
        exception.status = 2
        exception.resolutionDesc = payload.resolutionDesc
        exception.resolvedBy = state.adminProfile.adminId
        exception.resolvedAt = '2026-12-20 11:30:00'
        if (exception.exceptionStage === 4) {
          order.fulfillment.status = 5
          order.status = 7
        } else {
          order.fulfillment.status = 2
        }
        return ok(structuredClone(order.fulfillment), '异常已处理')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/aftersales',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const type = queryValue(url, 'afterSaleType')
        const status = queryValue(url, 'status')
        const rows = state.afterSales.filter((item) => {
          const text = `${item.businessNo}${item.orderNo}${item.productName}${item.username}`.toLowerCase()
          return (
            (!keyword || text.includes(keyword)) &&
            (!type || String(item.afterSaleType) === type) &&
            (!status || String(item.status) === status)
          )
        })
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/aftersales/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const item = state.afterSales.find(
          (entry) => String(entry.afterSaleId) === String(queryValue(url, 'afterSaleId')),
        )
        return item ? ok(structuredClone(item)) : fail(404, '售后记录不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/review',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.afterSales.find((entry) => entry.afterSaleId === payload.afterSaleId)
        if (!item || item.status !== 1) return fail(409, '售后申请状态已变化')
        if (!payload.approved && !String(payload.reviewReason || '').trim()) return fail(400, '拒绝申请必须填写原因')
        const next = payload.approved ? (item.afterSaleType === 1 ? 2 : 7) : 6
        item.status = next
        item.reviewReason = payload.reviewReason || '审核通过'
        item.reviewedBy = state.adminProfile.adminId
        item.reviewedAt = '2026-12-20 11:40:00'
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 1,
          toStatus: next,
          operatorType: 2,
          operatorId: state.adminProfile.adminId,
          changeReason: item.reviewReason,
          createdAt: item.reviewedAt,
        })
        return ok(structuredClone(item), '售后申请已审核')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/receive',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.afterSales.find((entry) => entry.afterSaleId === payload.afterSaleId)
        if (!item || item.status !== 3) return fail(409, '当前状态不可确认收货')
        item.receivedAt = '2026-12-20 11:45:00'
        item.resellable = Boolean(payload.resellable)
        item.status = 4
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 3,
          toStatus: 4,
          operatorType: 2,
          operatorId: state.adminProfile.adminId,
          changeReason: payload.resellable ? '确认收货，可再次销售' : '确认收货，不可再次销售',
          createdAt: item.receivedAt,
        })
        if (payload.resellable) {
          const entry = findSku(state, item.skuId)
          if (entry) {
            const before = entry.sku.onHandQuantity
            entry.sku.onHandQuantity += item.quantity
            entry.sku.availableStock += item.quantity
            syncProductStock(entry.product)
            addInventoryRecord(state, entry.sku, before, entry.sku.onHandQuantity, item.businessNo, 'RETURN')
          }
        }
        return ok(structuredClone(item), '退货已确认收货')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/refund/complete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (payload.idempotencyKey && state.idempotency[payload.idempotencyKey]) {
          return ok(structuredClone(state.idempotency[payload.idempotencyKey]), '退款已完成')
        }
        const item = state.afterSales.find((entry) => entry.afterSaleId === payload.afterSaleId)
        if (!item || item.status !== 4) return fail(409, '当前状态不可完成退款')
        item.status = 5
        item.completedAt = '2026-12-20 11:50:00'
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 4,
          toStatus: 5,
          operatorType: 2,
          operatorId: state.adminProfile.adminId,
          changeReason: '模拟退款完成',
          createdAt: item.completedAt,
        })
        const order = findOrder(state, item.orderId)
        if (order) {
          order.refunds.push({
            refundId: ++state.sequence,
            sourceType: 2,
            sourceBusinessNo: item.businessNo,
            productRefundAmount: item.refundAmount,
            serviceFeeRefundAmount: '0.00',
            refundAmount: item.refundAmount,
            status: 2,
            completedAt: item.completedAt,
          })
        }
        if (payload.idempotencyKey) state.idempotency[payload.idempotencyKey] = structuredClone(item)
        return ok(structuredClone(item), '模拟退款已完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/repair/start',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const item = state.afterSales.find(
          (entry) => String(entry.afterSaleId) === String(queryValue(url, 'afterSaleId')),
        )
        if (!item || item.status !== 7) return fail(409, '当前状态不可开始维修')
        item.status = 8
        item.repairStartedAt = '2026-12-20 11:52:00'
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 7,
          toStatus: 8,
          operatorType: 2,
          operatorId: state.adminProfile.adminId,
          changeReason: '开始维修',
          createdAt: item.repairStartedAt,
        })
        return ok(structuredClone(item), '维修已开始')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/aftersales/repair/finish',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.afterSales.find((entry) => entry.afterSaleId === payload.afterSaleId)
        if (!item || item.status !== 8) return fail(409, '当前状态不可提交维修结果')
        if (!String(payload.repairResult || '').trim()) return fail(400, '请填写维修结果说明')
        item.status = payload.success ? 5 : 9
        item.repairFinishedAt = '2026-12-20 11:55:00'
        item.repairResult = payload.repairResult
        item.completedAt = payload.success ? item.repairFinishedAt : null
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 8,
          toStatus: item.status,
          operatorType: 2,
          operatorId: state.adminProfile.adminId,
          changeReason: payload.success ? '维修成功' : '维修失败',
          createdAt: item.repairFinishedAt,
        })
        return ok(structuredClone(item), '维修结果已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/reviews',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const rating = queryValue(url, 'rating')
        const status = queryValue(url, 'status')
        const hasImages = queryValue(url, 'hasImages')
        const rows = state.reviews.filter(
          (item) =>
            (!keyword ||
              `${item.productName}${item.content}${item.nickname}`.toLowerCase().includes(keyword)) &&
            (!rating || String(item.rating) === rating) &&
            (!status || String(item.status) === status) &&
            (hasImages !== 'true' || item.imageUrls.length > 0),
        )
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/reviews/hide',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.reviews.find((entry) => entry.reviewId === payload.reviewId)
        if (!item) return fail(404, '评价不存在')
        if (!String(payload.hiddenReason || '').trim()) return fail(400, '隐藏评价必须填写原因')
        item.visible = false
        item.status = 2
        item.hiddenReason = payload.hiddenReason
        return ok(structuredClone(item), '评价已隐藏')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/reviews/restore',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.reviews.find((entry) => entry.reviewId === payload.reviewId)
        if (!item) return fail(404, '评价不存在')
        item.visible = true
        item.status = 1
        item.hiddenReason = null
        return ok(structuredClone(item), '评价已恢复')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/careArticles',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const status = queryValue(url, 'status')
        const rows = state.careArticles.filter(
          (item) =>
            (!keyword || item.title.toLowerCase().includes(keyword)) &&
            (!status || String(item.status) === status),
        )
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/careArticles/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const item = state.careArticles.find(
          (entry) => String(entry.articleId) === String(queryValue(url, 'articleId')),
        )
        return item ? ok(structuredClone(item)) : fail(404, '文章不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/careArticles/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        let item = state.careArticles.find((entry) => String(entry.articleId) === String(payload.articleId))
        if (!item) {
          item = { articleId: ++state.sequence, createdAt: '2026-12-20 11:00:00', images: [] }
          state.careArticles.push(item)
        }
        const categories = (payload.categoryIds || []).map((id) => findCategoryLeaf(state, id)).filter(Boolean)
        const materials = state.materials.filter((entry) => payload.materialIds?.map(String).includes(String(entry.itemId)))
        Object.assign(item, {
          title: payload.title,
          coverUrl: payload.coverUrl,
          summaryText: payload.summaryText,
          contentText: payload.contentText,
          sortNo: numberValue(payload.sortNo, 0),
          status: numberValue(payload.status, 1),
          publishAt: payload.publishAt,
          materialIds: materials.map((entry) => entry.itemId),
          materialNames: materials.map((entry) => entry.name),
          categoryIds: categories.map((entry) => entry.categoryId),
          categoryNames: categories.map((entry) => entry.categoryName),
          images: payload.images || item.images || [],
          updatedAt: '2026-12-20 11:00:00',
        })
        return ok(item, '文章已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/careArticles/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.careArticles = state.careArticles.filter(
          (item) => String(item.articleId) !== String(payload.id),
        )
        return ok(null, '文章已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/careArticles/image',
      handle: ({ request }) => uploadFile(request, '文章图片'),
    },
    {
      method: 'GET',
      path: '/api/admin/diagnosisIssues',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const keyword = String(queryValue(url, 'keyword') || '').toLowerCase()
        const rows = state.diagnosisIssues.filter(
          (item) => !keyword || item.issueName.toLowerCase().includes(keyword),
        )
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/diagnosisIssues/detail',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const item = state.diagnosisIssues.find(
          (entry) => String(entry.issueId) === String(queryValue(url, 'issueId')),
        )
        return item ? ok(structuredClone(item)) : fail(404, '诊断问题不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/diagnosisIssues/save',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        let item = state.diagnosisIssues.find((entry) => String(entry.issueId) === String(payload.issueId))
        if (!item) {
          item = { issueId: ++state.sequence, createdAt: '2026-12-20 11:00:00' }
          state.diagnosisIssues.push(item)
        }
        const categories = (payload.categoryIds || []).map((id) => findCategoryLeaf(state, id)).filter(Boolean)
        Object.assign(item, {
          issueName: payload.issueName,
          descriptionText: payload.descriptionText || '',
          sortNo: numberValue(payload.sortNo, 0),
          status: numberValue(payload.status, 1),
          categoryIds: categories.map((entry) => entry.categoryId),
          categoryNames: categories.map((entry) => entry.categoryName),
          steps: (payload.steps || []).map((step, index) => ({
            stepId: step.stepId || ++state.sequence,
            stepTitle: step.stepTitle,
            stepDescription: step.stepDescription,
            imageUrl: step.imageUrl || '',
            sortNo: numberValue(step.sortNo, index + 1),
            status: numberValue(step.status, 1),
          })),
          stepCount: payload.steps?.length || 0,
          updatedAt: '2026-12-20 11:00:00',
        })
        return ok(item, '诊断问题已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/diagnosisIssues/delete',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.diagnosisIssues = state.diagnosisIssues.filter(
          (item) => String(item.issueId) !== String(payload.id),
        )
        return ok(null, '诊断问题已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/diagnosisIssues/image',
      handle: ({ request }) => uploadFile(request, '诊断步骤图片'),
    },
    {
      method: 'GET',
      path: '/api/admin/dashboard',
      handle: ({ state, request }) => requireAdmin(request) || ok(dashboardView(state)),
    },
    {
      method: 'GET',
      path: '/api/admin/analytics',
      handle: ({ state, request, url }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const days = numberValue(queryValue(url, 'days'), 7)
        return ok(analyticsView(state, days))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/settings',
      handle: ({ state, request }) => requireAdmin(request) || ok(structuredClone(state.settings)),
    },
    {
      method: 'POST',
      path: '/api/admin/settings/update',
      handle: async ({ state, request }) => {
        const denied = requireAdmin(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (Number(payload.deliveryFee) < 0) return fail(400, '服务费不能小于 0')
        Object.assign(state.settings, payload, { updatedAt: '2026-12-20 11:00:00' })
        return ok(structuredClone(state.settings), '系统设置已保存')
      },
    },
  ]
}
