const TRACE_ID = 'mock-mens-formalwear-store-admin'
const CAPTCHA_ID = 'demo-captcha'
const CAPTCHA_CODE = 'DEMO'
const MAX_UPLOAD_BYTES = 512 * 1024
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const HOME_POSITION_CODES = new Set([
  'HERO_TITLE',
  'HERO_DESCRIPTION',
  'HERO_IMAGE',
  'MANIFESTO_TITLE',
  'SCENE_TITLE',
  'TAILORING_TITLE',
  'COLLECTION_TITLE',
])

function envelope(data, message = '操作成功') {
  return {
    code: 200,
    success: true,
    message,
    data,
    timestamp: nowText(),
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
      timestamp: nowText(),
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
    .map((value) => value.trim())
    .filter(Boolean)
}

function numberValue(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function id(value) {
  return value === null || value === undefined ? null : String(value)
}

function money(value) {
  return Number(value || 0).toFixed(2)
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function formatDateTime(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(
    date.getHours(),
  )}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

function nowText() {
  return formatDateTime(new Date())
}

function addMinutesText(minutes) {
  return formatDateTime(new Date(Date.now() + minutes * 60 * 1000))
}

function dayText(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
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

function nextId(state, key) {
  const current = Math.max(1, Number(state.sequence?.[key] ?? 1))
  state.sequence[key] = current + 1
  return current
}

function nextBusinessNo(state, prefix) {
  const current = Math.max(1, Number(state.sequence?.business ?? 900000)) + 1
  state.sequence.business = current
  return `${prefix}-MF-${current}`
}

function captchaImage() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="46" viewBox="0 0 132 46"><rect width="132" height="46" rx="6" fill="#1F2937"/><path d="M8 33 L28 11 M42 38 L66 8 M82 34 L104 12 M112 36 L126 18" stroke="#2563EB" stroke-width="1.2" opacity="0.6"/><text x="66" y="31" text-anchor="middle" font-family="monospace" font-size="24" font-weight="700" fill="#FFFFFF" letter-spacing="4">${CAPTCHA_CODE}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(svg)}`
}

function adminToken(admin) {
  return `mock-mf-admin-access-${admin.id}`
}

function currentAdmin(state, request) {
  const authorization = request.headers.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+mock-mf-admin-access-(\d+)$/i)
  if (!match) return null
  return state.adminUsers.find((admin) => String(admin.id) === match[1]) ?? null
}

function adminRoles(state, admin) {
  const roleIds = new Set(
    state.adminUserRoles
      .filter(
        (item) =>
          String(item.adminUserId) === String(admin.id) &&
          Number(item.status) === 1,
      )
      .map((item) => String(item.roleId)),
  )
  return state.roles.filter(
    (role) => roleIds.has(String(role.id)) && Number(role.status) === 1,
  )
}

function adminPageViews(state, admin, roles) {
  const isSuper = roles.some((role) => Boolean(role.isSuper))
  let pageIds
  if (isSuper) {
    pageIds = new Set(
      state.pages
        .filter((page) => Number(page.status) === 1)
        .map((page) => String(page.id)),
    )
  } else {
    const roleIds = new Set(roles.map((role) => String(role.id)))
    pageIds = new Set(
      state.rolePages
        .filter(
          (item) =>
            roleIds.has(String(item.roleId)) && Number(item.status) === 1,
        )
        .map((item) => String(item.pageId)),
    )
  }
  return state.pages
    .filter(
      (page) => Number(page.status) === 1 && pageIds.has(String(page.id)),
    )
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
}

function pageView(page) {
  return {
    id: id(page.id),
    code: page.pageCode,
    name: page.pageName,
    route: page.routePath,
    menuName: page.menuName,
    sortNo: Number(page.sortNo ?? 0),
    superOnly: Boolean(page.superOnly),
  }
}

function adminSession(state, admin) {
  const roles = adminRoles(state, admin)
  const pages = adminPageViews(state, admin, roles)
  return {
    token: adminToken(admin),
    expiresAt: addMinutesText(120),
    userId: id(admin.id),
    displayName: admin.displayName || admin.username,
    roles: roles.map((role) => role.roleName),
    pages: pages.map(pageView),
  }
}

function requireAdmin(state, request) {
  const admin = currentAdmin(state, request)
  if (!admin) return { error: fail(401, '管理员登录已失效') }
  if (Number(admin.status) !== 1) return { error: fail(403, '管理员账号已停用') }
  return { admin, roles: adminRoles(state, admin) }
}

function requirePage(state, request, pageCode, { superOnly = false } = {}) {
  const auth = requireAdmin(state, request)
  if (auth.error) return auth
  const isSuper = auth.roles.some((role) => Boolean(role.isSuper))
  if (superOnly && !isSuper) return { error: fail(403, '仅超级管理员可访问该页面') }
  if (!isSuper) {
    const page = state.pages.find((item) => item.pageCode === pageCode)
    const pages = adminPageViews(state, auth.admin, auth.roles)
    if (!page || !pages.some((item) => String(item.id) === String(page.id))) {
      return { error: fail(403, '无权访问该页面') }
    }
  }
  return auth
}

function dictionaryFind(state, dictType, value) {
  return state.dictionaries.find(
    (item) => item.dictType === dictType && String(item.id) === String(value),
  )
}

function dictionaryReferenced(state, item) {
  const itemId = String(item.id)
  switch (item.dictType) {
    case 'CATEGORY':
      return state.products.some((product) => String(product.categoryId) === itemId)
    case 'FIT':
      return (
        state.products.some((product) => String(product.fitId) === itemId) ||
        state.productSizes.some((size) => String(size.suggestedFitId) === itemId)
      )
    case 'FABRIC':
      return state.products.some((product) => String(product.fabricCategoryId) === itemId)
    case 'SCENE':
      return (
        state.productScenes.some((relation) => String(relation.sceneId) === itemId) ||
        state.contents.some((content) => String(content.sceneId) === itemId) ||
        state.couponTemplates.some((template) => String(template.sceneId) === itemId)
      )
    case 'COLOR_CATEGORY':
      return state.productColors.some((color) => String(color.colorCategoryId) === itemId)
    case 'COURIER':
      return (
        state.logistics.some((logistics) => String(logistics.courierId) === itemId) ||
        state.afterSaleShipments.some((shipment) => String(shipment.courierId) === itemId)
      )
    case 'AFTER_SALE_REASON':
      return state.afterSales.some((afterSale) => String(afterSale.reasonId) === itemId)
    default:
      return false
  }
}

function dictionaryView(state, item) {
  return {
    id: id(item.id),
    businessNo: item.businessNo,
    dictType: item.dictType,
    itemCode: item.itemCode,
    itemName: item.itemName,
    extraText: item.extraText ?? null,
    sortNo: Number(item.sortNo ?? 0),
    status: Number(item.status),
    referenced: dictionaryReferenced(state, item),
  }
}

function activeDictionaries(state, dictType) {
  return state.dictionaries
    .filter(
      (item) =>
        Number(item.status) === 1 && (!dictType || item.dictType === dictType),
    )
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
}

function productActiveSkus(state, productId) {
  return state.skus
    .filter(
      (sku) => String(sku.productId) === String(productId) && Number(sku.status) === 1,
    )
    .sort((a, b) => Number(a.id) - Number(b.id))
}

function productColors(state, productId) {
  return state.productColors
    .filter((color) => String(color.productId) === String(productId))
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
}

function productSizes(state, productId) {
  return state.productSizes
    .filter((size) => String(size.productId) === String(productId))
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
}

function productImagesForColor(state, productId, colorId) {
  return state.productImages
    .filter(
      (image) =>
        String(image.productId) === String(productId) &&
        String(image.colorId) === String(colorId) &&
        Number(image.status) === 1,
    )
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
}

function productMainImage(state, productId) {
  for (const color of productColors(state, productId).filter(
    (item) => Number(item.status) === 1,
  )) {
    const images = productImagesForColor(state, productId, color.id)
    if (images.length) return images[0].imageUrl
  }
  return null
}

function productMinPrice(state, productId) {
  const skus = productActiveSkus(state, productId)
  if (!skus.length) return null
  return Math.min(...skus.map((sku) => Number(sku.salePrice)))
}

function productTotalStock(state, productId) {
  return productActiveSkus(state, productId).reduce(
    (total, sku) => total + Math.max(0, Number(sku.stockQuantity || 0)),
    0,
  )
}

function productSummaryView(state, product) {
  const category = dictionaryFind(state, 'CATEGORY', product.categoryId)
  const fit = dictionaryFind(state, 'FIT', product.fitId)
  const fabric = dictionaryFind(state, 'FABRIC', product.fabricCategoryId)
  const sceneIds = state.productScenes
    .filter(
      (item) =>
        String(item.productId) === String(product.id) && Number(item.status) === 1,
    )
    .map((item) => item.sceneId)
  const colors = productColors(state, product.id).filter(
    (color) => Number(color.status) === 1,
  )
  return {
    id: id(product.id),
    businessNo: product.businessNo,
    name: product.productName,
    subtitle: product.subtitle || '',
    categoryId: id(product.categoryId),
    categoryName: category?.itemName || '',
    fitId: id(product.fitId),
    fitName: fit?.itemName || '',
    fabricCategoryId: id(product.fabricCategoryId),
    fabricName: fabric?.itemName || '',
    sceneNames: sceneIds
      .map((sceneId) => dictionaryFind(state, 'SCENE', sceneId)?.itemName)
      .filter(Boolean),
    minPrice: money(productMinPrice(state, product.id) ?? 0),
    totalStock: productTotalStock(state, product.id),
    skuCount: productActiveSkus(state, product.id).length,
    mainImage: productMainImage(state, product.id),
    colorValues: [...new Set(colors.map((color) => color.colorValue).filter(Boolean))],
    status: Number(product.status),
    updatedAt: product.updatedAt || product.createdAt,
  }
}

function productDetailView(state, product) {
  const category = dictionaryFind(state, 'CATEGORY', product.categoryId)
  const fit = dictionaryFind(state, 'FIT', product.fitId)
  const fabric = dictionaryFind(state, 'FABRIC', product.fabricCategoryId)
  const colors = productColors(state, product.id)
  const sizes = productSizes(state, product.id)
  const skus = state.skus
    .filter((sku) => String(sku.productId) === String(product.id))
    .sort((a, b) => Number(a.id) - Number(b.id))
  const colorMap = new Map(colors.map((color) => [String(color.id), color]))
  const sizeMap = new Map(sizes.map((size) => [String(size.id), size]))
  return {
    id: id(product.id),
    businessNo: product.businessNo,
    name: product.productName,
    subtitle: product.subtitle || '',
    categoryId: id(product.categoryId),
    categoryName: category?.itemName || '',
    fitId: id(product.fitId),
    fitName: fit?.itemName || '',
    fabricCategoryId: id(product.fabricCategoryId),
    fabricName: fabric?.itemName || '',
    fabricComposition: product.fabricComposition || '',
    careInstruction: product.careInstruction || '',
    description: product.description || '',
    status: Number(product.status),
    scenes: state.productScenes
      .filter(
        (item) =>
          String(item.productId) === String(product.id) && Number(item.status) === 1,
      )
      .map((item) => dictionaryFind(state, 'SCENE', item.sceneId))
      .filter(Boolean)
      .map((scene) => ({ id: id(scene.id), name: scene.itemName })),
    colors: colors.map((color) => ({
      id: id(color.id),
      name: color.colorName,
      categoryId: id(color.colorCategoryId),
      value: color.colorValue || '',
      sortNo: Number(color.sortNo ?? 0),
      status: Number(color.status),
      images: productImagesForColor(state, product.id, color.id).map(
        (image) => image.imageUrl,
      ),
    })),
    sizes: sizes.map((size) => ({
      id: id(size.id),
      name: size.sizeName,
      heightMin: size.suggestHeightMin ?? null,
      heightMax: size.suggestHeightMax ?? null,
      weightMin: size.suggestWeightMin ?? null,
      weightMax: size.suggestWeightMax ?? null,
      suggestedFitId: id(size.suggestedFitId),
      sortNo: Number(size.sortNo ?? 0),
      status: Number(size.status),
    })),
    skus: skus.map((sku) => ({
      id: id(sku.id),
      colorId: id(sku.colorId),
      colorName: colorMap.get(String(sku.colorId))?.colorName || '',
      sizeId: id(sku.sizeId),
      sizeName: sizeMap.get(String(sku.sizeId))?.sizeName || '',
      skuCode: sku.skuCode,
      salePrice: money(sku.salePrice),
      stockQuantity: Number(sku.stockQuantity || 0),
      lowStockThreshold: Number(sku.lowStockThreshold ?? 0),
      status: Number(sku.status),
    })),
    measureItems: state.sizeMeasureItems
      .filter(
        (item) =>
          String(item.productId) === String(product.id) && Number(item.status) === 1,
      )
      .sort(
        (a, b) =>
          Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
      )
      .map((item) => ({
        name: item.measureName,
        unit: item.measureUnit || 'cm',
        sortNo: Number(item.sortNo ?? 0),
        values: state.sizeMeasureValues
          .filter(
            (value) =>
              String(value.measureItemId) === String(item.id) &&
              Number(value.status) === 1,
          )
          .map((value) => ({
            sizeId: id(value.sizeId),
            sizeName: sizeMap.get(String(value.sizeId))?.sizeName || '',
            value: String(value.measureValue ?? ''),
          }))
          .filter((value) => value.sizeName),
      })),
  }
}

function inventoryView(state, sku) {
  const product = state.products.find(
    (item) => String(item.id) === String(sku.productId),
  )
  const color = state.productColors.find(
    (item) => String(item.id) === String(sku.colorId),
  )
  const size = state.productSizes.find(
    (item) => String(item.id) === String(sku.sizeId),
  )
  const stock = Number(sku.stockQuantity || 0)
  const threshold = Number(sku.lowStockThreshold || 0)
  const status = stock <= 0 ? '售罄' : stock <= threshold ? '低库存' : '正常'
  return {
    id: id(sku.id),
    skuCode: sku.skuCode,
    productId: id(sku.productId),
    productName: product?.productName || '',
    color: color?.colorName || '',
    size: size?.sizeName || '',
    stock,
    threshold,
    status,
    updatedAt: sku.updatedAt || sku.createdAt,
  }
}

function lowStockList(state) {
  return state.skus
    .filter(
      (sku) =>
        Number(sku.status) === 1 &&
        Number(sku.stockQuantity || 0) <= Number(sku.lowStockThreshold || 0) &&
        state.products.some((product) => String(product.id) === String(sku.productId)),
    )
    .map((sku) => {
      const item = inventoryView(state, sku)
      return {
        label: `${item.productName} / ${item.color} / ${item.size}`,
        count: item.stock,
        amount: '0.00',
      }
    })
    .sort((a, b) => Number(a.count) - Number(b.count))
    .slice(0, 20)
}

function contentProductIds(state, contentId) {
  return state.contentProducts
    .filter(
      (item) =>
        String(item.contentId) === String(contentId) && Number(item.status) === 1,
    )
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
    .map((item) => id(item.productId))
}

function contentActive(content) {
  if (Number(content.status) !== 2) return false
  const now = nowText()
  if (content.startAt && content.startAt > now) return false
  if (content.endAt && content.endAt < now) return false
  return true
}

function contentView(state, content) {
  return {
    id: id(content.id),
    contentNo: content.contentNo,
    contentType: Number(content.contentType),
    title: content.title,
    subtitle: content.subtitle ?? null,
    summary: content.summary ?? null,
    bodyText: content.bodyText ?? null,
    coverUrl: content.coverUrl ?? null,
    positionCode: content.positionCode ?? null,
    sceneId: content.sceneId ? id(content.sceneId) : null,
    sortNo: Number(content.sortNo ?? 0),
    startAt: content.startAt ?? null,
    endAt: content.endAt ?? null,
    publishVersion: Number(content.publishVersion ?? 1),
    status: Number(content.status),
    productIds: contentProductIds(state, content.id),
    readCount: state.announcementReads
      ? state.announcementReads.filter(
          (item) => String(item.contentId) === String(content.id),
        ).length
      : 0,
    createdAt: content.createdAt,
    updatedAt: content.updatedAt,
  }
}

function couponTemplateView(template) {
  return {
    id: id(template.id),
    templateNo: template.templateNo,
    templateName: template.templateName,
    issueType: Number(template.issueType),
    scopeType: Number(template.scopeType),
    categoryId: template.categoryId ? id(template.categoryId) : null,
    sceneId: template.sceneId ? id(template.sceneId) : null,
    thresholdAmount: money(template.thresholdAmount),
    discountAmount: money(template.discountAmount),
    validStart: template.validStart,
    validEnd: template.validEnd,
    totalQuantity: Number(template.totalQuantity || 0),
    claimedQuantity: Number(template.claimedQuantity || 0),
    perUserLimit: Number(template.perUserLimit || 1),
    ruleLocked: Boolean(template.ruleLocked),
    status: Number(template.status),
  }
}

function customerAdminView(state, customer) {
  const orders = state.orders.filter(
    (order) =>
      String(order.customerId) === String(customer.id) &&
      Number(order.paymentStatus) === 2,
  )
  return {
    id: id(customer.id),
    customerNo: customer.businessNo,
    nickname: customer.nickname,
    phone: customer.phone,
    avatarUrl: customer.avatarUrl ?? null,
    gender: Number(customer.gender ?? 3),
    birthday: customer.birthday || null,
    orderCount: orders.length,
    totalPaid: money(
      orders.reduce((total, order) => total + Number(order.payableAmount || 0), 0),
    ),
    status: Number(customer.status),
    registeredAt: customer.createdAt,
  }
}

function orderItemView(item, { detail = false } = {}) {
  const base = {
    id: id(item.id),
    productId: id(item.productId),
    skuId: id(item.skuId),
    productName: item.productName,
    colorName: item.colorName,
    sizeName: item.sizeName,
    image: item.imageUrl,
    unitPrice: money(item.unitPrice),
    quantity: Number(item.quantity),
    paidAmount: money(item.paidAmount),
  }
  if (detail) {
    return {
      ...base,
      baseAmount: money(item.baseAmount),
      discountAmount: money(item.discountAmount),
    }
  }
  return base
}

function orderItemsFor(state, orderId, options = {}) {
  return state.orderItems
    .filter((item) => String(item.orderId) === String(orderId))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((item) => orderItemView(item, options))
}

function orderDetailView(state, order) {
  const customer = state.customers.find(
    (item) => String(item.id) === String(order.customerId),
  )
  const payments = state.payments
    .filter((item) => String(item.orderId) === String(order.id))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((payment) => ({
      id: id(payment.id),
      paymentNo: payment.paymentNo,
      amount: money(payment.amount),
      paymentResult: Number(payment.paymentResult),
      failReason: payment.failReason ?? null,
      paidAt: payment.paidAt ?? null,
    }))
  const logisticsRow = state.logistics.find(
    (item) => String(item.orderId) === String(order.id),
  )
  const logistics = logisticsRow
    ? {
        id: id(logisticsRow.id),
        courierId: id(logisticsRow.courierId),
        courierName:
          dictionaryFind(state, 'COURIER', logisticsRow.courierId)?.itemName || '',
        trackingNo: logisticsRow.trackingNo,
        status: Number(logisticsRow.status),
        shippedAt: logisticsRow.shippedAt ?? null,
        lastEventAt: logisticsRow.lastEventAt ?? null,
      }
    : null
  const logisticsEvents = logisticsRow
    ? state.logisticsEvents
        .filter(
          (event) => String(event.logisticsId) === String(logisticsRow.id),
        )
        .sort(
          (a, b) =>
            String(a.eventAt).localeCompare(String(b.eventAt)) ||
            Number(a.id) - Number(b.id),
        )
        .map((event) => ({
          id: id(event.id),
          eventStatus: Number(event.eventStatus),
          description: event.eventDesc,
          eventAt: event.eventAt,
        }))
    : []
  return {
    id: id(order.id),
    orderNo: order.orderNo,
    customerId: id(order.customerId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    status: Number(order.status),
    paymentStatus: Number(order.paymentStatus),
    productAmount: money(order.productAmount),
    discountAmount: money(order.discountAmount),
    shippingFee: money(order.shippingFee),
    payableAmount: money(order.payableAmount),
    refundedAmount: money(order.refundedAmount),
    receiverName: order.receiverName,
    receiverMobile: order.receiverMobile,
    provinceName: order.provinceName || '',
    cityName: order.cityName || '',
    districtName: order.districtName || '',
    detailAddress: order.detailAddress || '',
    postalCode: order.postalCode ?? null,
    fullAddress: [
      order.provinceName,
      order.cityName,
      order.districtName,
      order.detailAddress,
    ]
      .filter(Boolean)
      .join(' '),
    giftEnabled: Boolean(order.giftEnabled),
    giftPackType: order.giftPackType ?? null,
    giftMessage: order.giftMessage ?? null,
    hidePrice: Boolean(order.hidePrice),
    cancelType: order.cancelType ?? null,
    cancelReason: order.cancelReason ?? null,
    expireAt: order.expireAt ?? null,
    paidAt: order.paidAt ?? null,
    shippedAt: order.shippedAt ?? null,
    completedAt: order.completedAt ?? null,
    canceledAt: order.canceledAt ?? null,
    createdAt: order.createdAt,
    items: orderItemsFor(state, order.id, { detail: true }),
    payments,
    logistics,
    logisticsEvents,
  }
}

function adminOrderSummaryView(state, order) {
  const customer = state.customers.find(
    (item) => String(item.id) === String(order.customerId),
  )
  const logistics = state.logistics.find(
    (item) => String(item.orderId) === String(order.id),
  )
  return {
    id: id(order.id),
    orderNo: order.orderNo,
    customerId: id(order.customerId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    status: Number(order.status),
    paymentStatus: Number(order.paymentStatus),
    payableAmount: money(order.payableAmount),
    receiverName: order.receiverName,
    receiverMobile: order.receiverMobile,
    trackingNo: logistics?.trackingNo ?? null,
    createdAt: order.createdAt,
    items: orderItemsFor(state, order.id),
  }
}

function afterSaleDetailView(state, afterSale) {
  const order = state.orders.find((item) => String(item.id) === String(afterSale.orderId))
  const customer = state.customers.find(
    (item) => String(item.id) === String(afterSale.customerId),
  )
  const reason = state.dictionaries.find(
    (item) => String(item.id) === String(afterSale.reasonId),
  )
  const items = state.afterSaleItems
    .filter((item) => String(item.afterSaleId) === String(afterSale.id))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((item) => {
      const orderItem = state.orderItems.find(
        (entry) => String(entry.id) === String(item.orderItemId),
      )
      const product = orderItem
        ? state.products.find((entry) => String(entry.id) === String(orderItem.productId))
        : null
      return {
        id: id(item.id),
        orderItemId: id(item.orderItemId),
        productId: id(orderItem?.productId ?? product?.id),
        originalSkuId: id(item.originalSkuId),
        targetSkuId: item.targetSkuId ? id(item.targetSkuId) : null,
        productName: orderItem?.productName || product?.productName || '',
        colorName: orderItem?.colorName || '',
        sizeName: orderItem?.sizeName || '',
        image: orderItem?.imageUrl || null,
        quantity: Number(item.quantity),
        refundAmount: money(item.refundAmount),
      }
    })
  return {
    id: id(afterSale.id),
    afterSaleNo: afterSale.afterSaleNo,
    orderId: id(afterSale.orderId),
    orderNo: order?.orderNo || '',
    customerId: id(afterSale.customerId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    afterSaleType: Number(afterSale.afterSaleType),
    reasonName: reason?.itemName || '',
    description: afterSale.description,
    totalRefundAmount: money(afterSale.totalRefundAmount),
    status: Number(afterSale.status),
    reviewOpinion: afterSale.reviewOpinion ?? null,
    appliedAt: afterSale.appliedAt,
    reviewedAt: afterSale.reviewedAt ?? null,
    completedAt: afterSale.completedAt ?? null,
    items,
    images: state.afterSaleImages
      .filter((item) => String(item.afterSaleId) === String(afterSale.id))
      .sort(
        (a, b) =>
          Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
      )
      .map((item) => item.imageUrl),
    events: state.afterSaleEvents
      .filter((item) => String(item.afterSaleId) === String(afterSale.id))
      .sort(
        (a, b) =>
          String(a.eventAt).localeCompare(String(b.eventAt)) ||
          Number(a.id) - Number(b.id),
      )
      .map((event) => ({
        id: id(event.id),
        type: event.eventType,
        description: event.eventDesc,
        visibility: Number(event.visibility),
        eventAt: event.eventAt,
      })),
    shipments: state.afterSaleShipments
      .filter((item) => String(item.afterSaleId) === String(afterSale.id))
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map((shipment) => ({
        id: id(shipment.id),
        direction: Number(shipment.direction),
        courierName:
          dictionaryFind(state, 'COURIER', shipment.courierId)?.itemName || '',
        trackingNo: shipment.trackingNo,
        shippedAt: shipment.shippedAt ?? null,
        receivedAt: shipment.receivedAt ?? null,
        status: Number(shipment.status),
      })),
    refunds: state.refunds
      .filter((item) => String(item.afterSaleId) === String(afterSale.id))
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map((refund) => ({
        id: id(refund.id),
        refundNo: refund.refundNo,
        amount: money(refund.amount),
        refundResult: Number(refund.refundResult),
        failReason: refund.failReason ?? null,
        processedAt: refund.processedAt ?? null,
      })),
  }
}

function afterSaleSummaryView(state, afterSale) {
  const order = state.orders.find((item) => String(item.id) === String(afterSale.orderId))
  const customer = state.customers.find(
    (item) => String(item.id) === String(afterSale.customerId),
  )
  const reason = state.dictionaries.find(
    (item) => String(item.id) === String(afterSale.reasonId),
  )
  return {
    id: id(afterSale.id),
    afterSaleNo: afterSale.afterSaleNo,
    orderNo: order?.orderNo || '',
    customerId: id(afterSale.customerId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    afterSaleType: Number(afterSale.afterSaleType),
    reasonName: reason?.itemName || '',
    totalRefundAmount: money(afterSale.totalRefundAmount),
    status: Number(afterSale.status),
    appliedAt: afterSale.appliedAt,
  }
}

function reviewView(state, review) {
  const orderItem = state.orderItems.find(
    (item) => String(item.id) === String(review.orderItemId),
  )
  const order = orderItem
    ? state.orders.find((item) => String(item.id) === String(orderItem.orderId))
    : null
  const customer = state.customers.find(
    (item) => String(item.id) === String(review.customerId),
  )
  const product = state.products.find(
    (item) => String(item.id) === String(review.reviewedProductId),
  )
  const reply = state.reviewReplies
    .filter((item) => String(item.reviewId) === String(review.id))
    .sort((a, b) => Number(b.id) - Number(a.id))[0]
  const images = state.reviewImages
    .filter((item) => String(item.reviewId) === String(review.id))
    .sort(
      (a, b) =>
        Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id),
    )
    .map((item) => item.imageUrl)
  return {
    id: id(review.id),
    orderItemId: id(review.orderItemId),
    orderId: id(order?.id ?? review.orderId ?? null),
    orderNo: order?.orderNo ?? null,
    productId: id(review.reviewedProductId),
    skuId: id(review.reviewedSkuId),
    productName: orderItem?.productName || product?.productName || '',
    colorName: orderItem?.colorName || '',
    sizeName: orderItem?.sizeName || '',
    image: orderItem?.imageUrl || productMainImage(state, review.reviewedProductId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    rating: Number(review.rating),
    content: review.reviewContent,
    heightCm: review.heightCm ?? null,
    weightKg: review.weightKg ?? null,
    fitFeedback: review.fitFeedback ?? null,
    sizeAdvice: review.sizeAdvice ?? null,
    images,
    adminReply: reply?.replyContent ?? null,
    repliedAt: reply?.repliedAt ?? null,
    createdAt: review.createdAt,
  }
}

function userCouponAdminView(state, coupon) {
  const customer = state.customers.find(
    (item) => String(item.id) === String(coupon.customerId),
  )
  const template = state.couponTemplates.find(
    (item) => String(item.id) === String(coupon.templateId),
  )
  return {
    id: id(coupon.id),
    couponNo: coupon.couponNo,
    customerId: id(coupon.customerId),
    customerName: customer?.nickname || '顾客',
    customerPhone: customer?.phone || '',
    templateName: template?.templateName || '',
    sourceType: Number(coupon.sourceType),
    thresholdAmount: money(coupon.thresholdAmount),
    discountAmount: money(coupon.discountAmount),
    scopeType: Number(coupon.scopeType),
    categoryId: coupon.categoryId ? id(coupon.categoryId) : null,
    sceneId: coupon.sceneId ? id(coupon.sceneId) : null,
    validStart: coupon.validStart,
    validEnd: coupon.validEnd,
    status: Number(coupon.status),
  }
}

function adminUserView(state, admin) {
  const roles = adminRoles(state, admin)
  return {
    id: id(admin.id),
    businessNo: admin.businessNo,
    username: admin.username,
    displayName: admin.displayName,
    avatarUrl: admin.avatarUrl ?? null,
    roleIds: roles.map((role) => id(role.id)),
    roleNames: roles.map((role) => role.roleName),
    status: Number(admin.status),
    lastLoginAt: admin.lastLoginAt ?? null,
    createdAt: admin.createdAt,
  }
}

function roleView(state, role) {
  return {
    id: id(role.id),
    businessNo: role.businessNo,
    roleName: role.roleName,
    roleDesc: role.roleDesc || '',
    superRole: Boolean(role.isSuper),
    status: Number(role.status),
    adminCount: state.adminUserRoles.filter(
      (item) =>
        String(item.roleId) === String(role.id) && Number(item.status) === 1,
    ).length,
    pageCount: state.rolePages.filter(
      (item) =>
        String(item.roleId) === String(role.id) && Number(item.status) === 1,
    ).length,
  }
}

function addStockLog(state, sku, before, after, changeType, reason, bizNo, operatorId) {
  const logId = nextId(state, 'stockLogId')
  state.stockLogs.push({
    id: logId,
    businessNo: nextBusinessNo(state, 'STK'),
    skuId: sku.id,
    changeType,
    changeQuantity: after - before,
    beforeQuantity: before,
    afterQuantity: after,
    bizType: bizNo ? 'AFTER_SALE' : null,
    bizNo: bizNo || null,
    operatorType: 2,
    operatorId,
    changeReason: reason,
    status: 1,
    createdAt: nowText(),
    updatedAt: nowText(),
  })
  return logId
}

function addAfterSaleEvent(state, afterSaleId, type, description, visibility, operatorType, operatorId) {
  const eventId = nextId(state, 'afterSaleEvent')
  state.afterSaleEvents.push({
    id: eventId,
    businessNo: nextBusinessNo(state, 'ASE'),
    afterSaleId,
    eventType: type,
    eventDesc: description,
    visibility,
    operatorType,
    operatorId,
    eventAt: nowText(),
    status: 1,
    createdAt: nowText(),
    updatedAt: nowText(),
  })
  return eventId
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize))
  }
  return btoa(binary)
}

function uploadedFilesFromForm(form) {
  return [...form.values()].filter(
    (value) =>
      value &&
      typeof value === 'object' &&
      typeof value.arrayBuffer === 'function' &&
      typeof value.size === 'number',
  )
}

function parseDateText(value) {
  if (!value) return null
  return new Date(String(value).replace(' ', 'T')).getTime()
}

function withinRange(value, start, end) {
  if (!value) return false
  const text = String(value)
  if (start && text < start) return false
  if (end && text > end) return false
  return true
}

function dateRangeList(startText, endText) {
  const start = new Date(`${String(startText).slice(0, 10)}T00:00:00`)
  const end = new Date(`${String(endText).slice(0, 10)}T00:00:00`)
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return []
  const rows = []
  const cursor = new Date(start)
  let guard = 0
  while (cursor.getTime() <= end.getTime() && guard < 366) {
    rows.push(dayText(cursor))
    cursor.setDate(cursor.getDate() + 1)
    guard += 1
  }
  return rows
}

function dashboardData(state, startText, endText) {
  const paidOrders = state.orders.filter(
    (order) =>
      Number(order.paymentStatus) === 2 &&
      withinRange(order.paidAt, startText, endText),
  )
  const paidOrderIds = new Set(paidOrders.map((order) => String(order.id)))
  const paymentAmount = paidOrders.reduce(
    (total, order) => total + Number(order.payableAmount || 0),
    0,
  )
  const paymentQuantity = state.orderItems
    .filter((item) => paidOrderIds.has(String(item.orderId)))
    .reduce((total, item) => total + Number(item.quantity || 0), 0)
  const successRefunds = state.refunds.filter(
    (refund) =>
      Number(refund.refundResult) === 2 &&
      withinRange(refund.processedAt, startText, endText),
  )
  const refundAmount = successRefunds.reduce(
    (total, refund) => total + Number(refund.amount || 0),
    0,
  )
  const startDate = String(startText).slice(0, 10)
  const endDate = String(endText).slice(0, 10)
  const productVisitCount = state.productVisits
    .filter(
      (visit) =>
        String(visit.statDate) >= startDate && String(visit.statDate) <= endDate,
    )
    .reduce((total, visit) => total + Number(visit.visitCount || 0), 0)

  const trendDates = dateRangeList(startDate, endDate)
  const trend = trendDates.map((statDate) => {
    const dayPayments = paidOrders
      .filter((order) => String(order.paidAt).slice(0, 10) === statDate)
      .reduce((total, order) => total + Number(order.payableAmount || 0), 0)
    const dayRefunds = successRefunds
      .filter((refund) => String(refund.processedAt).slice(0, 10) === statDate)
      .reduce((total, refund) => total + Number(refund.amount || 0), 0)
    return {
      statDate,
      paymentAmount: money(dayPayments),
      refundAmount: money(dayRefunds),
    }
  })

  const orderStatusMap = new Map()
  for (const order of state.orders) {
    const key = String(order.status)
    orderStatusMap.set(key, (orderStatusMap.get(key) || 0) + 1)
  }
  const orderStatuses = [...orderStatusMap.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([label, count]) => ({ label, count: id(count), amount: '0.00' }))

  const productMap = new Map()
  for (const item of state.orderItems) {
    if (!paidOrderIds.has(String(item.orderId))) continue
    const key = String(item.productId)
    const entry = productMap.get(key) || {
      label: item.productName,
      count: 0,
      amount: 0,
    }
    entry.count += Number(item.quantity || 0)
    entry.amount += Number(item.paidAmount || 0)
    productMap.set(key, entry)
  }
  const productRanking = [...productMap.values()]
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
    .slice(0, 10)
    .map((entry) => ({
      label: entry.label,
      count: id(entry.count),
      amount: money(entry.amount),
    }))

  const afterSaleMap = new Map()
  for (const afterSale of state.afterSales) {
    const key = String(afterSale.status)
    afterSaleMap.set(key, (afterSaleMap.get(key) || 0) + 1)
  }
  const afterSaleStatuses = [...afterSaleMap.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([label, count]) => ({ label, count: id(count), amount: '0.00' }))

  const lowStock = lowStockList(state)
  return {
    paymentOrderCount: id(paidOrders.length),
    paymentAmount: money(paymentAmount),
    paymentQuantity: id(paymentQuantity),
    productVisitCount: id(productVisitCount),
    refundAmount: money(refundAmount),
    netReceiptAmount: money(paymentAmount - refundAmount),
    lowStockCount: lowStock.length,
    pendingAfterSaleCount: state.afterSales.filter((item) =>
      [1, 3, 4, 5, 6].includes(Number(item.status)),
    ).length,
    trend,
    orderStatuses,
    productRanking,
    afterSaleStatuses,
    lowStockList: lowStock,
  }
}

function calculatePrice(current, mode, value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  if (mode === 'fixed') return Math.round((Number(current) + numeric) * 100) / 100
  if (mode === 'percent') {
    return Math.round(Number(current) * (1 + numeric / 100) * 100) / 100
  }
  return null
}

function calculateStock(current, mode, value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  if (mode === 'increase') return Number(current) + numeric
  if (mode === 'decrease') return Number(current) - numeric
  if (mode === 'set') return numeric
  return null
}

function skuDisplayName(state, sku) {
  const product = state.products.find(
    (item) => String(item.id) === String(sku.productId),
  )
  const color = state.productColors.find(
    (item) => String(item.id) === String(sku.colorId),
  )
  const size = state.productSizes.find(
    (item) => String(item.id) === String(sku.sizeId),
  )
  return `${product?.productName || '商品'} / ${color?.colorName || '颜色'} / ${size?.sizeName || '尺码'}`
}

export function createAdminHandlers() {
  return [
    {
      method: 'GET',
      path: '/api/admin/auth/captchas',
      handle: () =>
        ok({
          captchaId: CAPTCHA_ID,
          imageBase64: captchaImage(),
          expiresInSeconds: 300,
        }),
    },
    {
      method: 'POST',
      path: '/api/admin/auth/sessions',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        if (
          payload.captchaId !== CAPTCHA_ID ||
          String(payload.captchaCode || '').trim().toUpperCase() !== CAPTCHA_CODE
        ) {
          return fail(400, '图形验证码错误')
        }
        const username = String(payload.account || payload.username || '').trim()
        const admin = state.adminUsers.find((item) => item.username === username)
        if (!admin || admin.password !== payload.password) {
          return fail(400, '用户名或密码错误')
        }
        if (Number(admin.status) !== 1) return fail(403, '管理员账号已停用')
        admin.lastLoginAt = nowText()
        admin.updatedAt = nowText()
        return ok(adminSession(state, admin), '登录成功')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/auth/sessions/renew',
      handle: ({ request, state }) => {
        const auth = requireAdmin(state, request)
        if (auth.error) return auth.error
        return ok({ token: adminToken(auth.admin), expiresAt: addMinutesText(120) })
      },
    },
    {
      method: 'POST',
      path: '/api/admin/auth/sessions/logout',
      handle: () => ok(null, '已退出登录'),
    },
    {
      method: 'GET',
      path: '/api/admin/workbench',
      handle: ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P2')
        if (auth.error) return auth.error
        const now = new Date()
        const start = new Date(now)
        start.setDate(start.getDate() - 6)
        start.setHours(0, 0, 0, 0)
        const metrics = dashboardData(state, formatDateTime(start), nowText())
        const pendingShipmentOrders = state.orders
          .filter(
            (order) =>
              Number(order.status) === 2 && Number(order.paymentStatus) === 2,
          )
          .sort(
            (a, b) =>
              String(a.paidAt || a.createdAt).localeCompare(
                String(b.paidAt || b.createdAt),
              ) || Number(a.id) - Number(b.id),
          )
          .slice(0, 10)
          .map((order) => {
            const customer = state.customers.find(
              (item) => String(item.id) === String(order.customerId),
            )
            return {
              id: id(order.id),
              orderNo: order.orderNo,
              customerName: customer?.nickname || order.receiverName,
              payableAmount: money(order.payableAmount),
              createdAt: order.createdAt,
            }
          })
        const activeAnnouncementCount = state.contents.filter(
          (content) =>
            Number(content.contentType) === 4 && contentActive(content),
        ).length
        return ok({
          pendingShipmentCount: pendingShipmentOrders.length,
          pendingAfterSaleCount: metrics.pendingAfterSaleCount,
          lowStockCount: metrics.lowStockCount,
          activeAnnouncementCount,
          pendingOrders: pendingShipmentOrders,
          lowStockList: metrics.lowStockList,
          trend: metrics.trend,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/admin/dashboard',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P3')
        if (auth.error) return auth.error
        const startTime = queryValue(url, 'startTime')
        const endTime = queryValue(url, 'endTime')
        const pattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
        if (!startTime || !endTime || !pattern.test(startTime) || !pattern.test(endTime)) {
          return fail(400, '时间范围不正确')
        }
        if (startTime > endTime) return fail(400, '时间范围不正确')
        return ok(dashboardData(state, startTime, endTime))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/dictionaries',
      handle: ({ request, state, url }) => {
        const auth = requireAdmin(state, request)
        if (auth.error) return auth.error
        const dictType = queryValue(url, 'dictType')
        const rows = state.dictionaries
          .filter((item) => !dictType || item.dictType === dictType)
          .sort(
            (a, b) =>
              String(a.dictType).localeCompare(String(b.dictType)) ||
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
          .map((item) => dictionaryView(state, item))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/dictionaries',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P10')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const dictType = String(payload.dictType || '').trim()
        const itemCode = String(payload.itemCode || '').trim()
        const itemName = String(payload.itemName || '').trim()
        if (!dictType) return fail(400, '请选择字典类型')
        if (!itemCode) return fail(400, '请输入字典编码')
        if (!itemName) return fail(400, '请输入字典名称')
        if (itemCode.length > 64) return fail(400, '字典编码过长')
        if (itemName.length > 128) return fail(400, '字典名称过长')
        if (payload.extraText && String(payload.extraText).length > 255) {
          return fail(400, '扩展值过长')
        }
        const editing = payload.id
          ? state.dictionaries.find((item) => String(item.id) === String(payload.id))
          : null
        if (payload.id && !editing) return fail(404, '字典项不存在')
        const duplicate = state.dictionaries.find(
          (item) =>
            item.dictType === dictType &&
            item.itemCode === itemCode &&
            String(item.id) !== String(payload.id ?? ''),
        )
        if (duplicate) return fail(409, '同一字典类型下的编码已存在')
        const now = nowText()
        let item = editing
        if (!item) {
          item = {
            id: nextId(state, 'dictionary'),
            businessNo: nextBusinessNo(state, 'DICT'),
            dictType,
            itemCode,
            itemName,
            extraText: null,
            sortNo: 1,
            status: 1,
            createdAt: now,
            updatedAt: now,
          }
          state.dictionaries.push(item)
        }
        Object.assign(item, {
          dictType,
          itemCode,
          itemName,
          extraText: payload.extraText || null,
          sortNo: Number(payload.sortNo ?? 1),
          status: Number(payload.status ?? 1),
          updatedAt: now,
        })
        return ok(dictionaryView(state, item), '字典项已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/dictionaries/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P10')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const item = state.dictionaries.find(
          (entry) => String(entry.id) === String(payload.id),
        )
        if (!item) return fail(404, '字典项不存在')
        if (![1, 2].includes(Number(payload.status))) return fail(400, '字典状态不正确')
        item.status = Number(payload.status)
        item.updatedAt = nowText()
        return ok(null, '字典状态已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/dictionaries/delete',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P10')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const index = state.dictionaries.findIndex(
          (entry) => String(entry.id) === String(payload.id),
        )
        if (index < 0) return fail(404, '字典项不存在')
        if (dictionaryReferenced(state, state.dictionaries[index])) {
          return fail(409, '该字典项已被业务数据引用，无法删除')
        }
        state.dictionaries.splice(index, 1)
        return ok(null, '字典项已删除')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P9')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status') || ''
        const rows = state.skus
          .filter((sku) => Number(sku.status) === 1)
          .map((sku) => inventoryView(state, sku))
          .filter((item) => {
            if (!keyword) return true
            return `${item.skuCode} ${item.productName} ${item.color} ${item.size}`
              .toLocaleLowerCase('zh-CN')
              .includes(keyword)
          })
          .filter((item) => {
            if (!status) return true
            if (status === 'normal' || status === '正常') return item.status === '正常'
            if (status === 'low' || status === '低库存') return item.status === '低库存'
            if (status === 'soldOut' || status === '售罄') return item.status === '售罄'
            return true
          })
          .sort((a, b) => Number(a.id) - Number(b.id))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/inventory/adjust',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P9')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const sku = state.skus.find((item) => String(item.id) === String(payload.skuId))
        if (!sku) return fail(404, 'SKU 不存在')
        const mode = String(payload.mode || '')
        const quantity = Number(payload.quantity)
        const reason = String(payload.reason || '').trim()
        if (!['increase', 'decrease', 'set'].includes(mode)) {
          return fail(400, '库存调整方式不正确')
        }
        if (!Number.isInteger(quantity) || quantity < 0) {
          return fail(400, '请输入正确的调整数量')
        }
        if (!reason) return fail(400, '请填写库存调整原因')
        const before = Number(sku.stockQuantity || 0)
        const after =
          mode === 'increase' ? before + quantity : mode === 'decrease' ? before - quantity : quantity
        if (after < 0) return fail(409, '调整后库存不能小于 0')
        sku.stockQuantity = after
        sku.updatedAt = nowText()
        const changeType = mode === 'increase' ? 2 : mode === 'decrease' ? 3 : 4
        addStockLog(state, sku, before, after, changeType, reason, null, auth.admin.id)
        return ok(inventoryView(state, sku), '库存已调整并生成流水')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/inventory/logs',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P9')
        if (auth.error) return auth.error
        const skuId = queryValue(url, 'skuId')
        const rows = state.stockLogs
          .filter((log) => !skuId || String(log.skuId) === String(skuId))
          .sort(
            (a, b) =>
              String(b.createdAt).localeCompare(String(a.createdAt)) ||
              Number(b.id) - Number(a.id),
          )
          .map((log) => ({
            id: id(log.id),
            changeType: Number(log.changeType),
            changeQuantity: Number(log.changeQuantity),
            beforeQuantity: Number(log.beforeQuantity),
            afterQuantity: Number(log.afterQuantity),
            operatorType: Number(log.operatorType ?? 3),
            operatorId: id(log.operatorId),
            changeReason: log.changeReason || '',
            createdAt: log.createdAt,
          }))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const categoryId = queryValue(url, 'categoryId') || queryValue(url, 'category')
        const status = queryValue(url, 'status')
        const rows = state.products
          .filter((product) => {
            if (
              keyword &&
              !`${product.productName} ${product.subtitle || ''} ${product.businessNo}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)
            ) {
              return false
            }
            if (categoryId && String(product.categoryId) !== String(categoryId)) {
              return false
            }
            if (status !== null && status !== '' && Number(product.status) !== Number(status)) {
              return false
            }
            return true
          })
          .sort(
            (a, b) =>
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
          .map((product) => productSummaryView(state, product))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/products/:productId',
      handle: ({ request, state, params }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const product = state.products.find(
          (item) => String(item.id) === String(params.productId),
        )
        if (!product) return fail(404, '商品不存在')
        return ok(productDetailView(state, product))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const name = String(payload.name || '').trim()
        if (!name) return fail(400, '请输入商品名称')
        if (name.length > 128) return fail(400, '商品名称过长')
        if (String(payload.subtitle || '').length > 255) return fail(400, '商品副标题过长')
        const category = dictionaryFind(state, 'CATEGORY', payload.categoryId)
        if (!category || Number(category.status) !== 1) return fail(400, '请选择有效主分类')
        const fit = dictionaryFind(state, 'FIT', payload.fitId)
        if (!fit || Number(fit.status) !== 1) return fail(400, '请选择有效版型')
        const fabric = dictionaryFind(state, 'FABRIC', payload.fabricCategoryId)
        if (!fabric || Number(fabric.status) !== 1) return fail(400, '请选择有效面料类别')
        const fabricComposition = String(payload.fabricComposition || '').trim()
        if (!fabricComposition) return fail(400, '请输入面料成分')
        if (fabricComposition.length > 255) return fail(400, '面料成分过长')
        const colorsInput = Array.isArray(payload.colors) ? payload.colors : []
        const sizesInput = Array.isArray(payload.sizes) ? payload.sizes : []
        const skusInput = Array.isArray(payload.skus) ? payload.skus : []
        if (!colorsInput.length) return fail(400, '请至少配置一个商品颜色')
        if (!sizesInput.length) return fail(400, '请至少配置一个商品尺码')
        if (!skusInput.length) return fail(400, '请至少配置一个 SKU')
        for (const color of colorsInput) {
          if (!String(color.name || '').trim()) return fail(400, '请输入颜色名称')
          const colorCategory = dictionaryFind(state, 'COLOR_CATEGORY', color.categoryId)
          if (!colorCategory || Number(colorCategory.status) !== 1) {
            return fail(400, '请选择有效颜色类别')
          }
        }
        for (const size of sizesInput) {
          if (!String(size.name || '').trim()) return fail(400, '请输入尺码名称')
        }
        const names = colorsInput.map((color) => String(color.name).trim())
        if (new Set(names).size !== names.length) return fail(400, '商品颜色名称不能重复')
        const sizeNames = sizesInput.map((size) => String(size.name).trim())
        if (new Set(sizeNames).size !== sizeNames.length) return fail(400, '商品尺码名称不能重复')
        for (const sku of skusInput) {
          if (!String(sku.skuCode || '').trim()) return fail(400, '请输入 SKU 编码')
          if (!names.includes(String(sku.colorName || '').trim())) {
            return fail(400, 'SKU 引用的颜色不存在')
          }
          if (!sizeNames.includes(String(sku.sizeName || '').trim())) {
            return fail(400, 'SKU 引用的尺码不存在')
          }
          const price = Number(sku.salePrice)
          if (!Number.isFinite(price) || price <= 0) return fail(400, 'SKU 售价必须大于 0')
          if (Number(sku.status ?? 1) === 1) {
            const duplicate = state.skus.find(
              (entry) =>
                entry.skuCode === String(sku.skuCode).trim() &&
                String(entry.id) !== String(sku.id ?? ''),
            )
            if (duplicate) return fail(409, `SKU 编码“${sku.skuCode}”已存在`)
          }
        }
        const sceneIds = Array.isArray(payload.sceneIds) ? payload.sceneIds : []
        for (const sceneId of sceneIds) {
          const scene = dictionaryFind(state, 'SCENE', sceneId)
          if (!scene || Number(scene.status) !== 1) return fail(400, '商品场景无效')
        }
        const now = nowText()
        let product = payload.id
          ? state.products.find((item) => String(item.id) === String(payload.id))
          : null
        if (payload.id && !product) return fail(404, '商品不存在')
        if (!product) {
          product = {
            id: nextId(state, 'product'),
            businessNo: nextBusinessNo(state, 'P'),
            listedAt: null,
            createdAt: now,
            updatedAt: now,
          }
          state.products.push(product)
        }
        Object.assign(product, {
          productName: name,
          subtitle: String(payload.subtitle || '').trim(),
          categoryId: Number(payload.categoryId),
          fitId: Number(payload.fitId),
          fabricCategoryId: Number(payload.fabricCategoryId),
          fabricComposition,
          careInstruction: String(payload.careInstruction || '').trim(),
          description: String(payload.description || '').trim(),
          status: Number(payload.status ?? 1),
          sortNo: Number(payload.sortNo ?? 0),
          updatedAt: now,
          listedAt:
            Number(payload.status ?? 1) === 2
              ? product.listedAt || now
              : product.listedAt || null,
        })

        state.productScenes = state.productScenes.filter(
          (item) => String(item.productId) !== String(product.id),
        )
        for (const sceneId of [...new Set(sceneIds.map(String))]) {
          state.productScenes.push({
            id: nextId(state, 'productScene'),
            businessNo: nextBusinessNo(state, 'PSC'),
            productId: product.id,
            sceneId: Number(sceneId),
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        }

        const existingColors = state.productColors.filter(
          (item) => String(item.productId) === String(product.id),
        )
        const colorIdByName = new Map()
        const keptColorIds = new Set()
        for (const [index, input] of colorsInput.entries()) {
          let color = input.id
            ? existingColors.find((item) => String(item.id) === String(input.id))
            : existingColors.find(
                (item) => String(item.colorName) === String(input.name).trim(),
              )
          if (!color) {
            color = {
              id: nextId(state, 'color'),
              businessNo: nextBusinessNo(state, 'PC'),
              productId: product.id,
              createdAt: now,
            }
            state.productColors.push(color)
          }
          Object.assign(color, {
            colorName: String(input.name).trim(),
            colorCategoryId: Number(input.categoryId),
            colorValue: String(input.value || '').trim() || null,
            sortNo: Number(input.sortNo ?? index + 1),
            status: Number(input.status ?? 1),
            updatedAt: now,
          })
          colorIdByName.set(color.colorName, color.id)
          keptColorIds.add(String(color.id))
          if (Array.isArray(input.imageUrls)) {
            state.productImages = state.productImages.filter(
              (image) =>
                !(
                  String(image.productId) === String(product.id) &&
                  String(image.colorId) === String(color.id)
                ),
            )
            input.imageUrls.forEach((url, imageIndex) => {
              state.productImages.push({
                id: nextId(state, 'productImage'),
                businessNo: nextBusinessNo(state, 'PI'),
                productId: product.id,
                colorId: color.id,
                imageUrl: String(url),
                imageType: imageIndex === 0 ? 1 : 2,
                sortNo: imageIndex,
                status: 1,
                createdAt: now,
                updatedAt: now,
              })
            })
          }
        }
        for (const color of existingColors) {
          if (!keptColorIds.has(String(color.id))) {
            color.status = 2
            color.updatedAt = now
          }
        }

        const existingSizes = state.productSizes.filter(
          (item) => String(item.productId) === String(product.id),
        )
        const sizeIdByName = new Map()
        const keptSizeIds = new Set()
        for (const [index, input] of sizesInput.entries()) {
          let size = input.id
            ? existingSizes.find((item) => String(item.id) === String(input.id))
            : existingSizes.find(
                (item) => String(item.sizeName) === String(input.name).trim(),
              )
          if (!size) {
            size = {
              id: nextId(state, 'size'),
              businessNo: nextBusinessNo(state, 'PS'),
              productId: product.id,
              createdAt: now,
            }
            state.productSizes.push(size)
          }
          Object.assign(size, {
            sizeName: String(input.name).trim(),
            suggestHeightMin: input.heightMin ?? null,
            suggestHeightMax: input.heightMax ?? null,
            suggestWeightMin: input.weightMin ?? null,
            suggestWeightMax: input.weightMax ?? null,
            suggestedFitId: Number(input.suggestedFitId ?? payload.fitId),
            sortNo: Number(input.sortNo ?? index + 1),
            status: Number(input.status ?? 1),
            updatedAt: now,
          })
          sizeIdByName.set(size.sizeName, size.id)
          keptSizeIds.add(String(size.id))
        }
        for (const size of existingSizes) {
          if (!keptSizeIds.has(String(size.id))) {
            size.status = 2
            size.updatedAt = now
          }
        }

        const existingSkus = state.skus.filter(
          (item) => String(item.productId) === String(product.id),
        )
        const keptSkuIds = new Set()
        for (const input of skusInput) {
          let sku = input.id
            ? existingSkus.find((item) => String(item.id) === String(input.id))
            : null
          const colorId = input.colorId
            ? Number(input.colorId)
            : colorIdByName.get(String(input.colorName).trim())
          const sizeId = input.sizeId
            ? Number(input.sizeId)
            : sizeIdByName.get(String(input.sizeName).trim())
          const stockQuantity = Math.max(0, Number(input.stockQuantity ?? 0))
          if (!sku) {
            sku = {
              id: nextId(state, 'sku'),
              businessNo: nextBusinessNo(state, 'SKU'),
              productId: product.id,
              createdAt: now,
            }
            state.skus.push(sku)
            addStockLog(
              state,
              sku,
              0,
              stockQuantity,
              4,
              '新增商品初始库存',
              null,
              auth.admin.id,
            )
          } else {
            const before = Number(sku.stockQuantity || 0)
            if (before !== stockQuantity) {
              addStockLog(
                state,
                sku,
                before,
                stockQuantity,
                4,
                '商品编辑调整库存',
                null,
                auth.admin.id,
              )
            }
          }
          Object.assign(sku, {
            productId: product.id,
            colorId,
            sizeId,
            skuCode: String(input.skuCode).trim(),
            salePrice: Number(input.salePrice),
            stockQuantity,
            lowStockThreshold: Math.max(0, Number(input.lowStockThreshold ?? 5)),
            status: Number(input.status ?? 1),
            updatedAt: now,
          })
          keptSkuIds.add(String(sku.id))
        }
        for (const sku of existingSkus) {
          if (!keptSkuIds.has(String(sku.id))) {
            sku.status = 2
            sku.updatedAt = now
          }
        }

        const measureInputs = Array.isArray(payload.measureItems)
          ? payload.measureItems
          : []
        const existingMeasures = state.sizeMeasureItems.filter(
          (item) => String(item.productId) === String(product.id),
        )
        const keptMeasureIds = new Set()
        for (const [index, input] of measureInputs.entries()) {
          const measureName = String(input.name || '').trim()
          const values = Array.isArray(input.values) ? input.values : []
          if (!measureName || !values.length) continue
          let measure = existingMeasures.find((item) => item.measureName === measureName)
          if (!measure) {
            measure = {
              id: nextId(state, 'measureItem'),
              businessNo: nextBusinessNo(state, 'SMI'),
              productId: product.id,
              createdAt: now,
            }
            state.sizeMeasureItems.push(measure)
          }
          Object.assign(measure, {
            measureName,
            measureUnit: String(input.unit || 'cm'),
            sortNo: Number(input.sortNo ?? index + 1),
            status: 1,
            updatedAt: now,
          })
          keptMeasureIds.add(String(measure.id))
          state.sizeMeasureValues = state.sizeMeasureValues.filter(
            (value) => String(value.measureItemId) !== String(measure.id),
          )
          for (const valueInput of values) {
            const sizeId = sizeIdByName.get(String(valueInput.sizeName))
            if (!sizeId) continue
            state.sizeMeasureValues.push({
              id: nextId(state, 'measureValue'),
              businessNo: nextBusinessNo(state, 'SMV'),
              measureItemId: measure.id,
              sizeId,
              measureValue: String(valueInput.value ?? ''),
              status: 1,
              createdAt: now,
              updatedAt: now,
            })
          }
        }
        for (const measure of existingMeasures) {
          if (!keptMeasureIds.has(String(measure.id))) {
            measure.status = 2
            measure.updatedAt = now
          }
        }

        return ok(productDetailView(state, product), '商品已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const productIds = Array.isArray(payload.productIds) ? payload.productIds : []
        const status = Number(payload.status)
        if (!productIds.length) return fail(400, '请选择商品')
        if (![1, 2, 3].includes(status)) return fail(400, '商品状态不正确')
        const now = nowText()
        const results = productIds.map((productId) => {
          const product = state.products.find(
            (item) => String(item.id) === String(productId),
          )
          if (!product) {
            return {
              id: id(productId),
              businessNo: '',
              name: '',
              success: false,
              reason: '商品不存在',
            }
          }
          product.status = status
          if (status === 2 && !product.listedAt) product.listedAt = now
          product.updatedAt = now
          return {
            id: id(product.id),
            businessNo: product.businessNo,
            name: product.productName,
            success: true,
            reason: '状态已更新',
          }
        })
        return ok(results, '批量状态更新完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/prices',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const productIds = Array.isArray(payload.productIds) ? payload.productIds : []
        if (!productIds.length) return fail(400, '请选择商品')
        if (!['fixed', 'percent'].includes(String(payload.priceMode))) {
          return fail(400, '调价方式不正确')
        }
        if (payload.priceValue === null || payload.priceValue === undefined) {
          return fail(400, '请输入调价数值')
        }
        const results = productIds.map((productId) => {
          const product = state.products.find(
            (item) => String(item.id) === String(productId),
          )
          if (!product) {
            return {
              id: id(productId),
              businessNo: '',
              name: '',
              success: false,
              reason: '商品不存在',
            }
          }
          const skus = productActiveSkus(state, product.id)
          const changes = skus.map((sku) => ({
            sku,
            next: calculatePrice(sku.salePrice, payload.priceMode, payload.priceValue),
          }))
          if (changes.some((entry) => entry.next === null || entry.next < 0.01)) {
            return {
              id: id(product.id),
              businessNo: product.businessNo,
              name: product.productName,
              success: false,
              reason: '存在调整后低于 0.01 元的 SKU',
            }
          }
          const now = nowText()
          for (const entry of changes) {
            entry.sku.salePrice = entry.next
            entry.sku.updatedAt = now
          }
          return {
            id: id(product.id),
            businessNo: product.businessNo,
            name: product.productName,
            success: true,
            reason: '调价完成',
          }
        })
        return ok(results, '批量调价完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/stocks',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const productIds = Array.isArray(payload.productIds) ? payload.productIds : []
        const reason = String(payload.reason || '').trim()
        if (!productIds.length) return fail(400, '请选择商品')
        if (!reason) return fail(400, '请填写批量库存调整原因')
        if (!['increase', 'decrease', 'set'].includes(String(payload.stockMode))) {
          return fail(400, '库存调整方式不正确')
        }
        const results = productIds.map((productId) => {
          const product = state.products.find(
            (item) => String(item.id) === String(productId),
          )
          if (!product) {
            return {
              id: id(productId),
              businessNo: '',
              name: '',
              success: false,
              reason: '商品不存在',
            }
          }
          const skus = productActiveSkus(state, product.id)
          const changes = skus.map((sku) => ({
            sku,
            before: Number(sku.stockQuantity || 0),
            after: calculateStock(
              sku.stockQuantity,
              payload.stockMode,
              payload.stockValue ?? 0,
            ),
          }))
          if (changes.some((entry) => entry.after === null || entry.after < 0)) {
            return {
              id: id(product.id),
              businessNo: product.businessNo,
              name: product.productName,
              success: false,
              reason: '调整后库存不能小于 0',
            }
          }
          const now = nowText()
          for (const entry of changes) {
            entry.sku.stockQuantity = entry.after
            entry.sku.updatedAt = now
            addStockLog(
              state,
              entry.sku,
              entry.before,
              entry.after,
              4,
              reason,
              null,
              auth.admin.id,
            )
          }
          return {
            id: id(product.id),
            businessNo: product.businessNo,
            name: product.productName,
            success: true,
            reason: '库存调整完成',
          }
        })
        return ok(results, '批量库存调整完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/prices/skus',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const skuIds = Array.isArray(payload.skuIds) ? payload.skuIds : []
        if (!skuIds.length) return fail(400, '请选择 SKU')
        if (!['fixed', 'percent'].includes(String(payload.priceMode))) {
          return fail(400, '调价方式不正确')
        }
        if (payload.priceValue === null || payload.priceValue === undefined) {
          return fail(400, '请输入调价数值')
        }
        const results = skuIds.map((skuId) => {
          const sku = state.skus.find((item) => String(item.id) === String(skuId))
          if (!sku) {
            return {
              id: id(skuId),
              businessNo: '',
              name: '',
              success: false,
              reason: 'SKU 不存在',
            }
          }
          const next = calculatePrice(sku.salePrice, payload.priceMode, payload.priceValue)
          if (next === null || next < 0.01) {
            return {
              id: id(sku.id),
              businessNo: sku.skuCode,
              name: skuDisplayName(state, sku),
              success: false,
              reason: '调整后价格不能低于 0.01 元',
            }
          }
          sku.salePrice = next
          sku.updatedAt = nowText()
          return {
            id: id(sku.id),
            businessNo: sku.skuCode,
            name: skuDisplayName(state, sku),
            success: true,
            reason: '调价完成',
          }
        })
        return ok(results, 'SKU 批量调价完成')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/products/stocks/skus',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P7')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const skuIds = Array.isArray(payload.skuIds) ? payload.skuIds : []
        const reason = String(payload.reason || '').trim()
        if (!skuIds.length) return fail(400, '请选择 SKU')
        if (!reason) return fail(400, '请填写批量库存调整原因')
        if (!['increase', 'decrease', 'set'].includes(String(payload.stockMode))) {
          return fail(400, '库存调整方式不正确')
        }
        const results = skuIds.map((skuId) => {
          const sku = state.skus.find((item) => String(item.id) === String(skuId))
          if (!sku) {
            return {
              id: id(skuId),
              businessNo: '',
              name: '',
              success: false,
              reason: 'SKU 不存在',
            }
          }
          const before = Number(sku.stockQuantity || 0)
          const after = calculateStock(before, payload.stockMode, payload.stockValue ?? 0)
          if (after === null || after < 0) {
            return {
              id: id(sku.id),
              businessNo: sku.skuCode,
              name: skuDisplayName(state, sku),
              success: false,
              reason: '调整后库存不能小于 0',
            }
          }
          sku.stockQuantity = after
          sku.updatedAt = nowText()
          addStockLog(state, sku, before, after, 4, reason, null, auth.admin.id)
          return {
            id: id(sku.id),
            businessNo: sku.skuCode,
            name: skuDisplayName(state, sku),
            success: true,
            reason: '库存调整完成',
          }
        })
        return ok(results, 'SKU 批量库存调整完成')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/orders',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P11')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const paymentStatus = queryValue(url, 'paymentStatus')
        const trackingNo = (queryValue(url, 'trackingNo') || '').trim().toLocaleLowerCase()
        const startTime = queryValue(url, 'startTime')
        const endTime = queryValue(url, 'endTime')
        const rows = state.orders
          .filter((order) => {
            if (status !== null && status !== '' && Number(order.status) !== Number(status)) {
              return false
            }
            if (
              paymentStatus !== null &&
              paymentStatus !== '' &&
              Number(order.paymentStatus) !== Number(paymentStatus)
            ) {
              return false
            }
            if (startTime && !withinRange(order.createdAt, startTime, null)) return false
            if (endTime && !withinRange(order.createdAt, null, endTime)) return false
            const logistics = state.logistics.find(
              (item) => String(item.orderId) === String(order.id),
            )
            if (
              trackingNo &&
              !String(logistics?.trackingNo || '')
                .toLocaleLowerCase()
                .includes(trackingNo)
            ) {
              return false
            }
            if (!keyword) return true
            const customer = state.customers.find(
              (item) => String(item.id) === String(order.customerId),
            )
            const items = state.orderItems
              .filter((item) => String(item.orderId) === String(order.id))
              .map((item) => item.productName)
              .join(' ')
            return `${order.orderNo} ${customer?.nickname || ''} ${customer?.phone || ''} ${
              order.receiverName
            } ${order.receiverMobile} ${items}`
              .toLocaleLowerCase('zh-CN')
              .includes(keyword)
          })
          .sort(
            (a, b) =>
              String(b.createdAt).localeCompare(String(a.createdAt)) ||
              Number(b.id) - Number(a.id),
          )
        const result = paged(rows, url, 10)
        result.content = result.content.map((order) =>
          adminOrderSummaryView(state, order),
        )
        return ok(result)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/orders/:orderId',
      handle: ({ request, state, params }) => {
        const auth = requirePage(state, request, 'B-P11')
        if (auth.error) return auth.error
        const order = state.orders.find(
          (item) => String(item.id) === String(params.orderId),
        )
        if (!order) return fail(404, '订单不存在')
        return ok(orderDetailView(state, order))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/ship',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P11')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) => String(item.id) === String(payload.orderId),
        )
        if (!order) return fail(404, '订单不存在')
        if (Number(order.status) !== 2 || Number(order.paymentStatus) !== 2) {
          return fail(409, '当前订单不可发货')
        }
        if (state.logistics.some((item) => String(item.orderId) === String(order.id))) {
          return fail(409, '订单已存在物流记录')
        }
        const courier = dictionaryFind(state, 'COURIER', payload.courierId)
        if (!courier || Number(courier.status) !== 1) return fail(400, '请选择有效快递公司')
        const trackingNo = String(payload.trackingNo || '').trim()
        if (!trackingNo) return fail(400, '请输入运单号')
        if (trackingNo.length > 64) return fail(400, '运单号过长')
        const now = nowText()
        const logisticsId = nextId(state, 'logistics')
        state.logistics.push({
          id: logisticsId,
          businessNo: nextBusinessNo(state, 'LOG'),
          shipmentNo: nextBusinessNo(state, 'SHIP'),
          orderId: order.id,
          courierId: courier.id,
          trackingNo,
          status: 1,
          shippedBy: auth.admin.id,
          shippedAt: now,
          lastEventAt: now,
          createdAt: now,
          updatedAt: now,
        })
        order.status = 3
        order.shippedAt = now
        order.updatedAt = now
        state.logisticsEvents.push({
          id: nextId(state, 'logisticsEvent'),
          businessNo: nextBusinessNo(state, 'LOGE'),
          logisticsId,
          eventStatus: 1,
          eventDesc: `${courier.itemName} 已揽收，运单号 ${trackingNo}`,
          eventAt: now,
          operatorType: 2,
          operatorId: auth.admin.id,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        return ok(orderDetailView(state, order), '发货成功')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/logistics/advance',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P11')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) => String(item.id) === String(payload.orderId),
        )
        if (!order) return fail(404, '订单不存在')
        if (Number(order.status) !== 3) return fail(409, '当前订单不可推进物流')
        const logistics = state.logistics.find(
          (item) => String(item.orderId) === String(order.id),
        )
        if (!logistics) return fail(409, '订单尚未生成物流记录')
        if (Number(logistics.status) >= 3) return fail(409, '管理员最多推进到派送中')
        const nextStatus = Number(logistics.status) + 1
        const defaultText =
          nextStatus === 2
            ? '包裹已从分拨中心发出，正在运输中'
            : '包裹已到达派送网点，正在派送中'
        const description = String(payload.eventDesc || '').trim() || defaultText
        const now = nowText()
        logistics.status = nextStatus
        logistics.lastEventAt = now
        logistics.updatedAt = now
        order.updatedAt = now
        state.logisticsEvents.push({
          id: nextId(state, 'logisticsEvent'),
          businessNo: nextBusinessNo(state, 'LOGE'),
          logisticsId: logistics.id,
          eventStatus: nextStatus,
          eventDesc: description,
          eventAt: now,
          operatorType: 2,
          operatorId: auth.admin.id,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        return ok(orderDetailView(state, order), '物流状态已推进')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/orders/logistics/tracking',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P11')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) => String(item.id) === String(payload.orderId),
        )
        if (!order) return fail(404, '订单不存在')
        if (Number(order.status) !== 3) return fail(409, '当前订单不可更正运单')
        const logistics = state.logistics.find(
          (item) => String(item.orderId) === String(order.id),
        )
        if (!logistics) return fail(409, '订单尚未生成物流记录')
        if (Number(logistics.status) >= 4) return fail(409, '物流已签收，不能更正运单')
        const courier = dictionaryFind(state, 'COURIER', payload.courierId)
        if (!courier || Number(courier.status) !== 1) return fail(400, '请选择有效快递公司')
        const trackingNo = String(payload.trackingNo || '').trim()
        const reason = String(payload.reason || '').trim()
        if (!trackingNo) return fail(400, '请输入运单号')
        if (!reason) return fail(400, '请输入更正原因')
        const oldCourier =
          dictionaryFind(state, 'COURIER', logistics.courierId)?.itemName || ''
        const oldTrackingNo = logistics.trackingNo
        const now = nowText()
        logistics.courierId = courier.id
        logistics.trackingNo = trackingNo
        logistics.lastEventAt = now
        logistics.updatedAt = now
        state.logisticsEvents.push({
          id: nextId(state, 'logisticsEvent'),
          businessNo: nextBusinessNo(state, 'LOGE'),
          logisticsId: logistics.id,
          eventStatus: 5,
          eventDesc: `运单更正：${oldCourier} / ${oldTrackingNo} → ${courier.itemName} / ${trackingNo}；原因：${reason}`,
          eventAt: now,
          operatorType: 2,
          operatorId: auth.admin.id,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        return ok(orderDetailView(state, order), '运单信息已更正')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/afterSales',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const afterSaleType = queryValue(url, 'afterSaleType')
        const status = queryValue(url, 'status')
        const startTime = queryValue(url, 'startTime')
        const endTime = queryValue(url, 'endTime')
        const rows = state.afterSales
          .filter((afterSale) => {
            if (
              afterSaleType !== null &&
              afterSaleType !== '' &&
              Number(afterSale.afterSaleType) !== Number(afterSaleType)
            ) {
              return false
            }
            if (status !== null && status !== '' && Number(afterSale.status) !== Number(status)) {
              return false
            }
            if (startTime && !withinRange(afterSale.appliedAt, startTime, null)) return false
            if (endTime && !withinRange(afterSale.appliedAt, null, endTime)) return false
            if (!keyword) return true
            const summary = afterSaleSummaryView(state, afterSale)
            return `${summary.afterSaleNo} ${summary.orderNo} ${summary.customerName} ${summary.customerPhone}`
              .toLocaleLowerCase('zh-CN')
              .includes(keyword)
          })
          .sort(
            (a, b) =>
              String(b.appliedAt).localeCompare(String(a.appliedAt)) ||
              Number(b.id) - Number(a.id),
          )
        const result = paged(rows, url, 10)
        result.content = result.content.map((afterSale) =>
          afterSaleSummaryView(state, afterSale),
        )
        return ok(result)
      },
    },
    {
      method: 'GET',
      path: '/api/admin/afterSales/:afterSaleId',
      handle: ({ request, state, params }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(params.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        return ok(afterSaleDetailView(state, afterSale))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/afterSales/audit',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const opinion = String(payload.opinion || '').trim()
        if (!opinion) return fail(400, '请填写审核意见')
        if (opinion.length > 500) return fail(400, '审核意见不能超过 500 字')
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(payload.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        if (Number(afterSale.status) !== 1) return fail(409, '当前售后状态不可审核')
        const approved = Boolean(payload.approved)
        const nextStatus = !approved
          ? 2
          : Number(afterSale.afterSaleType) === 1
            ? 5
            : 3
        const now = nowText()
        afterSale.status = nextStatus
        afterSale.reviewOpinion = opinion
        afterSale.reviewedAt = now
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'AUDITED',
          `${approved ? '管理员同意售后：' : '管理员拒绝售后：'}${opinion}`,
          1,
          2,
          auth.admin.id,
        )
        return ok(afterSaleDetailView(state, afterSale), '售后审核已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/afterSales/receive',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(payload.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        if (Number(afterSale.status) !== 4) return fail(409, '当前售后状态不可确认收货')
        const receivedItems = Array.isArray(payload.items) ? payload.items : []
        if (!receivedItems.length) return fail(400, '请填写验收数量')
        const allItems = state.afterSaleItems.filter(
          (item) => String(item.afterSaleId) === String(afterSale.id),
        )
        for (const received of receivedItems) {
          const item = allItems.find(
            (entry) => String(entry.id) === String(received.afterSaleItemId),
          )
          if (!item) return fail(400, '售后商品行不属于当前售后单')
          const sellable = Number(received.sellableQuantity)
          const unsellable = Number(received.unsellableQuantity)
          if (
            !Number.isInteger(sellable) ||
            !Number.isInteger(unsellable) ||
            sellable < 0 ||
            unsellable < 0
          ) {
            return fail(400, '验收数量应为不小于 0 的整数')
          }
          if (sellable + unsellable !== Number(item.quantity)) {
            return fail(400, '验收数量必须等于售后数量')
          }
          if (Number(item.status) !== 1) return fail(409, '售后商品行已验收')
        }
        const now = nowText()
        for (const received of receivedItems) {
          const item = allItems.find(
            (entry) => String(entry.id) === String(received.afterSaleItemId),
          )
          const sellable = Number(received.sellableQuantity)
          item.restockSellableQuantity = sellable
          item.restockUnsellableQuantity = Number(received.unsellableQuantity)
          item.status = 2
          item.updatedAt = now
          if (sellable > 0) {
            const sku = state.skus.find(
              (entry) => String(entry.id) === String(item.originalSkuId),
            )
            if (sku) {
              const before = Number(sku.stockQuantity || 0)
              const after = before + sellable
              sku.stockQuantity = after
              sku.updatedAt = now
              addStockLog(
                state,
                sku,
                before,
                after,
                5,
                '售后退货回库',
                afterSale.afterSaleNo,
                auth.admin.id,
              )
            }
          }
        }
        state.afterSaleShipments
          .filter(
            (shipment) =>
              String(shipment.afterSaleId) === String(afterSale.id) &&
              Number(shipment.direction) === 1 &&
              Number(shipment.status) === 1,
          )
          .forEach((shipment) => {
            shipment.status = 2
            shipment.receivedAt = now
            shipment.updatedAt = now
          })
        afterSale.status = Number(afterSale.afterSaleType) === 3 ? 6 : 5
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'RETURN_RECEIVED',
          '管理员确认收到退货并完成数量验收',
          1,
          2,
          auth.admin.id,
        )
        return ok(afterSaleDetailView(state, afterSale), '退货已确认收货')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/afterSales/refunds',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const requestNo = String(payload.requestNo || '').trim()
        if (!requestNo) return fail(400, '退款请求号不能为空')
        const resultText = String(payload.result || '').toUpperCase()
        if (!['SUCCESS', 'FAIL'].includes(resultText)) {
          return fail(400, '模拟退款结果不正确')
        }
        const duplicate = state.refunds.find((refund) => refund.requestNo === requestNo)
        if (duplicate) {
          if (String(duplicate.afterSaleId) !== String(payload.afterSaleId)) {
            return fail(409, '退款请求号已被其他售后单使用')
          }
          const existing = state.afterSales.find(
            (item) => String(item.id) === String(payload.afterSaleId),
          )
          return ok(afterSaleDetailView(state, existing))
        }
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(payload.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        if (Number(afterSale.status) !== 5) return fail(409, '当前售后状态不可退款')
        const success = resultText === 'SUCCESS'
        const now = nowText()
        state.refunds.push({
          id: nextId(state, 'refund'),
          businessNo: nextBusinessNo(state, 'ASR'),
          refundNo: nextBusinessNo(state, 'RFN'),
          afterSaleId: afterSale.id,
          orderId: afterSale.orderId,
          amount: Number(afterSale.totalRefundAmount),
          requestNo,
          refundResult: success ? 2 : 3,
          failReason: success ? null : '管理员选择模拟退款失败',
          processedAt: now,
          operatorId: auth.admin.id,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        if (!success) {
          addAfterSaleEvent(
            state,
            afterSale.id,
            'REFUND_FAILED',
            '模拟退款失败，可重试',
            1,
            2,
            auth.admin.id,
          )
          return ok(afterSaleDetailView(state, afterSale), '模拟退款失败，可重试')
        }
        const order = state.orders.find(
          (item) => String(item.id) === String(afterSale.orderId),
        )
        const items = state.afterSaleItems.filter(
          (item) => String(item.afterSaleId) === String(afterSale.id),
        )
        if (order && Number(order.status) === 2) {
          for (const item of items) {
            const sku = state.skus.find(
              (entry) => String(entry.id) === String(item.originalSkuId),
            )
            if (!sku) continue
            const before = Number(sku.stockQuantity || 0)
            const after = before + Number(item.quantity)
            sku.stockQuantity = after
            sku.updatedAt = now
            addStockLog(
              state,
              sku,
              before,
              after,
              5,
              '待发货售后退款回库',
              afterSale.afterSaleNo,
              auth.admin.id,
            )
          }
        }
        for (const item of items) {
          const orderItem = state.orderItems.find(
            (entry) => String(entry.id) === String(item.orderItemId),
          )
          if (!orderItem) continue
          orderItem.refundedQuantity =
            Number(orderItem.refundedQuantity || 0) + Number(item.quantity)
          orderItem.status =
            Number(orderItem.refundedQuantity) >= Number(orderItem.quantity) ? 3 : 2
          orderItem.updatedAt = now
        }
        const orderItems = state.orderItems.filter(
          (item) => String(item.orderId) === String(afterSale.orderId),
        )
        const allRefunded =
          orderItems.length > 0 &&
          orderItems.every(
            (item) => Number(item.refundedQuantity || 0) >= Number(item.quantity),
          )
        if (order) {
          order.refundedAmount =
            Number(order.refundedAmount || 0) + Number(afterSale.totalRefundAmount)
          if (allRefunded) {
            order.status = 5
            order.canceledAt = now
            if (order.userCouponId) {
              const coupon = state.userCoupons.find(
                (entry) => String(entry.id) === String(order.userCouponId),
              )
              if (coupon && Number(coupon.status) === 3) {
                coupon.status = coupon.validEnd && coupon.validEnd < now ? 4 : 1
                coupon.usedOrderId = null
                coupon.frozenOrderId = null
                coupon.updatedAt = now
              }
            }
          }
          order.updatedAt = now
        }
        afterSale.status = 8
        afterSale.completedAt = now
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'REFUNDED',
          `模拟退款成功，退款金额 ${money(afterSale.totalRefundAmount)}`,
          1,
          2,
          auth.admin.id,
        )
        return ok(afterSaleDetailView(state, afterSale), '退款成功')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/afterSales/exchangeShipments',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(payload.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        if (Number(afterSale.status) !== 6 || Number(afterSale.afterSaleType) !== 3) {
          return fail(409, '当前售后状态不可补发换货')
        }
        const courier = dictionaryFind(state, 'COURIER', payload.courierId)
        if (!courier || Number(courier.status) !== 1) return fail(400, '请选择有效快递公司')
        const trackingNo = String(payload.trackingNo || '').trim()
        if (!trackingNo) return fail(400, '请输入换货补发运单号')
        const items = state.afterSaleItems.filter(
          (item) => String(item.afterSaleId) === String(afterSale.id),
        )
        for (const item of items) {
          const target = state.skus.find(
            (entry) => String(entry.id) === String(item.targetSkuId),
          )
          if (!target || Number(target.stockQuantity) < Number(item.quantity)) {
            return fail(409, '换货目标 SKU 库存不足')
          }
        }
        const now = nowText()
        for (const item of items) {
          const target = state.skus.find(
            (entry) => String(entry.id) === String(item.targetSkuId),
          )
          const before = Number(target.stockQuantity)
          const after = before - Number(item.quantity)
          target.stockQuantity = after
          target.updatedAt = now
          addStockLog(
            state,
            target,
            before,
            after,
            3,
            '换货补发扣减',
            afterSale.afterSaleNo,
            auth.admin.id,
          )
        }
        state.afterSaleShipments.push({
          id: nextId(state, 'afterSaleShipment'),
          businessNo: nextBusinessNo(state, 'ASS'),
          shipmentNo: nextBusinessNo(state, 'ASSN'),
          afterSaleId: afterSale.id,
          direction: 2,
          courierId: courier.id,
          trackingNo,
          shippedAt: now,
          receivedAt: null,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        afterSale.status = 7
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'EXCHANGE_SHIPPED',
          `${courier.itemName} 换货补发运单 ${trackingNo}`,
          1,
          2,
          auth.admin.id,
        )
        return ok(afterSaleDetailView(state, afterSale), '换货已补发')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/afterSales/notes',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P13')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const content = String(payload.content || '').trim()
        if (!content) return fail(400, '请输入内部备注')
        if (content.length > 1000) return fail(400, '内部备注过长')
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(payload.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        addAfterSaleEvent(
          state,
          afterSale.id,
          'INTERNAL_NOTE',
          content,
          2,
          2,
          auth.admin.id,
        )
        return ok(afterSaleDetailView(state, afterSale), '内部备注已追加')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/customers',
      handle: ({ request, state, url }) => {
        const auth = requireAdmin(state, request)
        if (auth.error) return auth.error
        const isSuper = auth.roles.some((role) => Boolean(role.isSuper))
        const pages = adminPageViews(state, auth.admin, auth.roles)
        const canRead =
          isSuper ||
          pages.some((page) => page.pageCode === 'B-P15' || page.pageCode === 'B-P16')
        if (!canRead) return fail(403, '无权访问顾客列表')
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const rows = state.customers
          .filter((customer) => {
            if (
              keyword &&
              !`${customer.nickname || ''} ${customer.phone || ''} ${customer.businessNo || ''}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)
            ) {
              return false
            }
            if (status !== null && status !== '' && Number(customer.status) !== Number(status)) {
              return false
            }
            return true
          })
          .sort((a, b) => Number(a.id) - Number(b.id))
          .map((customer) => customerAdminView(state, customer))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/customers',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P15')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const customer = state.customers.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!customer) return fail(404, '顾客不存在')
        if (payload.nickname !== undefined) {
          const nickname = String(payload.nickname || '').trim()
          if (!nickname) return fail(400, '昵称不能为空')
          if (nickname.length > 64) return fail(400, '昵称不能超过 64 个字符')
          customer.nickname = nickname
        }
        if (payload.avatarUrl !== undefined) customer.avatarUrl = payload.avatarUrl || null
        if (payload.gender !== undefined) {
          const gender = Number(payload.gender)
          if (![1, 2, 3].includes(gender)) return fail(400, '性别选项不正确')
          customer.gender = gender
        }
        if (payload.birthday !== undefined) {
          const birthday = payload.birthday || null
          if (birthday && !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
            return fail(400, '生日格式应为 YYYY-MM-DD')
          }
          customer.birthday = birthday
        }
        customer.updatedAt = nowText()
        return ok(customerAdminView(state, customer), '顾客资料已保存')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/customers/:id',
      handle: ({ request, state, params }) => {
        const auth = requirePage(state, request, 'B-P15')
        if (auth.error) return auth.error
        const customer = state.customers.find(
          (item) => String(item.id) === String(params.id),
        )
        if (!customer) return fail(404, '顾客不存在')
        const coupons = state.userCoupons
          .filter((coupon) => String(coupon.customerId) === String(customer.id))
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((coupon) => ({
            couponNo: coupon.couponNo,
            templateName:
              state.couponTemplates.find(
                (template) => String(template.id) === String(coupon.templateId),
              )?.templateName || '',
            status: Number(coupon.status),
            validEnd: coupon.validEnd,
          }))
        const afterSales = state.afterSales
          .filter((item) => String(item.customerId) === String(customer.id))
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((item) => ({
            afterSaleNo: item.afterSaleNo,
            afterSaleType: Number(item.afterSaleType),
            status: Number(item.status),
            totalRefundAmount: money(item.totalRefundAmount),
            appliedAt: item.appliedAt,
          }))
        const reviews = state.reviews
          .filter((review) => String(review.customerId) === String(customer.id))
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((review) => {
            const orderItem = state.orderItems.find(
              (item) => String(item.id) === String(review.orderItemId),
            )
            const product = state.products.find(
              (item) => String(item.id) === String(review.reviewedProductId),
            )
            return {
              reviewNo: review.reviewNo,
              productName: orderItem?.productName || product?.productName || '',
              rating: Number(review.rating),
              createdAt: review.createdAt,
            }
          })
        return ok({
          customer: customerAdminView(state, customer),
          coupons,
          afterSales,
          reviews,
        })
      },
    },
    {
      method: 'POST',
      path: '/api/admin/customers/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P15')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const customer = state.customers.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!customer) return fail(404, '顾客不存在')
        if (![1, 2].includes(Number(payload.status))) return fail(400, '顾客状态不正确')
        customer.status = Number(payload.status)
        customer.updatedAt = nowText()
        return ok(null, '顾客账号状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/coupons',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P16')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const issueType = queryValue(url, 'issueType')
        const status = queryValue(url, 'status')
        const rows = state.couponTemplates
          .filter((template) => {
            if (
              keyword &&
              !`${template.templateName} ${template.templateNo}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)
            ) {
              return false
            }
            if (
              issueType !== null &&
              issueType !== '' &&
              Number(template.issueType) !== Number(issueType)
            ) {
              return false
            }
            if (status !== null && status !== '' && Number(template.status) !== Number(status)) {
              return false
            }
            return true
          })
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map(couponTemplateView)
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/coupons',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P16')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const templateName = String(payload.templateName || '').trim()
        if (!templateName) return fail(400, '请输入券名称')
        const issueType = Number(payload.issueType)
        const scopeType = Number(payload.scopeType)
        if (![1, 2, 3].includes(issueType)) return fail(400, '请选择发放方式')
        if (![1, 2, 3].includes(scopeType)) return fail(400, '请选择适用范围')
        const thresholdAmount = Number(payload.thresholdAmount)
        const discountAmount = Number(payload.discountAmount)
        if (!Number.isFinite(thresholdAmount) || thresholdAmount < 0) {
          return fail(400, '使用门槛不能小于 0')
        }
        if (!Number.isFinite(discountAmount) || discountAmount <= 0) {
          return fail(400, '优惠金额必须大于 0')
        }
        const validStart = String(payload.validStart || '').trim()
        const validEnd = String(payload.validEnd || '').trim()
        const pattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
        if (!pattern.test(validStart) || !pattern.test(validEnd) || validStart >= validEnd) {
          return fail(400, '请选择正确的有效期')
        }
        const totalQuantity = Number(payload.totalQuantity)
        const perUserLimit = Number(payload.perUserLimit)
        if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
          return fail(400, '发放总量至少为 1')
        }
        if (!Number.isInteger(perUserLimit) || perUserLimit < 1) {
          return fail(400, '每人限领至少为 1')
        }
        let categoryId = null
        let sceneId = null
        if (scopeType === 2) {
          const category = dictionaryFind(state, 'CATEGORY', payload.categoryId)
          if (!category || Number(category.status) !== 1) return fail(400, '请选择有效分类')
          categoryId = category.id
        }
        if (scopeType === 3) {
          const scene = dictionaryFind(state, 'SCENE', payload.sceneId)
          if (!scene || Number(scene.status) !== 1) return fail(400, '请选择有效场景')
          sceneId = scene.id
        }
        const existing = payload.id
          ? state.couponTemplates.find(
              (item) => String(item.id) === String(payload.id),
            )
          : null
        if (payload.id && !existing) return fail(404, '优惠券模板不存在')
        const status = Number(payload.status ?? existing?.status ?? 1)
        if (![1, 2, 3].includes(status)) return fail(400, '优惠券状态不正确')
        if (existing) {
          const locked =
            Boolean(existing.ruleLocked) ||
            Number(existing.claimedQuantity || 0) > 0 ||
            state.userCoupons.some(
              (coupon) => String(coupon.templateId) === String(existing.id),
            )
          const rulesChanged =
            Number(existing.issueType) !== issueType ||
            Number(existing.scopeType) !== scopeType ||
            String(existing.categoryId ?? '') !== String(categoryId ?? '') ||
            String(existing.sceneId ?? '') !== String(sceneId ?? '') ||
            Number(existing.thresholdAmount) !== thresholdAmount ||
            Number(existing.discountAmount) !== discountAmount ||
            existing.validStart !== validStart ||
            existing.validEnd !== validEnd ||
            Number(existing.totalQuantity) !== totalQuantity ||
            Number(existing.perUserLimit) !== perUserLimit
          if (locked && rulesChanged) {
            return fail(409, '优惠券规则已锁定，仅可修改名称与启停状态')
          }
        }
        if (issueType === 2 && status === 2) {
          const otherActive = state.couponTemplates.find(
            (item) =>
              Number(item.issueType) === 2 &&
              Number(item.status) === 2 &&
              String(item.id) !== String(payload.id ?? ''),
          )
          if (otherActive) return fail(409, '同一时间只允许一个启用中的新人券模板')
        }
        const now = nowText()
        let template = existing
        if (!template) {
          template = {
            id: nextId(state, 'couponTemplate'),
            businessNo: nextBusinessNo(state, 'CPT'),
            templateNo: nextBusinessNo(state, 'CP'),
            claimedQuantity: 0,
            ruleLocked: false,
            createdAt: now,
          }
          state.couponTemplates.push(template)
        }
        const locked =
          Boolean(template.ruleLocked) ||
          Number(template.claimedQuantity || 0) > 0 ||
          state.userCoupons.some(
            (coupon) => String(coupon.templateId) === String(template.id),
          )
        if (existing && locked) {
          template.templateName = templateName
          template.status = status
          template.ruleLocked = true
          template.updatedAt = now
        } else {
          Object.assign(template, {
            templateName,
            issueType,
            scopeType,
            categoryId,
            sceneId,
            thresholdAmount,
            discountAmount,
            validStart,
            validEnd,
            totalQuantity,
            perUserLimit,
            status,
            updatedAt: now,
          })
        }
        return ok(couponTemplateView(template), '优惠券模板已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/coupons/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P16')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const template = state.couponTemplates.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!template) return fail(404, '优惠券模板不存在')
        const status = Number(payload.status)
        if (![1, 2].includes(status)) return fail(400, '优惠券状态不正确')
        if (Number(template.issueType) === 2 && status === 2) {
          const otherActive = state.couponTemplates.find(
            (item) =>
              Number(item.issueType) === 2 &&
              Number(item.status) === 2 &&
              String(item.id) !== String(template.id),
          )
          if (otherActive) return fail(409, '同一时间只允许一个启用中的新人券模板')
        }
        template.status = status
        template.updatedAt = nowText()
        return ok(couponTemplateView(template), '优惠券状态已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/coupons/issue',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P16')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const template = state.couponTemplates.find(
          (item) => String(item.id) === String(payload.templateId),
        )
        if (!template) return fail(404, '优惠券模板不存在')
        const customerIds = Array.isArray(payload.customerIds)
          ? [...new Set(payload.customerIds.map(String))]
          : []
        if (!customerIds.length) return fail(400, '请选择至少一位顾客')
        const customers = customerIds.map((customerId) =>
          state.customers.find((item) => String(item.id) === customerId),
        )
        if (customers.some((customer) => !customer)) return fail(404, '存在不存在的顾客')
        for (const customer of customers) {
          const count = state.userCoupons.filter(
            (coupon) =>
              String(coupon.customerId) === String(customer.id) &&
              String(coupon.templateId) === String(template.id),
          ).length
          if (count >= Number(template.perUserLimit || 1)) {
            return fail(409, `顾客“${customer.nickname}”已达该优惠券领取上限`)
          }
        }
        if (
          Number(template.claimedQuantity || 0) + customers.length >
          Number(template.totalQuantity || 0)
        ) {
          return fail(409, '优惠券剩余数量不足')
        }
        const now = nowText()
        const issued = []
        for (const customer of customers) {
          const couponId = nextId(state, 'userCoupon')
          const couponNo = nextBusinessNo(state, 'UCN')
          state.userCoupons.push({
            id: couponId,
            businessNo: nextBusinessNo(state, 'UC'),
            couponNo,
            customerId: customer.id,
            templateId: template.id,
            sourceType: 3,
            sourceOperatorId: auth.admin.id,
            thresholdAmount: Number(template.thresholdAmount),
            discountAmount: Number(template.discountAmount),
            scopeType: Number(template.scopeType),
            categoryId: template.categoryId ?? null,
            sceneId: template.sceneId ?? null,
            validStart: template.validStart,
            validEnd: template.validEnd,
            claimedAt: now,
            frozenOrderId: null,
            usedOrderId: null,
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
          issued.push(couponNo)
        }
        template.claimedQuantity =
          Number(template.claimedQuantity || 0) + customers.length
        template.updatedAt = now
        return ok(issued, '定向发放成功')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/coupons/userCoupons',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P16')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const rows = state.userCoupons
          .map((coupon) => userCouponAdminView(state, coupon))
          .filter((coupon) => {
            if (status !== null && status !== '' && Number(coupon.status) !== Number(status)) {
              return false
            }
            if (!keyword) return true
            return `${coupon.couponNo} ${coupon.customerName} ${coupon.customerPhone} ${coupon.templateName}`
              .toLocaleLowerCase('zh-CN')
              .includes(keyword)
          })
          .sort((a, b) => Number(b.id) - Number(a.id))
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/admin/content',
      handle: ({ request, state, url }) => {
        const contentType = Number(queryValue(url, 'contentType'))
        const pageCode = { 1: 'B-P18', 2: 'B-P19', 3: 'B-P20', 4: 'B-P21' }[
          contentType
        ]
        if (!pageCode) return fail(400, '内容类型不正确')
        const auth = requirePage(state, request, pageCode)
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const rows = state.contents
          .filter((content) => Number(content.contentType) === contentType)
          .filter((content) => {
            if (
              keyword &&
              !`${content.title} ${content.subtitle || ''} ${content.summary || ''}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)
            ) {
              return false
            }
            if (status !== null && status !== '' && Number(content.status) !== Number(status)) {
              return false
            }
            return true
          })
          .sort(
            (a, b) =>
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
          .map((content) => contentView(state, content))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/content',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        const contentType = Number(payload.contentType)
        const pageCode = { 1: 'B-P18', 2: 'B-P19', 3: 'B-P20', 4: 'B-P21' }[
          contentType
        ]
        if (!pageCode) return fail(400, '内容类型不正确')
        const auth = requirePage(state, request, pageCode)
        if (auth.error) return auth.error
        const title = String(payload.title || '').trim()
        if (!title) return fail(400, '请输入标题')
        const positionCode = payload.positionCode || null
        if (contentType === 1) {
          if (!positionCode || !HOME_POSITION_CODES.has(positionCode)) {
            return fail(400, '首页位置不正确')
          }
        }
        let sceneId = null
        if (contentType === 2 || contentType === 3) {
          const scene = dictionaryFind(state, 'SCENE', payload.sceneId)
          if (!scene || Number(scene.status) !== 1) return fail(400, '请选择有效场景')
          sceneId = scene.id
        }
        const pattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
        const startAt = payload.startAt || null
        const endAt = payload.endAt || null
        if (startAt && !pattern.test(startAt)) return fail(400, '开始时间格式不正确')
        if (endAt && !pattern.test(endAt)) return fail(400, '结束时间格式不正确')
        if (startAt && endAt && startAt >= endAt) return fail(400, '结束时间必须晚于开始时间')
        const status = Number(payload.status ?? 1)
        if (![1, 2, 3].includes(status)) return fail(400, '内容状态不正确')
        const existing = payload.id
          ? state.contents.find((item) => String(item.id) === String(payload.id))
          : null
        if (payload.id && !existing) return fail(404, '内容不存在')
        if (existing && Number(existing.contentType) !== contentType) {
          return fail(400, '内容类型不可修改')
        }
        let productIds = Array.isArray(payload.productIds)
          ? payload.productIds.map(String)
          : []
        productIds = [...new Set(productIds)]
        if (contentType === 4) {
          productIds = []
        } else {
          for (const productId of productIds) {
            if (!state.products.some((product) => String(product.id) === productId)) {
              return fail(400, '关联商品不存在')
            }
          }
        }
        const now = nowText()
        let content = existing
        let publishVersion = Number(existing?.publishVersion ?? 1)
        if (
          existing &&
          (Number(existing.status) === 2 || status === 2)
        ) {
          publishVersion += 1
        }
        if (!content) {
          content = {
            id: nextId(state, 'content'),
            businessNo: nextBusinessNo(state, 'CTNT'),
            contentNo: nextBusinessNo(state, 'CN'),
            publishVersion,
            createdAt: now,
          }
          state.contents.push(content)
        }
        Object.assign(content, {
          contentType,
          title,
          subtitle: payload.subtitle || null,
          summary: payload.summary || null,
          bodyText: payload.bodyText || null,
          coverUrl: payload.coverUrl || null,
          positionCode: contentType === 1 ? positionCode : null,
          sceneId,
          sortNo: Number(payload.sortNo ?? 0),
          startAt,
          endAt,
          publishVersion,
          status,
          updatedAt: now,
        })
        state.contentProducts = state.contentProducts.filter(
          (item) => String(item.contentId) !== String(content.id),
        )
        productIds.forEach((productId, index) => {
          state.contentProducts.push({
            id: nextId(state, 'contentProduct'),
            businessNo: nextBusinessNo(state, 'MCP'),
            contentId: content.id,
            productId: Number(productId),
            sortNo: index,
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        })
        return ok(contentView(state, content), '内容已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/content/status',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        const content = state.contents.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!content) return fail(404, '内容不存在')
        const pageCode = { 1: 'B-P18', 2: 'B-P19', 3: 'B-P20', 4: 'B-P21' }[
          Number(content.contentType)
        ]
        const auth = requirePage(state, request, pageCode)
        if (auth.error) return auth.error
        const status = Number(payload.status)
        if (![1, 2, 3].includes(status)) return fail(400, '内容状态不正确')
        if (status === 2 && Number(content.status) !== 2) {
          content.publishVersion = Number(content.publishVersion ?? 1) + 1
        }
        content.status = status
        content.updatedAt = nowText()
        return ok(contentView(state, content), '内容状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/reviews',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P17')
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const productId = queryValue(url, 'productId')
        const replied = queryValue(url, 'replied')
        const rows = state.reviews
          .map((review) => ({ review, view: reviewView(state, review) }))
          .filter(({ review, view }) => {
            if (status !== null && status !== '' && Number(review.status) !== Number(status)) {
              return false
            }
            if (productId && String(review.reviewedProductId) !== String(productId)) {
              return false
            }
            if (replied === 'true' && !view.adminReply) return false
            if (replied === 'false' && view.adminReply) return false
            if (!keyword) return true
            return `${view.productName} ${view.customerName} ${view.customerPhone} ${view.content}`
              .toLocaleLowerCase('zh-CN')
              .includes(keyword)
          })
          .sort(
            (a, b) =>
              String(b.review.createdAt).localeCompare(String(a.review.createdAt)) ||
              Number(b.review.id) - Number(a.review.id),
          )
          .map(({ view }) => view)
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'POST',
      path: '/api/admin/reviews/reply',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P17')
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const content = String(payload.content || '').trim()
        if (!content) return fail(400, '请输入官方回复')
        if (content.length > 1000) return fail(400, '官方回复不能超过 1000 字')
        const review = state.reviews.find(
          (item) => String(item.id) === String(payload.reviewId),
        )
        if (!review) return fail(404, '评价不存在')
        if (
          state.reviewReplies.some(
            (item) => String(item.reviewId) === String(review.id),
          )
        ) {
          return fail(409, '该评价已回复，不能重复或修改')
        }
        const now = nowText()
        state.reviewReplies.push({
          id: nextId(state, 'reviewReply'),
          businessNo: nextBusinessNo(state, 'RVR'),
          reviewId: review.id,
          replyContent: content,
          adminUserId: auth.admin.id,
          repliedAt: now,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        return ok(reviewView(state, review), '官方回复已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/adminUsers',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P5', { superOnly: true })
        if (auth.error) return auth.error
        const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
        const status = queryValue(url, 'status')
        const rows = state.adminUsers
          .filter((admin) => {
            if (
              keyword &&
              !`${admin.username} ${admin.displayName || ''}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)
            ) {
              return false
            }
            if (status !== null && status !== '' && Number(admin.status) !== Number(status)) {
              return false
            }
            return true
          })
          .sort((a, b) => Number(a.id) - Number(b.id))
          .map((admin) => adminUserView(state, admin))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P5', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const username = String(payload.username || '').trim()
        const displayName = String(payload.displayName || '').trim()
        const roleIds = Array.isArray(payload.roleIds)
          ? [...new Set(payload.roleIds.map(String))]
          : []
        if (!username) return fail(400, '请输入用户名')
        if (username.length > 64) return fail(400, '用户名过长')
        if (!displayName) return fail(400, '请输入显示名称')
        if (displayName.length > 64) return fail(400, '显示名称过长')
        if (!roleIds.length) return fail(400, '请至少分配一个角色')
        for (const roleId of roleIds) {
          if (!state.roles.some((role) => String(role.id) === roleId)) {
            return fail(400, '分配的角色不存在')
          }
        }
        const existing = payload.id
          ? state.adminUsers.find((admin) => String(admin.id) === String(payload.id))
          : null
        if (payload.id && !existing) return fail(404, '管理员账号不存在')
        if (
          state.adminUsers.some(
            (admin) =>
              admin.username === username &&
              String(admin.id) !== String(payload.id ?? ''),
          )
        ) {
          return fail(409, '用户名已存在')
        }
        const password = payload.password ? String(payload.password) : ''
        if (!existing && !password) return fail(400, '新增管理员必须设置登录密码')
        if (password && (password.length < 8 || password.length > 64)) {
          return fail(400, '密码长度应为 8 至 64 位')
        }
        const status = Number(payload.status ?? existing?.status ?? 1)
        if (![1, 2].includes(status)) return fail(400, '管理员状态不正确')
        const now = nowText()
        let admin = existing
        if (!admin) {
          admin = {
            id: nextId(state, 'adminUser'),
            businessNo: nextBusinessNo(state, 'ADM'),
            username,
            displayName,
            avatarUrl: payload.avatarUrl || null,
            password,
            status,
            lastLoginAt: null,
            createdAt: now,
            updatedAt: now,
          }
          state.adminUsers.push(admin)
        } else {
          Object.assign(admin, {
            username,
            displayName,
            avatarUrl: payload.avatarUrl || null,
            status,
            updatedAt: now,
          })
          if (password) admin.password = password
        }
        state.adminUserRoles = state.adminUserRoles.filter(
          (item) => String(item.adminUserId) !== String(admin.id),
        )
        for (const roleId of roleIds) {
          state.adminUserRoles.push({
            id: nextId(state, 'adminUserRole'),
            businessNo: nextBusinessNo(state, 'AUR'),
            adminUserId: admin.id,
            roleId: Number(roleId),
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        }
        return ok(adminUserView(state, admin), '管理员账号已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/passwordResets',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P5', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const password = String(payload.password || '')
        if (password.length < 8 || password.length > 64) {
          return fail(400, '密码长度应为 8 至 64 位')
        }
        const admin = state.adminUsers.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!admin) return fail(404, '管理员账号不存在')
        admin.password = password
        admin.updatedAt = nowText()
        return ok(null, '密码已重置')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/adminUsers/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P5', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        if (![1, 2].includes(Number(payload.status))) return fail(400, '管理员状态不正确')
        const admin = state.adminUsers.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!admin) return fail(404, '管理员账号不存在')
        if (
          Number(payload.status) === 2 &&
          String(admin.id) === String(auth.admin.id)
        ) {
          return fail(409, '不能停用当前登录管理员')
        }
        admin.status = Number(payload.status)
        admin.updatedAt = nowText()
        return ok(null, '管理员账号状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/roles',
      handle: ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        return ok(
          state.roles
            .slice()
            .sort((a, b) => Number(a.id) - Number(b.id))
            .map((role) => roleView(state, role)),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/admin/roles',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const roleName = String(payload.roleName || '').trim()
        if (!roleName) return fail(400, '请输入角色名称')
        if (roleName.length > 64) return fail(400, '角色名称过长')
        if (String(payload.roleDesc || '').length > 255) return fail(400, '角色说明过长')
        const status = Number(payload.status ?? 1)
        if (![1, 2].includes(status)) return fail(400, '角色状态不正确')
        const existing = payload.id
          ? state.roles.find((role) => String(role.id) === String(payload.id))
          : null
        if (payload.id && !existing) return fail(404, '角色不存在')
        if (
          state.roles.some(
            (role) =>
              role.roleName === roleName &&
              String(role.id) !== String(payload.id ?? ''),
          )
        ) {
          return fail(409, '角色名称已存在')
        }
        if (existing && existing.isSuper) {
          return fail(409, '超级管理员角色不可修改')
        }
        const now = nowText()
        let role = existing
        if (!role) {
          role = {
            id: nextId(state, 'role'),
            businessNo: nextBusinessNo(state, 'ROLE'),
            roleName,
            roleDesc: payload.roleDesc || '',
            isSuper: 0,
            status,
            createdAt: now,
            updatedAt: now,
          }
          state.roles.push(role)
        } else {
          Object.assign(role, {
            roleName,
            roleDesc: payload.roleDesc || '',
            status,
            updatedAt: now,
          })
        }
        return ok(roleView(state, role), '角色已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/roles/status',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const role = state.roles.find((item) => String(item.id) === String(payload.id))
        if (!role) return fail(404, '角色不存在')
        if (![1, 2].includes(Number(payload.status))) return fail(400, '角色状态不正确')
        if (role.isSuper && Number(payload.status) === 2) {
          return fail(409, '超级管理员角色不可停用')
        }
        role.status = Number(payload.status)
        role.updatedAt = nowText()
        return ok(null, '角色状态已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/admin/roles/pages',
      handle: ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        return ok(
          state.pages
            .filter((page) => Number(page.status) === 1)
            .slice()
            .sort(
              (a, b) =>
                Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
                Number(a.id) - Number(b.id),
            )
            .map(pageView),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/admin/roles/pagePermissions',
      handle: ({ request, state, url }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        const roleId = queryValue(url, 'roleId')
        const role = state.roles.find((item) => String(item.id) === String(roleId))
        if (!role) return fail(404, '角色不存在')
        const pageIds = state.rolePages
          .filter(
            (item) =>
              String(item.roleId) === String(role.id) && Number(item.status) === 1,
          )
          .map((item) => id(item.pageId))
        return ok(pageIds)
      },
    },
    {
      method: 'POST',
      path: '/api/admin/roles/pagePermissions',
      handle: async ({ request, state }) => {
        const auth = requirePage(state, request, 'B-P6', { superOnly: true })
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const role = state.roles.find(
          (item) => String(item.id) === String(payload.roleId),
        )
        if (!role) return fail(404, '角色不存在')
        if (role.isSuper) {
          return ok(null, '超级管理员默认拥有全部页面权限')
        }
        const pageIds = Array.isArray(payload.pageIds)
          ? [...new Set(payload.pageIds.map(String))]
          : []
        for (const pageId of pageIds) {
          const page = state.pages.find((item) => String(item.id) === pageId)
          if (!page) return fail(400, '页面不存在')
          if (page.superOnly) return fail(400, '超级管理员专属页面不可分配给普通角色')
        }
        state.rolePages = state.rolePages.filter(
          (item) => String(item.roleId) !== String(role.id),
        )
        const now = nowText()
        for (const pageId of pageIds) {
          state.rolePages.push({
            id: nextId(state, 'rolePage'),
            businessNo: nextBusinessNo(state, 'RP'),
            roleId: role.id,
            pageId: Number(pageId),
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        }
        return ok(null, '页面权限已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/admin/files',
      handle: async ({ request, state }) => {
        const auth = requireAdmin(state, request)
        if (auth.error) return auth.error
        let form
        try {
          form = await request.formData()
        } catch {
          return fail(400, '未能读取上传文件，请重新选择图片')
        }
        const scene = String(form.get('scene') || '')
        const pageCode = String(form.get('pageCode') || '')
        const allowedPages = {
          product: ['B-P7'],
          avatar: ['B-P15'],
          content: ['B-P18', 'B-P19', 'B-P20', 'B-P21'],
        }[scene]
        if (!allowedPages) return fail(400, '上传场景不正确')
        if (!allowedPages.includes(pageCode)) return fail(400, '上传场景与页面不匹配')
        const access = requirePage(state, request, pageCode)
        if (access.error) return access.error
        const files = uploadedFilesFromForm(form)
        if (!files.length) return fail(400, '请选择需要上传的图片')
        if (files.length > 9) return fail(400, '一次最多上传 9 张图片')
        const uploaded = []
        for (const file of files) {
          const type = String(file.type || '').toLowerCase()
          if (!SUPPORTED_IMAGE_TYPES.has(type) || Number(file.size) > MAX_UPLOAD_BYTES) {
            return fail(400, '演示模式仅支持 512 KB 以内的 JPG、PNG 或 WebP 图片')
          }
          const buffer = await file.arrayBuffer()
          uploaded.push({
            url: `data:${type};base64,${arrayBufferToBase64(buffer)}`,
            originalName: file.name || '图片',
            size: Number(file.size || 0),
            fallback: false,
          })
        }
        return ok(uploaded, '图片上传成功')
      },
    },
  ]
}
