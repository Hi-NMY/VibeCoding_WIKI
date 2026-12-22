const TRACE_ID = 'mock-mens-formalwear-store-front'
const CAPTCHA_ID = 'demo-captcha'
const CAPTCHA_CODE = 'DEMO'
const MOCK_SMS_CODE = '123456'
const MAX_UPLOAD_BYTES = 512 * 1024
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const CUSTOMER_ROLE = 'CUSTOMER'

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

function paged(items, url, fallbackSize = 12) {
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

function tokenFor(customer) {
  return `mock-mf-front-access-${customer.id}`
}

function currentCustomer(state, request) {
  const authorization = request.headers.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+mock-mf-front-access-(\d+)$/i)
  if (!match) return null
  return state.customers.find((customer) => String(customer.id) === match[1]) ?? null
}

function requireConsumer(state, request) {
  const customer = currentCustomer(state, request)
  if (!customer) return { error: fail(401, '未登录或登录已失效') }
  if (Number(customer.status) !== 1) return { error: fail(403, '账号已停用，请联系运营管理员') }
  return { customer }
}

function captchaImage() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="46" viewBox="0 0 132 46"><rect width="132" height="46" rx="6" fill="#02173E"/><path d="M8 33 L28 11 M42 38 L66 8 M82 34 L104 12 M112 36 L126 18" stroke="#F99418" stroke-width="1.2" opacity="0.55"/><text x="66" y="31" text-anchor="middle" font-family="monospace" font-size="24" font-weight="700" fill="#F8F6F1" letter-spacing="4">${CAPTCHA_CODE}</text></svg>`
  return `data:image/svg+xml;base64,${btoa(svg)}`
}

function sessionFor(customer) {
  return {
    token: tokenFor(customer),
    expiresAt: addMinutesText(120),
    userId: id(customer.id),
    displayName: customer.nickname || `正装会员${String(customer.phone).slice(-4)}`,
    roles: [CUSTOMER_ROLE],
    pages: [],
  }
}

function dictionaryFind(state, dictType, value) {
  return state.dictionaries.find(
    (item) => item.dictType === dictType && String(item.id) === String(value),
  )
}

function dictionaryView(item, referenced = false) {
  return {
    id: id(item.id),
    businessNo: item.businessNo,
    dictType: item.dictType,
    itemCode: item.itemCode,
    itemName: item.itemName,
    extraText: item.extraText ?? null,
    sortNo: Number(item.sortNo ?? 0),
    status: Number(item.status),
    referenced: Boolean(referenced),
  }
}

function activeDictionaries(state, dictType) {
  return state.dictionaries
    .filter(
      (item) =>
        Number(item.status) === 1 && (!dictType || item.dictType === dictType),
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
}

function profileView(customer) {
  return {
    id: id(customer.id),
    businessNo: customer.businessNo,
    phone: customer.phone,
    nickname: customer.nickname,
    avatarUrl: customer.avatarUrl ?? null,
    gender: Number(customer.gender ?? 3),
    birthday: customer.birthday || null,
    status: Number(customer.status),
    createdAt: customer.createdAt,
  }
}

function addressView(address) {
  return {
    id: id(address.id),
    receiverName: address.receiverName,
    mobile: address.mobile,
    provinceCode: address.provinceCode,
    provinceName: address.provinceName,
    cityCode: address.cityCode,
    cityName: address.cityName,
    districtCode: address.districtCode,
    districtName: address.districtName,
    detailAddress: address.detailAddress,
    postalCode: address.postalCode ?? null,
    defaultAddress: Boolean(address.isDefault),
  }
}

function customerAddresses(state, customerId) {
  return state.addresses
    .filter(
      (address) =>
        String(address.customerId) === String(customerId) && !address.deleted,
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)) ||
        Number(a.id) - Number(b.id),
    )
}

function preferenceView(state, customerId) {
  const preference = state.preferences.find(
    (item) => String(item.customerId) === String(customerId),
  )
  return {
    heightCm: preference?.heightCm ?? null,
    weightKg: preference?.weightKg ?? null,
    fitPreferenceId: preference?.fitPreferenceId ? id(preference.fitPreferenceId) : null,
    colorPreferenceText: preference?.colorPreferenceText || '',
    sizes: state.preferenceSizes
      .filter(
        (item) =>
          String(item.customerId) === String(customerId) && Number(item.status) === 1,
      )
      .map((item) => ({ categoryId: id(item.categoryId), sizeName: item.sizeName })),
  }
}

function productActiveColors(state, productId) {
  return state.productColors
    .filter(
      (color) =>
        String(color.productId) === String(productId) && Number(color.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
}

function productActiveSkus(state, productId) {
  return state.skus
    .filter(
      (sku) => String(sku.productId) === String(productId) && Number(sku.status) === 1,
    )
    .sort((a, b) => Number(a.id) - Number(b.id))
}

function productActiveSizes(state, productId) {
  return state.productSizes
    .filter(
      (size) => String(size.productId) === String(productId) && Number(size.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
}

function productColorImages(state, productId, colorId) {
  return state.productImages
    .filter(
      (image) =>
        String(image.productId) === String(productId) &&
        String(image.colorId) === String(colorId) &&
        Number(image.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
    .map((image) => image.imageUrl)
}

function productMainImage(state, productId) {
  const colors = productActiveColors(state, productId)
  for (const color of colors) {
    const images = productColorImages(state, productId, color.id)
    if (images.length) return images[0]
  }
  const fallback = state.productImages
    .filter(
      (image) => String(image.productId) === String(productId) && Number(image.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
  return fallback[0]?.imageUrl ?? null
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

function productSceneNames(state, productId) {
  const sceneIds = state.productScenes
    .filter(
      (item) =>
        String(item.productId) === String(productId) && Number(item.status) === 1,
    )
    .map((item) => item.sceneId)
  return sceneIds
    .map((sceneId) => dictionaryFind(state, 'SCENE', sceneId)?.itemName)
    .filter(Boolean)
}

function productSummaryView(state, product) {
  const category = dictionaryFind(state, 'CATEGORY', product.categoryId)
  const fit = dictionaryFind(state, 'FIT', product.fitId)
  const fabric = dictionaryFind(state, 'FABRIC', product.fabricCategoryId)
  const skus = productActiveSkus(state, product.id)
  const colors = productActiveColors(state, product.id)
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
    sceneNames: productSceneNames(state, product.id),
    minPrice: money(productMinPrice(state, product.id) ?? 0),
    totalStock: productTotalStock(state, product.id),
    skuCount: skus.length,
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
  const sizeMap = new Map(state.productSizes
    .filter((size) => String(size.productId) === String(product.id))
    .map((size) => [String(size.id), size]))
  const colorMap = new Map(state.productColors
    .filter((color) => String(color.productId) === String(product.id))
    .map((color) => [String(color.id), color]))
  const colors = productActiveColors(state, product.id).map((color) => ({
    id: id(color.id),
    name: color.colorName,
    categoryId: id(color.colorCategoryId),
    value: color.colorValue || '',
    sortNo: Number(color.sortNo ?? 0),
    status: Number(color.status),
    images: productColorImages(state, product.id, color.id),
  }))
  const sizes = productActiveSizes(state, product.id).map((size) => ({
    id: id(size.id),
    name: size.sizeName,
    heightMin: size.suggestHeightMin ?? null,
    heightMax: size.suggestHeightMax ?? null,
    weightMin: size.suggestWeightMin ?? null,
    weightMax: size.suggestWeightMax ?? null,
    suggestedFitId: id(size.suggestedFitId),
    sortNo: Number(size.sortNo ?? 0),
    status: Number(size.status),
  }))
  const skus = productActiveSkus(state, product.id).map((sku) => ({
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
  }))
  const scenes = state.productScenes
    .filter(
      (item) =>
        String(item.productId) === String(product.id) && Number(item.status) === 1,
    )
    .map((item) => dictionaryFind(state, 'SCENE', item.sceneId))
    .filter(Boolean)
    .map((scene) => ({ id: id(scene.id), name: scene.itemName }))
  const measureItems = state.sizeMeasureItems
    .filter(
      (item) =>
        String(item.productId) === String(product.id) && Number(item.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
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
    }))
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
    scenes,
    colors,
    sizes,
    skus,
    measureItems,
  }
}

function contentActive(content) {
  if (Number(content.status) !== 2) return false
  const now = nowText()
  if (content.startAt && content.startAt > now) return false
  if (content.endAt && content.endAt < now) return false
  return true
}

function contentProductIds(state, contentId) {
  return state.contentProducts
    .filter(
      (item) =>
        String(item.contentId) === String(contentId) && Number(item.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
    .map((item) => id(item.productId))
}

function readCountFor(state, contentId) {
  return state.announcementReads.filter(
    (item) => String(item.contentId) === String(contentId),
  ).length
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
    readCount: readCountFor(state, content.id),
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

function effectiveCouponStatus(coupon) {
  if (Number(coupon.status) === 1 && coupon.validEnd && coupon.validEnd < nowText()) {
    return 4
  }
  return Number(coupon.status)
}

function userCouponView(state, coupon) {
  const template = state.couponTemplates.find(
    (item) => String(item.id) === String(coupon.templateId),
  )
  const status = effectiveCouponStatus(coupon)
  const reasons = {
    2: '已被待支付订单占用',
    3: '已使用',
    4: '已过期',
  }
  return {
    id: id(coupon.id),
    couponNo: coupon.couponNo,
    templateId: id(coupon.templateId),
    name: template?.templateName || '优惠券',
    sourceType: Number(coupon.sourceType),
    thresholdAmount: money(coupon.thresholdAmount),
    discountAmount: money(coupon.discountAmount),
    scopeType: Number(coupon.scopeType),
    categoryId: coupon.categoryId ? id(coupon.categoryId) : null,
    sceneId: coupon.sceneId ? id(coupon.sceneId) : null,
    validStart: coupon.validStart,
    validEnd: coupon.validEnd,
    status,
    unavailableReason: reasons[status] || null,
    claimable: status === 1,
  }
}

function productFavoriteView(state, favorite) {
  const product = state.products.find(
    (item) => String(item.id) === String(favorite.productId),
  )
  if (!product) {
    return {
      favoriteId: id(favorite.id),
      productId: id(favorite.productId),
      name: '已下架商品',
      image: null,
      price: '0.00',
      status: 3,
      available: false,
      favoritedAt: favorite.createdAt,
    }
  }
  const minPrice = productMinPrice(state, product.id)
  const available =
    Number(product.status) === 2 &&
    productActiveSkus(state, product.id).some((sku) => Number(sku.stockQuantity) > 0)
  return {
    favoriteId: id(favorite.id),
    productId: id(product.id),
    name: product.productName,
    image: productMainImage(state, product.id),
    price: money(minPrice ?? 0),
    status: Number(product.status),
    available,
    favoritedAt: favorite.createdAt,
  }
}

function outfitFavoriteView(state, favorite) {
  const content = state.contents.find(
    (item) => String(item.id) === String(favorite.sourceContentId),
  )
  const items = state.outfitFavoriteItems
    .filter(
      (item) =>
        String(item.outfitFavoriteId) === String(favorite.id) &&
        Number(item.status) === 1,
    )
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
    .map((item) => {
      const product = state.products.find(
        (entry) => String(entry.id) === String(item.productId),
      )
      const minPrice = product ? productMinPrice(state, product.id) : 0
      const available = Boolean(
        product &&
          Number(product.status) === 2 &&
          productActiveSkus(state, product.id).some((sku) => Number(sku.stockQuantity) > 0),
      )
      return {
        productId: id(item.productId),
        name: product?.productName || '已下架商品',
        image: product ? productMainImage(state, product.id) : null,
        price: money(minPrice ?? 0),
        status: product ? Number(product.status) : 3,
        available,
      }
    })
  return {
    favoriteId: id(favorite.id),
    sourceContentId: id(favorite.sourceContentId),
    sourceVersion: Number(favorite.sourceVersion ?? 1),
    name: favorite.outfitName,
    coverUrl: favorite.coverUrl,
    summary: favorite.outfitSummary || '',
    sceneId: favorite.sceneId ? id(favorite.sceneId) : null,
    sourceAvailable: Boolean(content && content.type !== 4 && contentActive(content)),
    favoritedAt: favorite.createdAt,
    items,
  }
}

function cartItemView(state, item) {
  const sku = state.skus.find((entry) => String(entry.id) === String(item.skuId))
  const product = sku
    ? state.products.find((entry) => String(entry.id) === String(sku.productId))
    : state.products.find((entry) => String(entry.id) === String(item.productId))
  const color = sku
    ? state.productColors.find((entry) => String(entry.id) === String(sku.colorId))
    : null
  const size = sku
    ? state.productSizes.find((entry) => String(entry.id) === String(sku.sizeId))
    : null
  let status = 'NORMAL'
  let note = ''
  if (!product || !sku || Number(product.status) !== 2 || Number(sku.status) !== 1) {
    status = 'INVALID'
    note = '商品已下架或当前规格已失效'
  } else if (Number(sku.stockQuantity) <= 0) {
    status = 'SOLD_OUT'
    note = '当前规格已售罄'
  } else if (Number(sku.stockQuantity) < Number(item.quantity)) {
    status = 'STOCK_SHORT'
    note = `库存不足，当前仅剩 ${sku.stockQuantity} 件`
  }
  const currentPrice = sku ? Number(sku.salePrice) : 0
  const addedPrice = Number(item.priceWhenAdded ?? currentPrice)
  const images = product && color ? productColorImages(state, product.id, color.id) : []
  return {
    id: id(item.id),
    productId: id(product?.id ?? item.productId),
    skuId: id(item.skuId),
    productName: product?.productName || '已失效商品',
    colorName: color?.colorName || '',
    sizeName: size?.sizeName || '',
    image: images[0] || (product ? productMainImage(state, product.id) : null),
    price: money(currentPrice),
    originalPrice: money(addedPrice),
    quantity: Number(item.quantity),
    selected: Boolean(item.selected),
    status,
    note,
    stock: Number(sku?.stockQuantity || 0),
  }
}

function activeCartItems(state, customerId) {
  return state.cartItems
    .filter(
      (item) =>
        String(item.customerId) === String(customerId) &&
        Number(item.status) === 1 &&
        !item.deleted,
    )
    .sort((a, b) => Number(a.id) - Number(b.id))
}

function couponScopeLabel(scopeType) {
  return Number(scopeType) === 1
    ? '全场通用'
    : Number(scopeType) === 2
      ? '指定分类'
      : '指定场景'
}

function couponScopeMatches(state, coupon, selectedItems) {
  if (Number(coupon.scopeType) === 1) return true
  if (Number(coupon.scopeType) === 2) {
    return selectedItems.some(
      (item) => String(item.product?.categoryId) === String(coupon.categoryId),
    )
  }
  if (Number(coupon.scopeType) === 3) {
    const productIds = new Set(selectedItems.map((item) => String(item.product?.id)))
    return state.productScenes.some(
      (relation) =>
        Number(relation.status) === 1 &&
        String(relation.sceneId) === String(coupon.sceneId) &&
        productIds.has(String(relation.productId)),
    )
  }
  return false
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

function resolveCheckout(state, customerId, payload) {
  const address = customerAddresses(state, customerId).find(
    (item) => String(item.id) === String(payload.addressId),
  )
  if (!address) return { error: fail(400, '请选择有效的收货地址') }

  const cartItems = activeCartItems(state, customerId).filter(
    (item) => Boolean(item.selected),
  )
  if (!cartItems.length) return { error: fail(409, '购物袋中没有可结算商品') }

  const lines = []
  for (const cartItem of cartItems) {
    const view = cartItemView(state, cartItem)
    if (view.status !== 'NORMAL') {
      return {
        error: fail(409, `商品“${view.productName}”${view.note || '当前不可结算'}，请返回购物袋调整`),
      }
    }
    const sku = state.skus.find((entry) => String(entry.id) === String(cartItem.skuId))
    const product = state.products.find((entry) => String(entry.id) === String(sku?.productId))
    const unitPrice = Number(sku.salePrice)
    const baseAmount = roundMoney(unitPrice * Number(cartItem.quantity))
    lines.push({ cartItem, sku, product, view, unitPrice, baseAmount })
  }

  const productAmount = roundMoney(
    lines.reduce((total, line) => total + line.baseAmount, 0),
  )
  const coupons = state.userCoupons
    .filter((coupon) => String(coupon.customerId) === String(customerId))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((coupon) => {
      const status = effectiveCouponStatus(coupon)
      const template = state.couponTemplates.find(
        (item) => String(item.id) === String(coupon.templateId),
      )
      let usable = true
      let unavailableReason = null
      if (status === 2) {
        usable = false
        unavailableReason = '优惠券已被待支付订单占用'
      } else if (status === 3) {
        usable = false
        unavailableReason = '优惠券已使用'
      } else if (status === 4 || (coupon.validEnd && coupon.validEnd < nowText())) {
        usable = false
        unavailableReason = '优惠券已过期'
      } else if (productAmount < Number(coupon.thresholdAmount)) {
        usable = false
        unavailableReason = `未达到使用门槛 ¥${money(coupon.thresholdAmount)}`
      } else if (!couponScopeMatches(state, coupon, lines)) {
        usable = false
        unavailableReason =
          Number(coupon.scopeType) === 2 ? '仅限指定分类商品使用' : '仅限指定场景商品使用'
      }
      return {
        id: id(coupon.id),
        name: template?.templateName || '优惠券',
        amount: money(coupon.discountAmount),
        threshold: money(coupon.thresholdAmount),
        scopeType: Number(coupon.scopeType),
        scopeLabel: couponScopeLabel(coupon.scopeType),
        usable,
        unavailableReason,
      }
    })

  const requestedCoupon = coupons.find(
    (coupon) => String(coupon.id) === String(payload.userCouponId),
  )
  const appliedCoupon = requestedCoupon?.usable ? requestedCoupon : null
  const discountAmount = appliedCoupon
    ? roundMoney(Math.min(Number(appliedCoupon.amount), productAmount))
    : 0
  const shippingFee = 0
  const payableAmount = roundMoney(Math.max(0, productAmount - discountAmount + shippingFee))

  let allocatedDiscount = 0
  const items = lines.map((line, index) => {
    const isLast = index === lines.length - 1
    const lineDiscount =
      discountAmount > 0
        ? isLast
          ? roundMoney(discountAmount - allocatedDiscount)
          : roundMoney((line.baseAmount / productAmount) * discountAmount)
        : 0
    allocatedDiscount = roundMoney(allocatedDiscount + lineDiscount)
    return {
      cartItemId: id(line.cartItem.id),
      productId: id(line.product.id),
      skuId: id(line.sku.id),
      productName: line.product.productName,
      colorName: line.view.colorName,
      sizeName: line.view.sizeName,
      image: line.view.image,
      unitPrice: money(line.unitPrice),
      quantity: Number(line.cartItem.quantity),
      baseAmount: money(line.baseAmount),
      discountAmount: money(lineDiscount),
      paidAmount: money(line.baseAmount - lineDiscount),
    }
  })

  return {
    data: {
      address,
      lines,
      items,
      coupons,
      selectedCouponId: appliedCoupon?.id ?? null,
      productAmount: money(productAmount),
      discountAmount: money(discountAmount),
      shippingFee: money(shippingFee),
      payableAmount: money(payableAmount),
      giftEnabled: Boolean(payload.giftEnabled),
      giftPackType: payload.giftEnabled ? payload.giftPackType || null : null,
      giftMessage: payload.giftEnabled ? payload.giftMessage || null : null,
      hidePrice: Boolean(payload.hidePrice),
    },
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
    .filter(
      (item) =>
        String(item.orderId) === String(orderId) && !item.deleted,
    )
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((item) => orderItemView(item, options))
}

function orderSummaryView(state, order) {
  const logistics = state.logistics.find(
    (item) => String(item.orderId) === String(order.id),
  )
  return {
    id: id(order.id),
    orderNo: order.orderNo,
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
  const fullAddress = [
    order.provinceName,
    order.cityName,
    order.districtName,
    order.detailAddress,
  ]
    .filter(Boolean)
    .join(' ')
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
    fullAddress,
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

function afterSaleDetailView(state, afterSale, { customerVisible = true } = {}) {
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
  const images = state.afterSaleImages
    .filter((item) => String(item.afterSaleId) === String(afterSale.id))
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
    .map((item) => item.imageUrl)
  const events = state.afterSaleEvents
    .filter(
      (item) =>
        String(item.afterSaleId) === String(afterSale.id) &&
        (!customerVisible || Number(item.visibility) === 1),
    )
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
    }))
  const shipments = state.afterSaleShipments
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
    }))
  const refunds = state.refunds
    .filter((item) => String(item.afterSaleId) === String(afterSale.id))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((refund) => ({
      id: id(refund.id),
      refundNo: refund.refundNo,
      amount: money(refund.amount),
      refundResult: Number(refund.refundResult),
      failReason: refund.failReason ?? null,
      processedAt: refund.processedAt ?? null,
    }))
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
    images,
    events,
    shipments,
    refunds,
  }
}

function reviewView(state, review) {
  const orderItem = state.orderItems.find(
    (item) => String(item.id) === String(review.orderItemId),
  )
  const order = orderItem
    ? state.orders.find((item) => String(item.id) === String(orderItem.orderId))
    : state.orders.find((item) => String(item.id) === String(review.orderId))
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
    .sort((a, b) => Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) || Number(a.id) - Number(b.id))
    .map((item) => item.imageUrl)
  return {
    id: id(review.id),
    orderItemId: id(review.orderItemId),
    orderId: id(order?.id ?? null),
    orderNo: order?.orderNo ?? null,
    productId: id(review.reviewedProductId),
    skuId: id(review.reviewedSkuId),
    productName: orderItem?.productName || product?.productName || '',
    colorName: orderItem?.colorName || '',
    sizeName: orderItem?.sizeName || '',
    image: orderItem?.imageUrl || (product ? productMainImage(state, product.id) : null),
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

function addStockLog(state, sku, before, after, changeType, reason, bizNo, operatorType, operatorId) {
  const logId = nextId(state, 'stockLog')
  state.stockLogs.push({
    id: logId,
    businessNo: nextBusinessNo(state, 'STK'),
    skuId: sku.id,
    changeType,
    changeQuantity: after - before,
    beforeQuantity: before,
    afterQuantity: after,
    bizType: bizNo ? 'ORDER' : null,
    bizNo: bizNo || null,
    operatorType,
    operatorId,
    changeReason: reason,
    status: 1,
    createdAt: nowText(),
    updatedAt: nowText(),
  })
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

function activeAfterSaleQuantity(state, orderItemId, excludedAfterSaleId = null) {
  const activeStatuses = new Set([1, 3, 4, 5, 6, 7])
  return state.afterSaleItems
    .filter((item) => String(item.orderItemId) === String(orderItemId))
    .filter((item) => String(item.afterSaleId) !== String(excludedAfterSaleId))
    .filter((item) => Number(item.status) === 1)
    .filter((item) => {
      const afterSale = state.afterSales.find(
        (entry) => String(entry.id) === String(item.afterSaleId),
      )
      return afterSale && activeStatuses.has(Number(afterSale.status))
    })
    .reduce((total, item) => total + Number(item.quantity || 0), 0)
}

function restoreOrderCoupon(state, order) {
  if (!order.userCouponId) return
  const coupon = state.userCoupons.find(
    (item) => String(item.id) === String(order.userCouponId),
  )
  if (!coupon || Number(coupon.status) !== 3) return
  coupon.status = coupon.validEnd && coupon.validEnd < nowText() ? 4 : 1
  coupon.usedOrderId = null
  coupon.frozenOrderId = null
  coupon.updatedAt = nowText()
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

async function readUploadForm(request) {
  try {
    return { form: await request.formData() }
  } catch {
    return { error: fail(400, '未能读取上传文件，请重新选择图片') }
  }
}

function uploadedFilesFromForm(form, key) {
  const values = [...form.entries()]
    .filter(([entryKey]) => entryKey === key || entryKey.startsWith(`${key}[`))
    .map(([, value]) => value)
  return values.filter(
    (value) =>
      value &&
      typeof value === 'object' &&
      typeof value.arrayBuffer === 'function' &&
      typeof value.size === 'number',
  )
}

async function encodeUploadedFile(file, label) {
  const type = String(file.type || '').toLowerCase()
  if (!SUPPORTED_IMAGE_TYPES.has(type) || Number(file.size) > MAX_UPLOAD_BYTES) {
    return { error: fail(400, '演示模式仅支持 512 KB 以内的 JPG、PNG 或 WebP 图片') }
  }
  const buffer = await file.arrayBuffer()
  return {
    file: {
      url: `data:${type};base64,${arrayBufferToBase64(buffer)}`,
      originalName: file.name || label,
      size: Number(file.size || 0),
      fallback: false,
    },
  }
}

function publicProductForFilter(state, url) {
  const keyword = (queryValue(url, 'keyword') || '').trim().toLocaleLowerCase('zh-CN')
  const categoryId = queryValue(url, 'categoryId')
  const sceneId = queryValue(url, 'sceneId')
  const colorCategoryId = queryValue(url, 'colorCategoryId')
  const sizeName = queryValue(url, 'sizeName')
  const fabricCategoryId = queryValue(url, 'fabricCategoryId')
  const fitId = queryValue(url, 'fitId')
  const minPrice = queryValue(url, 'minPrice')
  const maxPrice = queryValue(url, 'maxPrice')

  return state.products.filter((product) => {
    if (Number(product.status) !== 2) return false
    if (
      keyword &&
      !`${product.productName} ${product.subtitle || ''} ${product.description || ''}`
        .toLocaleLowerCase('zh-CN')
        .includes(keyword)
    ) {
      return false
    }
    if (categoryId && String(product.categoryId) !== String(categoryId)) return false
    if (fabricCategoryId && String(product.fabricCategoryId) !== String(fabricCategoryId)) {
      return false
    }
    if (fitId && String(product.fitId) !== String(fitId)) return false
    if (
      sceneId &&
      !state.productScenes.some(
        (item) =>
          String(item.productId) === String(product.id) &&
          String(item.sceneId) === String(sceneId) &&
          Number(item.status) === 1,
      )
    ) {
      return false
    }
    if (
      colorCategoryId &&
      !productActiveColors(state, product.id).some(
        (color) => String(color.colorCategoryId) === String(colorCategoryId),
      )
    ) {
      return false
    }
    if (
      sizeName &&
      !productActiveSizes(state, product.id).some(
        (size) => String(size.sizeName) === String(sizeName),
      )
    ) {
      return false
    }
    const price = productMinPrice(state, product.id)
    if (minPrice !== null && price !== null && price < Number(minPrice)) return false
    if (maxPrice !== null && price !== null && price > Number(maxPrice)) return false
    return true
  })
}

function salesQuantityByProduct(state) {
  const paidOrders = new Map(
    state.orders
      .filter((order) => Number(order.paymentStatus) === 2)
      .map((order) => [String(order.id), order]),
  )
  const totals = new Map()
  for (const item of state.orderItems) {
    if (!paidOrders.has(String(item.orderId))) continue
    const key = String(item.productId)
    totals.set(key, (totals.get(key) || 0) + Number(item.quantity || 0))
  }
  return totals
}

function selectFilesFromForm(form) {
  return [...form.entries()]
    .filter(([key]) => key === 'files' || /^files(?:\[\d+\])?$/.test(key) || key.startsWith('files['))
    .map(([, value]) => value)
    .filter(
      (value) =>
        value &&
        typeof value === 'object' &&
        typeof value.arrayBuffer === 'function' &&
        typeof value.size === 'number',
    )
}

function orderVoView(state, order) {
  return {
    id: id(order.id),
    orderNo: order.orderNo,
    status: Number(order.status),
    paymentStatus: Number(order.paymentStatus),
    productAmount: money(order.productAmount),
    discountAmount: money(order.discountAmount),
    shippingFee: money(order.shippingFee),
    payableAmount: money(order.payableAmount),
    receiverName: order.receiverName,
    receiverMobile: order.receiverMobile,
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
    expireAt: order.expireAt ?? null,
    paidAt: order.paidAt ?? null,
    createdAt: order.createdAt,
    items: orderItemsFor(state, order.id),
  }
}

export function createFrontHandlers() {
  return [
    {
      method: 'GET',
      path: '/api/customer/auth/captchas',
      handle: () =>
        ok({
          captchaId: CAPTCHA_ID,
          imageBase64: captchaImage(),
          expiresInSeconds: 300,
        }),
    },
    {
      method: 'POST',
      path: '/api/customer/auth/smsCodes',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        if (!/^1\d{10}$/.test(String(payload.phone || ''))) {
          return fail(400, '请输入正确的 11 位手机号')
        }
        const scene = String(payload.scene || '').toUpperCase()
        if (!['REGISTER', 'RESET'].includes(scene)) {
          return fail(400, '短信验证码场景不正确')
        }
        if (
          scene === 'RESET' &&
          !state.customers.some((customer) => String(customer.phone) === String(payload.phone))
        ) {
          return fail(404, '该手机号尚未注册')
        }
        return ok({ mockCode: MOCK_SMS_CODE, cooldownSeconds: 60, expiresInSeconds: 300 })
      },
    },
    {
      method: 'POST',
      path: '/api/customer/auth/registrations',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        if (!/^1\d{10}$/.test(String(payload.phone || ''))) {
          return fail(400, '请输入正确的 11 位手机号')
        }
        if (payload.smsCode !== MOCK_SMS_CODE) return fail(400, '短信验证码错误或已失效')
        if (String(payload.password || '').length < 8 || String(payload.password).length > 64) {
          return fail(400, '密码长度应为 8 至 64 位')
        }
        if (state.customers.some((customer) => customer.phone === payload.phone)) {
          return fail(409, '该手机号已注册')
        }
        const customerId = nextId(state, 'customer')
        const customer = {
          id: customerId,
          businessNo: nextBusinessNo(state, 'C'),
          phone: payload.phone,
          nickname: `正装会员${String(payload.phone).slice(-4)}`,
          avatarUrl: null,
          gender: 3,
          birthday: null,
          password: payload.password,
          status: 1,
          createdAt: nowText(),
          updatedAt: nowText(),
          lastLoginAt: nowText(),
        }
        state.customers.push(customer)
        const template = state.couponTemplates.find(
          (item) =>
            Number(item.issueType) === 2 &&
            Number(item.status) === 2 &&
            Number(item.claimedQuantity || 0) < Number(item.totalQuantity || 0),
        )
        if (template) {
          const couponId = nextId(state, 'coupon')
          state.userCoupons.push({
            id: couponId,
            businessNo: nextBusinessNo(state, 'UC'),
            couponNo: nextBusinessNo(state, 'UCN'),
            customerId,
            templateId: template.id,
            sourceType: 2,
            sourceOperatorId: null,
            thresholdAmount: Number(template.thresholdAmount),
            discountAmount: Number(template.discountAmount),
            scopeType: Number(template.scopeType),
            categoryId: template.categoryId ?? null,
            sceneId: template.sceneId ?? null,
            validStart: template.validStart,
            validEnd: template.validEnd,
            claimedAt: nowText(),
            frozenOrderId: null,
            usedOrderId: null,
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
          template.claimedQuantity = Number(template.claimedQuantity || 0) + 1
        }
        return ok(sessionFor(customer), '注册并登录成功')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/auth/passwordResets',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        if (!/^1\d{10}$/.test(String(payload.phone || ''))) {
          return fail(400, '请输入正确的 11 位手机号')
        }
        if (payload.smsCode !== MOCK_SMS_CODE) return fail(400, '短信验证码错误或已失效')
        if (String(payload.password || '').length < 8 || String(payload.password).length > 64) {
          return fail(400, '密码长度应为 8 至 64 位')
        }
        const customer = state.customers.find((item) => item.phone === payload.phone)
        if (!customer) return fail(404, '该手机号尚未注册')
        if (Number(customer.status) !== 1) return fail(403, '账号已停用，请联系运营管理员')
        customer.password = payload.password
        customer.updatedAt = nowText()
        return ok(null, '密码已重置')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/auth/sessions',
      handle: async ({ request, state }) => {
        const payload = await readJson(request)
        if (payload.captchaId !== CAPTCHA_ID || String(payload.captchaCode || '').trim().toUpperCase() !== CAPTCHA_CODE) {
          return fail(400, '图形验证码错误')
        }
        const account = String(payload.account || payload.phone || '').trim()
        const customer = state.customers.find((item) => item.phone === account)
        if (!customer || customer.password !== payload.password) {
          return fail(400, '手机号或密码错误')
        }
        if (Number(customer.status) !== 1) return fail(403, '账号已停用，请联系运营管理员')
        customer.lastLoginAt = nowText()
        customer.updatedAt = nowText()
        return ok(sessionFor(customer), '登录成功')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/auth/sessions/renew',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        return ok({ token: tokenFor(auth.customer), expiresAt: addMinutesText(120) })
      },
    },
    {
      method: 'POST',
      path: '/api/customer/auth/sessions/logout',
      handle: () => ok(null, '已退出登录'),
    },
    {
      method: 'GET',
      path: '/api/customer/account/profile',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        return ok(profileView(auth.customer))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/profile',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        if (payload.phone && String(payload.phone) !== String(auth.customer.phone)) {
          return fail(400, '手机号为登录凭证，不能在此修改')
        }
        if (payload.nickname !== undefined) {
          const nickname = String(payload.nickname).trim()
          if (!nickname) return fail(400, '昵称不能为空')
          if (nickname.length > 64) return fail(400, '昵称不能超过 64 个字符')
          auth.customer.nickname = nickname
        }
        if (payload.avatarUrl !== undefined) {
          if (payload.avatarUrl && String(payload.avatarUrl).length > 1024 * 1024) {
            return fail(400, '头像地址过长')
          }
          auth.customer.avatarUrl = payload.avatarUrl || null
        }
        if (payload.gender !== undefined) {
          const gender = Number(payload.gender)
          if (![1, 2, 3].includes(gender)) return fail(400, '性别选项不正确')
          auth.customer.gender = gender
        }
        if (payload.birthday !== undefined) {
          const birthday = payload.birthday || null
          if (birthday && !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
            return fail(400, '生日格式应为 YYYY-MM-DD')
          }
          auth.customer.birthday = birthday
        }
        auth.customer.updatedAt = nowText()
        return ok(profileView(auth.customer), '个人资料已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/avatar',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const { form, error } = await readUploadForm(request)
        if (error) return error
        const file = uploadedFilesFromForm(form, 'file')[0]
        if (!file) return fail(400, '请选择需要上传的头像图片')
        const encoded = await encodeUploadedFile(file, '头像')
        if (encoded.error) return encoded.error
        return ok(encoded.file, '头像已上传')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/account/addresses',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        return ok(customerAddresses(state, auth.customer.id).map(addressView))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/addresses',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const receiverName = String(payload.receiverName || '').trim()
        const mobile = String(payload.mobile || '').trim()
        const detailAddress = String(payload.detailAddress || '').trim()
        if (!receiverName) return fail(400, '请输入收货人姓名')
        if (receiverName.length > 64) return fail(400, '收货人姓名过长')
        if (!/^1\d{10}$/.test(mobile)) return fail(400, '请输入正确的收货手机号')
        for (const [field, message] of [
          ['provinceCode', '请选择省份'],
          ['provinceName', '请选择省份'],
          ['cityCode', '请选择城市'],
          ['cityName', '请选择城市'],
          ['districtCode', '请选择区县'],
          ['districtName', '请选择区县'],
        ]) {
          if (!String(payload[field] || '').trim()) return fail(400, message)
        }
        if (!detailAddress) return fail(400, '请输入详细地址')
        if (detailAddress.length > 255) return fail(400, '详细地址过长')
        const owned = customerAddresses(state, auth.customer.id)
        let address = payload.id
          ? owned.find((item) => String(item.id) === String(payload.id))
          : null
        if (payload.id && !address) return fail(404, '地址不存在或无权操作')
        const makeDefault = Boolean(payload.defaultAddress)
        if (!address) {
          address = {
            id: nextId(state, 'address'),
            businessNo: nextBusinessNo(state, 'ADDR'),
            customerId: auth.customer.id,
            status: 1,
            isDefault: 0,
            createdAt: nowText(),
            lastUsedAt: null,
          }
          state.addresses.push(address)
        }
        Object.assign(address, {
          receiverName,
          mobile,
          provinceCode: payload.provinceCode,
          provinceName: payload.provinceName,
          cityCode: payload.cityCode,
          cityName: payload.cityName,
          districtCode: payload.districtCode,
          districtName: payload.districtName,
          detailAddress,
          postalCode: payload.postalCode || null,
          isDefault: makeDefault ? 1 : 0,
          updatedAt: nowText(),
        })
        if (makeDefault) {
          for (const other of owned) {
            if (String(other.id) !== String(address.id)) other.isDefault = 0
          }
        }
        const remaining = customerAddresses(state, auth.customer.id)
        if (remaining.length && !remaining.some((item) => Boolean(item.isDefault))) {
          remaining[0].isDefault = 1
        }
        return ok(addressView(address), '地址已保存')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/addresses/delete',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const address = customerAddresses(state, auth.customer.id).find(
          (item) => String(item.id) === String(payload.id),
        )
        if (!address) return fail(404, '地址不存在或无权操作')
        const wasDefault = Boolean(address.isDefault)
        address.deleted = true
        address.isDefault = 0
        address.updatedAt = nowText()
        const remaining = customerAddresses(state, auth.customer.id)
        if (wasDefault && remaining.length) remaining[0].isDefault = 1
        return ok(null, '地址已删除')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/account/preferences',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        return ok(preferenceView(state, auth.customer.id))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/preferences',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        if (
          payload.heightCm !== null &&
          payload.heightCm !== undefined &&
          (Number(payload.heightCm) < 100 || Number(payload.heightCm) > 230)
        ) {
          return fail(400, '身高范围不正确')
        }
        if (
          payload.weightKg !== null &&
          payload.weightKg !== undefined &&
          (Number(payload.weightKg) < 30 || Number(payload.weightKg) > 200)
        ) {
          return fail(400, '体重范围不正确')
        }
        if (payload.fitPreferenceId) {
          const fit = dictionaryFind(state, 'FIT', payload.fitPreferenceId)
          if (!fit || Number(fit.status) !== 1) return fail(400, '版型偏好不正确')
        }
        if (String(payload.colorPreferenceText || '').length > 255) {
          return fail(400, '颜色偏好过长')
        }
        const sizes = Array.isArray(payload.sizes) ? payload.sizes : []
        for (const size of sizes) {
          const category = dictionaryFind(state, 'CATEGORY', size.categoryId)
          if (!category || Number(category.status) !== 1 || !String(size.sizeName || '').trim()) {
            return fail(400, '常用尺码不正确')
          }
        }
        let preference = state.preferences.find(
          (item) => String(item.customerId) === String(auth.customer.id),
        )
        if (!preference) {
          preference = {
            id: nextId(state, 'preference'),
            businessNo: nextBusinessNo(state, 'PREF'),
            customerId: auth.customer.id,
            status: 1,
            createdAt: nowText(),
          }
          state.preferences.push(preference)
        }
        Object.assign(preference, {
          heightCm: payload.heightCm ?? null,
          weightKg: payload.weightKg ?? null,
          fitPreferenceId: payload.fitPreferenceId ?? null,
          colorPreferenceText: payload.colorPreferenceText || '',
          updatedAt: nowText(),
        })
        state.preferenceSizes = state.preferenceSizes.filter(
          (item) => String(item.customerId) !== String(auth.customer.id),
        )
        sizes.forEach((size) => {
          state.preferenceSizes.push({
            id: nextId(state, 'preferenceSize'),
            businessNo: nextBusinessNo(state, 'PSIZE'),
            customerId: auth.customer.id,
            categoryId: Number(size.categoryId),
            sizeName: String(size.sizeName).trim(),
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
        })
        return ok(preferenceView(state, auth.customer.id), '偏好档案已保存')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/account/productFavorites',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const rows = state.productFavorites
          .filter(
            (item) =>
              String(item.customerId) === String(auth.customer.id) &&
              Number(item.status) === 1,
          )
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((item) => productFavoriteView(state, item))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/productFavorites',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const product = state.products.find(
          (item) =>
            String(item.id) === String(payload.id) && Number(item.status) === 2,
        )
        if (!product) return fail(404, '商品不存在或已下架')
        const existing = state.productFavorites.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.productId) === String(product.id),
        )
        if (existing) {
          existing.status = 1
          existing.updatedAt = nowText()
        } else {
          state.productFavorites.push({
            id: nextId(state, 'favorite'),
            businessNo: nextBusinessNo(state, 'PF'),
            customerId: auth.customer.id,
            productId: product.id,
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
        }
        return ok(null, '已加入商品收藏')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/productFavorites/cancel',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const favorite = state.productFavorites.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.productId) === String(payload.id) &&
            Number(item.status) === 1,
        )
        if (favorite) {
          favorite.status = 2
          favorite.updatedAt = nowText()
        }
        return ok(null, '已取消商品收藏')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/account/outfitFavorites',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const rows = state.outfitFavorites
          .filter(
            (item) =>
              String(item.customerId) === String(auth.customer.id) &&
              Number(item.status) === 1,
          )
          .sort((a, b) => Number(b.id) - Number(a.id))
          .map((item) => outfitFavoriteView(state, item))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/outfitFavorites',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const content = state.contents.find(
          (item) =>
            String(item.id) === String(payload.id) &&
            Number(item.contentType) === 3 &&
            contentActive(item),
        )
        if (!content) return fail(404, '搭配不存在或已下线')
        const existing = state.outfitFavorites.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.sourceContentId) === String(content.id) &&
            Number(item.status) === 1,
        )
        if (!existing) {
          const favoriteId = nextId(state, 'outfitFavorite')
          state.outfitFavorites.push({
            id: favoriteId,
            businessNo: nextBusinessNo(state, 'OF'),
            customerId: auth.customer.id,
            sourceContentId: content.id,
            sourceVersion: Number(content.publishVersion || 1),
            outfitName: content.title,
            outfitSummary: content.summary || content.subtitle || '',
            coverUrl: content.coverUrl || null,
            sceneId: content.sceneId ?? null,
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
          contentProductIds(state, content.id).forEach((productId, index) => {
            state.outfitFavoriteItems.push({
              id: nextId(state, 'outfitFavoriteItem'),
              businessNo: nextBusinessNo(state, 'OFI'),
              outfitFavoriteId: favoriteId,
              productId: Number(productId),
              sortNo: index,
              status: 1,
              createdAt: nowText(),
              updatedAt: nowText(),
            })
          })
        }
        return ok(null, '已收藏该搭配')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/account/outfitFavorites/cancel',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const favorite = state.outfitFavorites.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.sourceContentId) === String(payload.id) &&
            Number(item.status) === 1,
        )
        if (favorite) {
          favorite.status = 2
          favorite.updatedAt = nowText()
          state.outfitFavoriteItems
            .filter((item) => String(item.outfitFavoriteId) === String(favorite.id))
            .forEach((item) => {
              item.status = 2
              item.updatedAt = nowText()
            })
        }
        return ok(null, '已取消搭配收藏')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/dictionaries',
      handle: ({ state, url }) => {
        const types = queryValues(url, 'types').map((item) => item.toUpperCase())
        const rows = state.dictionaries
          .filter(
            (item) =>
              Number(item.status) === 1 &&
              (!types.length || types.includes(item.dictType)),
          )
          .sort(
            (a, b) =>
              String(a.dictType).localeCompare(String(b.dictType)) ||
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
          .map((item) => dictionaryView(item))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products',
      handle: ({ state, url }) => {
        const filtered = publicProductForFilter(state, url)
        const sort = queryValue(url, 'sort') || 'recommended'
        const sales = salesQuantityByProduct(state)
        const priceOf = (product) => productMinPrice(state, product.id) ?? Number.MAX_SAFE_INTEGER
        const sorted = [...filtered]
        if (sort === 'latest') {
          sorted.sort(
            (a, b) =>
              String(b.listedAt || b.createdAt).localeCompare(
                String(a.listedAt || a.createdAt),
              ) || Number(b.id) - Number(a.id),
          )
        } else if (sort === 'sales' || sort === 'salesDesc') {
          sorted.sort(
            (a, b) =>
              (sales.get(String(b.id)) || 0) - (sales.get(String(a.id)) || 0) ||
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
        } else if (sort === 'priceAsc' || sort === 'price_asc' || sort === 'price-asc') {
          sorted.sort((a, b) => priceOf(a) - priceOf(b) || Number(a.id) - Number(b.id))
        } else if (sort === 'priceDesc' || sort === 'price_desc' || sort === 'price-desc') {
          sorted.sort((a, b) => priceOf(b) - priceOf(a) || Number(a.id) - Number(b.id))
        } else {
          sorted.sort(
            (a, b) =>
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
        }
        const result = paged(sorted, url, 12)
        result.content = result.content.map((product) => productSummaryView(state, product))
        return ok(result)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products/filters',
      handle: ({ state }) => {
        const options = (dictType) =>
          activeDictionaries(state, dictType).map((item) => ({
            id: id(item.id),
            code: item.itemCode,
            label: item.itemName,
            extraText: item.extraText ?? null,
          }))
        const sizes = [
          ...new Set(
            state.productSizes
              .filter(
                (size) =>
                  Number(size.status) === 1 &&
                  state.products.some(
                    (product) =>
                      String(product.id) === String(size.productId) &&
                      Number(product.status) === 2,
                  ),
              )
              .map((size) => size.sizeName),
          ),
        ].sort((a, b) => {
          const numberA = Number(a)
          const numberB = Number(b)
          if (Number.isFinite(numberA) && Number.isFinite(numberB)) return numberA - numberB
          return String(a).localeCompare(String(b))
        })
        return ok({
          scenes: options('SCENE'),
          colors: options('COLOR_CATEGORY'),
          fabrics: options('FABRIC'),
          fits: options('FIT'),
          sizes,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products/byIds',
      handle: ({ state, url }) => {
        const ids = queryValues(url, 'ids')
        const byId = new Map(state.products.map((product) => [String(product.id), product]))
        const rows = ids
          .map((productId) => byId.get(String(productId)))
          .filter((product) => product && Number(product.status) === 2)
          .map((product) => productSummaryView(state, product))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products/:productId',
      handle: ({ state, params }) => {
        const product = state.products.find(
          (item) =>
            String(item.id) === String(params.productId) && Number(item.status) === 2,
        )
        if (!product) return fail(404, '商品不存在或已下架')
        return ok(productDetailView(state, product))
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products/:productId/similar',
      handle: ({ state, params }) => {
        const product = state.products.find(
          (item) =>
            String(item.id) === String(params.productId) && Number(item.status) === 2,
        )
        if (!product) return fail(404, '商品不存在或已下架')
        const scenes = new Set(
          state.productScenes
            .filter(
              (item) =>
                String(item.productId) === String(product.id) && Number(item.status) === 1,
            )
            .map((item) => String(item.sceneId)),
        )
        const candidates = state.products
          .filter(
            (item) =>
              String(item.id) !== String(product.id) && Number(item.status) === 2,
          )
          .map((item) => {
            const itemScenes = state.productScenes
              .filter(
                (relation) =>
                  String(relation.productId) === String(item.id) &&
                  Number(relation.status) === 1,
              )
              .map((relation) => String(relation.sceneId))
            let score = itemScenes.filter((sceneId) => scenes.has(sceneId)).length * 3
            if (String(item.categoryId) === String(product.categoryId)) score += 2
            if (String(item.fitId) === String(product.fitId)) score += 1
            if (String(item.fabricCategoryId) === String(product.fabricCategoryId)) score += 1
            return { item, score }
          })
          .sort(
            (a, b) =>
              b.score - a.score ||
              Number(a.item.sortNo ?? 0) - Number(b.item.sortNo ?? 0) ||
              Number(a.item.id) - Number(b.item.id),
          )
          .slice(0, 6)
          .map(({ item }) => productSummaryView(state, item))
        return ok(candidates)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/products/:productId/reviews',
      handle: ({ state, params }) => {
        const product = state.products.find(
          (item) =>
            String(item.id) === String(params.productId) && Number(item.status) === 2,
        )
        if (!product) return fail(404, '商品不存在或已下架')
        const rows = state.reviews
          .filter(
            (review) =>
              String(review.reviewedProductId) === String(product.id) &&
              Number(review.status) === 1,
          )
          .sort(
            (a, b) =>
              String(b.createdAt).localeCompare(String(a.createdAt)) ||
              Number(b.id) - Number(a.id),
          )
          .map((review) => reviewView(state, review))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/announcements',
      handle: ({ state }) =>
        ok(
          state.contents
            .filter((item) => Number(item.contentType) === 4 && contentActive(item))
            .sort(
              (a, b) =>
                Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
                Number(a.id) - Number(b.id),
            )
            .map((item) => contentView(state, item)),
        ),
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/announcements/history',
      handle: ({ state }) => {
        const now = nowText()
        return ok(
          state.contents
            .filter(
              (item) =>
                Number(item.contentType) === 4 &&
                (Number(item.status) === 3 ||
                  (Number(item.status) === 2 && item.endAt && item.endAt < now)),
            )
            .sort(
              (a, b) =>
                String(b.endAt || b.updatedAt).localeCompare(
                  String(a.endAt || a.updatedAt),
                ) || Number(b.id) - Number(a.id),
            )
            .map((item) => contentView(state, item)),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/announcements/:id',
      handle: ({ state, params }) => {
        const content = state.contents.find(
          (item) =>
            String(item.id) === String(params.id) &&
            Number(item.contentType) === 4 &&
            [2, 3].includes(Number(item.status)),
        )
        if (!content) return fail(404, '公告不存在或已下线')
        return ok(contentView(state, content))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/catalog/content/announcements/:id/read',
      handle: async ({ request, state, params }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const content = state.contents.find(
          (item) =>
            String(item.id) === String(params.id) &&
            Number(item.contentType) === 4 &&
            [2, 3].includes(Number(item.status)),
        )
        if (!content) return fail(404, '公告不存在或已下线')
        const existing = state.announcementReads.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.contentId) === String(content.id),
        )
        if (!existing) {
          state.announcementReads.push({
            id: nextId(state, 'announcementRead'),
            businessNo: nextBusinessNo(state, 'CAR'),
            customerId: auth.customer.id,
            contentId: content.id,
            readAt: nowText(),
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
        } else {
          existing.readAt = nowText()
          existing.updatedAt = nowText()
        }
        return ok(null)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/unreadCount',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const active = state.contents.filter(
          (item) => Number(item.contentType) === 4 && contentActive(item),
        )
        const readIds = new Set(
          state.announcementReads
            .filter((item) => String(item.customerId) === String(auth.customer.id))
            .map((item) => String(item.contentId)),
        )
        return ok(active.filter((item) => !readIds.has(String(item.id))).length)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/readAnnouncementIds',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const ids = state.announcementReads
          .filter((item) => String(item.customerId) === String(auth.customer.id))
          .map((item) => id(item.contentId))
        return ok([...new Set(ids)])
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/home',
      handle: ({ state }) =>
        ok(
          state.contents
            .filter((item) => Number(item.contentType) === 1 && contentActive(item))
            .sort(
              (a, b) =>
                Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
                Number(a.id) - Number(b.id),
            )
            .map((item) => contentView(state, item)),
        ),
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/scenes/:slug/outfits',
      handle: ({ state, params }) => {
        const slug = String(params.slug || '').toLowerCase()
        const scene = state.dictionaries.find(
          (item) =>
            item.dictType === 'SCENE' &&
            Number(item.status) === 1 &&
            String(item.itemCode).toLowerCase() === slug,
        )
        if (!scene) return fail(404, '场景不存在')
        const rows = state.contents
          .filter(
            (item) =>
              Number(item.contentType) === 3 &&
              String(item.sceneId) === String(scene.id) &&
              contentActive(item),
          )
          .sort(
            (a, b) =>
              Number(a.sortNo ?? 0) - Number(b.sortNo ?? 0) ||
              Number(a.id) - Number(b.id),
          )
          .map((item) => contentView(state, item))
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/scenes/:slug',
      handle: ({ state, params }) => {
        const slug = String(params.slug || '').toLowerCase()
        const scene = state.dictionaries.find(
          (item) =>
            item.dictType === 'SCENE' &&
            Number(item.status) === 1 &&
            String(item.itemCode).toLowerCase() === slug,
        )
        if (!scene) return fail(404, '场景不存在')
        const content = state.contents.find(
          (item) =>
            Number(item.contentType) === 2 &&
            String(item.sceneId) === String(scene.id) &&
            contentActive(item),
        )
        if (!content) return fail(404, '场景内容暂不可用')
        return ok(contentView(state, content))
      },
    },
    {
      method: 'GET',
      path: '/api/customer/catalog/content/outfits/:id',
      handle: ({ state, params }) => {
        const content = state.contents.find(
          (item) =>
            String(item.id) === String(params.id) &&
            Number(item.contentType) === 3 &&
            contentActive(item),
        )
        if (!content) return fail(404, '搭配不存在或已下线')
        return ok(contentView(state, content))
      },
    },
    {
      method: 'GET',
      path: '/api/customer/coupons/public',
      handle: ({ state, url }) => {
        const now = nowText()
        const scopeType = queryValue(url, 'scopeType')
        const statusFilter = queryValue(url, 'status')
        const expiring = queryValue(url, 'expiring') === 'true'
        const rows = state.couponTemplates
          .filter((template) => Number(template.issueType) === 1 && Number(template.status) === 2)
          .filter((template) => {
            if (statusFilter === '4') return template.validEnd && template.validEnd < now
            if (template.validEnd && template.validEnd < now) return false
            return !template.validStart || template.validStart <= now
          })
          .filter((template) => !scopeType || Number(template.scopeType) === Number(scopeType))
          .filter((template) => {
            if (!expiring) return true
            const days =
              (new Date(template.validEnd.replace(' ', 'T')).getTime() - Date.now()) /
              (24 * 60 * 60 * 1000)
            return days >= 0 && days <= 7
          })
          .sort((a, b) => Number(a.id) - Number(b.id))
          .map(couponTemplateView)
        return ok(rows)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/coupons/mine',
      handle: ({ request, state, url }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const scopeType = queryValue(url, 'scopeType')
        const status = queryValue(url, 'status')
        const expiring = queryValue(url, 'expiring') === 'true'
        const rows = state.userCoupons
          .filter((coupon) => String(coupon.customerId) === String(auth.customer.id))
          .filter((coupon) => !scopeType || Number(coupon.scopeType) === Number(scopeType))
          .map((coupon) => ({ coupon, view: userCouponView(state, coupon) }))
          .filter(({ view }) => (!status ? true : Number(view.status) === Number(status)))
          .filter(({ view }) => {
            if (!expiring) return true
            const days =
              (new Date(view.validEnd.replace(' ', 'T')).getTime() - Date.now()) /
              (24 * 60 * 60 * 1000)
            return days >= 0 && days <= 7
          })
          .sort((a, b) => Number(b.coupon.id) - Number(a.coupon.id))
          .map(({ view }) => view)
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/coupons/claim',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const template = state.couponTemplates.find(
          (item) => String(item.id) === String(payload.id),
        )
        if (
          !template ||
          Number(template.issueType) !== 1 ||
          Number(template.status) !== 2 ||
          (template.validEnd && template.validEnd < nowText())
        ) {
          return fail(409, '优惠券当前不可领取')
        }
        if (Number(template.claimedQuantity || 0) >= Number(template.totalQuantity || 0)) {
          return fail(409, '优惠券已领完')
        }
        const userCount = state.userCoupons.filter(
          (coupon) =>
            String(coupon.customerId) === String(auth.customer.id) &&
            String(coupon.templateId) === String(template.id),
        ).length
        if (userCount >= Number(template.perUserLimit || 1)) {
          return fail(409, '已达该优惠券的领取上限')
        }
        const couponId = nextId(state, 'coupon')
        const coupon = {
          id: couponId,
          businessNo: nextBusinessNo(state, 'UC'),
          couponNo: nextBusinessNo(state, 'UCN'),
          customerId: auth.customer.id,
          templateId: template.id,
          sourceType: 1,
          sourceOperatorId: null,
          thresholdAmount: Number(template.thresholdAmount),
          discountAmount: Number(template.discountAmount),
          scopeType: Number(template.scopeType),
          categoryId: template.categoryId ?? null,
          sceneId: template.sceneId ?? null,
          validStart: template.validStart,
          validEnd: template.validEnd,
          claimedAt: nowText(),
          frozenOrderId: null,
          usedOrderId: null,
          status: 1,
          createdAt: nowText(),
          updatedAt: nowText(),
        }
        state.userCoupons.push(coupon)
        template.claimedQuantity = Number(template.claimedQuantity || 0) + 1
        return ok(userCouponView(state, coupon), '优惠券领取成功')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/reviews',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const rows = state.reviews
          .filter(
            (review) =>
              String(review.customerId) === String(auth.customer.id) &&
              Number(review.status) === 1,
          )
          .sort(
            (a, b) =>
              String(b.createdAt).localeCompare(String(a.createdAt)) ||
              Number(b.id) - Number(a.id),
          )
          .map((review) => reviewView(state, review))
        return ok(rows)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/reviews',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(payload.orderId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!order) return fail(404, '订单不存在或无权操作')
        if (Number(order.status) !== 4) return fail(409, '仅已完成订单可以评价')
        const orderItem = state.orderItems.find(
          (item) =>
            String(item.id) === String(payload.orderItemId) &&
            String(item.orderId) === String(order.id),
        )
        if (!orderItem) return fail(400, '评价商品行不属于当前订单')
        const rating = Number(payload.rating)
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return fail(400, '评分应为 1 至 5 星')
        }
        const content = String(payload.content || '').trim()
        if (content.length < 10 || content.length > 2000) {
          return fail(400, '评价内容需为 10 至 2000 字')
        }
        if (
          payload.fitFeedback !== null &&
          payload.fitFeedback !== undefined &&
          ![1, 2, 3].includes(Number(payload.fitFeedback))
        ) {
          return fail(400, '版型反馈不正确')
        }
        if (
          payload.sizeAdvice !== null &&
          payload.sizeAdvice !== undefined &&
          ![1, 2, 3].includes(Number(payload.sizeAdvice))
        ) {
          return fail(400, '尺码建议不正确')
        }
        if (state.reviews.some((review) => String(review.orderItemId) === String(orderItem.id))) {
          return fail(409, '该商品已评价，不能重复提交')
        }
        const imageUrls = Array.isArray(payload.imageUrls) ? payload.imageUrls : []
        if (imageUrls.length > 6) return fail(400, '评价图片最多 6 张')
        const reviewId = nextId(state, 'review')
        state.reviews.push({
          id: reviewId,
          businessNo: nextBusinessNo(state, 'REV'),
          reviewNo: nextBusinessNo(state, 'REVN'),
          customerId: auth.customer.id,
          orderItemId: orderItem.id,
          orderId: order.id,
          reviewedProductId: orderItem.productId,
          reviewedSkuId: orderItem.skuId,
          rating,
          reviewContent: content,
          heightCm: payload.heightCm ?? null,
          weightKg: payload.weightKg ?? null,
          fitFeedback: payload.fitFeedback ?? null,
          sizeAdvice: payload.sizeAdvice ?? null,
          status: 1,
          createdAt: nowText(),
          updatedAt: nowText(),
        })
        imageUrls.forEach((url, index) => {
          state.reviewImages.push({
            id: nextId(state, 'reviewImage'),
            businessNo: nextBusinessNo(state, 'RVI'),
            reviewId,
            imageUrl: String(url),
            sortNo: index,
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
        })
        return ok(id(reviewId), '评价已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/files',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const { form, error } = await readUploadForm(request)
        if (error) return error
        const scene = String(form.get('scene') || '')
        if (!['afterSale', 'review'].includes(scene)) {
          return fail(400, '上传场景不正确')
        }
        const files = selectFilesFromForm(form)
        if (!files.length) return fail(400, '请选择需要上传的图片')
        if (files.length > 6) return fail(400, '最多上传 6 张图片')
        const uploaded = []
        for (const file of files) {
          const encoded = await encodeUploadedFile(file, scene === 'review' ? '评价图片' : '售后凭证')
          if (encoded.error) return encoded.error
          uploaded.push(encoded.file)
        }
        return ok(uploaded, '图片已上传')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/cart',
      handle: ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        return ok(
          activeCartItems(state, auth.customer.id).map((item) =>
            cartItemView(state, item),
          ),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/customer/cart',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const quantity = Number(payload.quantity)
        if (!Number.isInteger(quantity) || quantity < 1) {
          return fail(400, '购买数量至少为 1')
        }
        const sku = state.skus.find(
          (item) =>
            String(item.id) === String(payload.skuId) && Number(item.status) === 1,
        )
        if (!sku) return fail(404, '商品规格不存在或已失效')
        const product = state.products.find(
          (item) =>
            String(item.id) === String(sku.productId) && Number(item.status) === 2,
        )
        if (!product) return fail(409, '商品已下架，无法加入购物袋')
        const existing = state.cartItems.find(
          (item) =>
            String(item.customerId) === String(auth.customer.id) &&
            String(item.skuId) === String(sku.id) &&
            Number(item.status) === 1 &&
            !item.deleted,
        )
        const nextQuantity = Number(existing?.quantity || 0) + quantity
        if (Number(sku.stockQuantity) < nextQuantity) {
          return fail(409, `库存不足，当前仅剩 ${sku.stockQuantity} 件`)
        }
        if (existing) {
          existing.quantity = nextQuantity
          existing.selected = 1
          existing.updatedAt = nowText()
        } else {
          state.cartItems.push({
            id: nextId(state, 'cart'),
            businessNo: nextBusinessNo(state, 'CART'),
            customerId: auth.customer.id,
            skuId: sku.id,
            quantity,
            selected: 1,
            priceWhenAdded: Number(sku.salePrice),
            status: 1,
            createdAt: nowText(),
            updatedAt: nowText(),
          })
        }
        return ok(null, '已加入购物袋')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/cart/quantity',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const quantity = Number(payload.quantity)
        if (!Number.isInteger(quantity) || quantity < 1) {
          return fail(400, '购买数量至少为 1')
        }
        const item = activeCartItems(state, auth.customer.id).find(
          (entry) => String(entry.id) === String(payload.cartItemId),
        )
        if (!item) return fail(404, '购物袋商品行不存在')
        const view = cartItemView(state, item)
        if (view.status === 'INVALID' || view.status === 'SOLD_OUT') {
          return fail(409, view.note || '当前商品不可调整数量')
        }
        if (quantity > view.stock) {
          return fail(409, `当前库存仅剩 ${view.stock} 件`)
        }
        item.quantity = quantity
        item.updatedAt = nowText()
        return ok(null, '数量已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/cart/select',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const item = activeCartItems(state, auth.customer.id).find(
          (entry) => String(entry.id) === String(payload.cartItemId),
        )
        if (!item) return fail(404, '购物袋商品行不存在')
        if (payload.selected) {
          const view = cartItemView(state, item)
          if (view.status === 'INVALID' || view.status === 'SOLD_OUT') {
            return fail(409, view.note || '该商品当前不可选择')
          }
        }
        item.selected = payload.selected ? 1 : 0
        item.updatedAt = nowText()
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/cart/selectAll',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        for (const item of activeCartItems(state, auth.customer.id)) {
          const view = cartItemView(state, item)
          const selectable = view.status !== 'INVALID' && view.status !== 'SOLD_OUT'
          item.selected = payload.selected && selectable ? 1 : 0
          item.updatedAt = nowText()
        }
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/customer/cart/delete',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const item = activeCartItems(state, auth.customer.id).find(
          (entry) => String(entry.id) === String(payload.id),
        )
        if (!item) return fail(404, '购物袋商品行不存在')
        item.status = 2
        item.deleted = true
        item.updatedAt = nowText()
        return ok(null, '已从购物袋移除')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/checkout/preview',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const result = resolveCheckout(state, auth.customer.id, payload)
        if (result.error) return result.error
        const data = result.data
        return ok({
          addressId: id(data.address.id),
          items: data.items,
          coupons: data.coupons,
          selectedCouponId: data.selectedCouponId,
          productAmount: data.productAmount,
          discountAmount: data.discountAmount,
          shippingFee: data.shippingFee,
          payableAmount: data.payableAmount,
          giftEnabled: data.giftEnabled,
          giftPackType: data.giftPackType,
          giftMessage: data.giftMessage,
          hidePrice: data.hidePrice,
        })
      },
    },
    {
      method: 'POST',
      path: '/api/customer/orders',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const requestNo = String(payload.requestNo || '').trim()
        if (!requestNo) return fail(400, '订单请求号不能为空')
        if (requestNo.length > 64) return fail(400, '订单请求号过长')
        const duplicate = state.orders.find((order) => order.requestNo === requestNo)
        if (duplicate) {
          if (String(duplicate.customerId) !== String(auth.customer.id)) {
            return fail(409, '订单请求号已被使用')
          }
          return ok(orderVoView(state, duplicate), '订单已提交')
        }
        const result = resolveCheckout(state, auth.customer.id, payload)
        if (result.error) return result.error
        const data = result.data
        const orderId = nextId(state, 'order')
        const orderNo = `ORD${new Date().getFullYear()}${String(orderId).padStart(8, '0')}`
        const createdAt = nowText()
        const order = {
          id: orderId,
          businessNo: nextBusinessNo(state, 'ORD'),
          orderNo,
          customerId: auth.customer.id,
          status: 1,
          paymentStatus: 1,
          productAmount: Number(data.productAmount),
          discountAmount: Number(data.discountAmount),
          shippingFee: Number(data.shippingFee),
          payableAmount: Number(data.payableAmount),
          refundedAmount: 0,
          receiverName: data.address.receiverName,
          receiverMobile: data.address.mobile,
          provinceName: data.address.provinceName,
          cityName: data.address.cityName,
          districtName: data.address.districtName,
          detailAddress: data.address.detailAddress,
          postalCode: data.address.postalCode ?? null,
          giftEnabled: data.giftEnabled ? 1 : 0,
          giftPackType: data.giftPackType,
          giftMessage: data.giftMessage,
          hidePrice: data.hidePrice ? 1 : 0,
          userCouponId: data.selectedCouponId ? Number(data.selectedCouponId) : null,
          cancelType: null,
          cancelReason: null,
          canceledAt: null,
          paidAt: null,
          shippedAt: null,
          completedAt: null,
          expireAt: addMinutesText(30),
          requestNo,
          createdAt,
          updatedAt: createdAt,
        }
        state.orders.push(order)
        for (const [index, item] of data.items.entries()) {
          const line = data.lines[index]
          state.orderItems.push({
            id: nextId(state, 'orderItem'),
            businessNo: nextBusinessNo(state, 'OI'),
            orderId: order.id,
            orderNo: order.orderNo,
            productId: Number(item.productId),
            productName: item.productName,
            skuId: Number(item.skuId),
            colorName: item.colorName,
            sizeName: item.sizeName,
            imageUrl: item.image,
            unitPrice: line.unitPrice,
            quantity: item.quantity,
            baseAmount: Number(item.baseAmount),
            discountAmount: Number(item.discountAmount),
            paidAmount: Number(item.paidAmount),
            refundedQuantity: 0,
            status: 1,
            createdAt,
            updatedAt: createdAt,
          })
        }
        for (const line of data.lines) {
          line.cartItem.status = 2
          line.cartItem.updatedAt = createdAt
        }
        if (data.selectedCouponId) {
          const coupon = state.userCoupons.find(
            (item) => String(item.id) === String(data.selectedCouponId),
          )
          if (coupon) {
            coupon.status = 2
            coupon.frozenOrderId = order.id
            coupon.updatedAt = createdAt
          }
        }
        return ok(orderVoView(state, order), '订单已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/orders',
      handle: ({ request, state, url }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const status = queryValue(url, 'status')
        const startTime = queryValue(url, 'startTime')
        const endTime = queryValue(url, 'endTime')
        const startText = startTime
          ? startTime.length === 10
            ? `${startTime} 00:00:00`
            : startTime
          : null
        const endText = endTime
          ? endTime.length === 10
            ? `${endTime} 23:59:59`
            : endTime
          : null
        const rows = state.orders
          .filter(
            (order) =>
              String(order.customerId) === String(auth.customer.id) &&
              !order.deleted,
          )
          .filter((order) => !status || Number(order.status) === Number(status))
          .filter((order) => !startText || String(order.createdAt) >= startText)
          .filter((order) => !endText || String(order.createdAt) <= endText)
          .sort(
            (a, b) =>
              String(b.createdAt).localeCompare(String(a.createdAt)) ||
              Number(b.id) - Number(a.id),
          )
        const result = paged(rows, url, 10)
        result.content = result.content.map((order) => orderSummaryView(state, order))
        return ok(result)
      },
    },
    {
      method: 'GET',
      path: '/api/customer/orders/:orderId',
      handle: ({ request, state, params }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(params.orderId) &&
            String(item.customerId) === String(auth.customer.id) &&
            !item.deleted,
        )
        if (!order) return fail(404, '订单不存在或无权查看')
        return ok(orderDetailView(state, order))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/payments',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const requestNo = String(payload.requestNo || '').trim()
        if (!requestNo) return fail(400, '支付请求号不能为空')
        if (requestNo.length > 64) return fail(400, '支付请求号过长')
        const duplicate = state.payments.find((payment) => payment.requestNo === requestNo)
        if (duplicate) {
          if (String(duplicate.orderId) !== String(payload.orderId)) {
            return fail(409, '支付请求号已被其他订单使用')
          }
          return ok({
            paymentId: id(duplicate.id),
            paymentNo: duplicate.paymentNo,
            orderId: id(duplicate.orderId),
            amount: money(duplicate.amount),
            paymentResult: Number(duplicate.paymentResult),
            failReason: duplicate.failReason ?? null,
            paidAt: duplicate.paidAt ?? null,
          })
        }
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(payload.orderId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!order) return fail(404, '订单不存在或无权支付')
        if (Number(order.paymentStatus) === 2) return fail(409, '订单已完成支付，无需重复支付')
        if (Number(order.status) !== 1) return fail(409, '当前订单状态不可支付')
        if (order.expireAt && order.expireAt < nowText()) {
          return fail(409, '订单已超过支付时限')
        }
        const resultText = String(payload.result || '').toUpperCase()
        if (!['SUCCESS', 'FAIL'].includes(resultText)) {
          return fail(400, '模拟支付结果不正确')
        }
        const now = nowText()
        const paymentId = nextId(state, 'payment')
        const paymentNo = `PAY${String(paymentId).padStart(10, '0')}`
        if (resultText === 'FAIL') {
          const payment = {
            id: paymentId,
            businessNo: nextBusinessNo(state, 'PAY'),
            paymentNo,
            orderId: order.id,
            amount: Number(order.payableAmount),
            requestNo,
            paymentResult: 3,
            failReason: '模拟支付失败（演示）',
            paidAt: now,
            status: 1,
            createdAt: now,
            updatedAt: now,
          }
          state.payments.push(payment)
          order.paymentStatus = 3
          order.updatedAt = now
          return ok({
            paymentId: id(payment.id),
            paymentNo: payment.paymentNo,
            orderId: id(order.id),
            amount: money(payment.amount),
            paymentResult: 3,
            failReason: payment.failReason,
            paidAt: now,
          })
        }

        const items = state.orderItems.filter(
          (item) => String(item.orderId) === String(order.id),
        )
        for (const item of items) {
          const sku = state.skus.find((entry) => String(entry.id) === String(item.skuId))
          if (!sku || Number(sku.status) !== 1 || Number(sku.stockQuantity) < Number(item.quantity)) {
            return fail(409, `商品“${item.productName}”库存不足，模拟支付未完成`)
          }
        }
        for (const item of items) {
          const sku = state.skus.find((entry) => String(entry.id) === String(item.skuId))
          const before = Number(sku.stockQuantity)
          const after = before - Number(item.quantity)
          sku.stockQuantity = after
          sku.updatedAt = now
          addStockLog(
            state,
            sku,
            before,
            after,
            1,
            '订单支付扣减',
            order.orderNo,
            1,
            auth.customer.id,
          )
        }
        const payment = {
          id: paymentId,
          businessNo: nextBusinessNo(state, 'PAY'),
          paymentNo,
          orderId: order.id,
          amount: Number(order.payableAmount),
          requestNo,
          paymentResult: 2,
          failReason: null,
          paidAt: now,
          status: 1,
          createdAt: now,
          updatedAt: now,
        }
        state.payments.push(payment)
        order.paymentStatus = 2
        order.status = 2
        order.paidAt = now
        order.updatedAt = now
        if (order.userCouponId) {
          const coupon = state.userCoupons.find(
            (item) => String(item.id) === String(order.userCouponId),
          )
          if (coupon) {
            coupon.status = 3
            coupon.usedOrderId = order.id
            coupon.frozenOrderId = null
            coupon.updatedAt = now
          }
        }
        return ok(
          {
            paymentId: id(payment.id),
            paymentNo: payment.paymentNo,
            orderId: id(order.id),
            amount: money(payment.amount),
            paymentResult: 2,
            failReason: null,
            paidAt: now,
          },
          '模拟支付成功',
        )
      },
    },
    {
      method: 'POST',
      path: '/api/customer/orders/cancel',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(payload.orderId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!order) return fail(404, '订单不存在或无权操作')
        if (Number(order.status) !== 1 || Number(order.paymentStatus) === 2) {
          return fail(409, '当前订单状态不可取消')
        }
        const reason = String(payload.reason || '').trim()
        if (reason.length > 255) return fail(400, '取消原因过长')
        const now = nowText()
        order.status = 5
        order.paymentStatus = 1
        order.cancelType = 1
        order.cancelReason = reason || '顾客主动取消'
        order.canceledAt = now
        order.updatedAt = now
        if (order.userCouponId) {
          const coupon = state.userCoupons.find(
            (item) =>
              String(item.id) === String(order.userCouponId) &&
              Number(item.status) === 2 &&
              String(item.frozenOrderId) === String(order.id),
          )
          if (coupon) {
            coupon.status = coupon.validEnd && coupon.validEnd < now ? 4 : 1
            coupon.frozenOrderId = null
            coupon.updatedAt = now
          }
        }
        return ok(null, '订单已取消')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/orders/confirmReceipt',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(payload.orderId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!order) return fail(404, '订单不存在或无权操作')
        if (Number(order.status) !== 3) return fail(409, '当前订单不可确认收货')
        const logistics = state.logistics.find(
          (item) => String(item.orderId) === String(order.id),
        )
        if (!logistics) return fail(409, '订单尚未发货')
        if (Number(logistics.status) !== 3) return fail(409, '物流尚未到达派送中')
        const now = nowText()
        logistics.status = 4
        logistics.lastEventAt = now
        logistics.updatedAt = now
        order.status = 4
        order.completedAt = now
        order.updatedAt = now
        state.logisticsEvents.push({
          id: nextId(state, 'logisticsEvent'),
          businessNo: nextBusinessNo(state, 'LOGE'),
          logisticsId: logistics.id,
          eventStatus: 4,
          eventDesc: '顾客确认收货，订单已完成',
          eventAt: now,
          operatorType: 1,
          operatorId: auth.customer.id,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        return ok(orderDetailView(state, order), '已确认收货')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/afterSales',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const type = Number(payload.type)
        if (![1, 2, 3].includes(type)) return fail(400, '售后类型不正确')
        const order = state.orders.find(
          (item) =>
            String(item.id) === String(payload.orderId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!order) return fail(404, '订单不存在或无权操作')
        if (Number(order.status) === 3) return fail(409, '运输中订单暂不支持售后')
        if (Number(order.status) === 2 && type !== 1) return fail(409, '待发货订单仅支持仅退款')
        if (Number(order.status) === 4) {
          const completedAt = order.completedAt
            ? new Date(order.completedAt.replace(' ', 'T')).getTime()
            : Number.NaN
          if (!Number.isFinite(completedAt) || completedAt + 7 * 24 * 60 * 60 * 1000 < Date.now()) {
            return fail(409, '订单已超过 7 天售后时限')
          }
        } else if (Number(order.status) !== 2) {
          return fail(409, '当前订单状态不可申请售后')
        }
        const reason = dictionaryFind(state, 'AFTER_SALE_REASON', payload.reasonId)
        if (!reason || Number(reason.status) !== 1) return fail(400, '请选择有效的售后原因')
        const description = String(payload.description || '').trim()
        if (!description) return fail(400, '请填写售后说明')
        if (description.length > 1000) return fail(400, '售后说明不能超过 1000 字')
        const requestedItems = Array.isArray(payload.items) ? payload.items : []
        if (!requestedItems.length) return fail(400, '请选择售后商品行')
        const imageUrls = Array.isArray(payload.imageUrls) ? payload.imageUrls : []
        if (imageUrls.length > 6) return fail(400, '售后凭证最多 6 张')
        const orderItems = state.orderItems.filter(
          (item) => String(item.orderId) === String(order.id) && !item.deleted,
        )
        const normalizedItems = []
        let totalRefund = 0
        for (const requested of requestedItems) {
          const quantity = Number(requested.quantity)
          if (!Number.isInteger(quantity) || quantity < 1) {
            return fail(400, '售后数量至少为 1')
          }
          const item = orderItems.find(
            (entry) => String(entry.id) === String(requested.orderItemId),
          )
          if (!item) return fail(400, '售后商品行不属于当前订单')
          const activeQuantity = activeAfterSaleQuantity(state, item.id)
          const available =
            Number(item.quantity) - Number(item.refundedQuantity || 0) - activeQuantity
          if (quantity > available) return fail(409, '售后数量超过可申请数量')
          if (type === 3) {
            const target = state.skus.find(
              (entry) => String(entry.id) === String(requested.targetSkuId),
            )
            if (
              !target ||
              Number(target.status) !== 1 ||
              String(target.productId) !== String(item.productId) ||
              Number(target.salePrice) !== Number(item.unitPrice)
            ) {
              return fail(409, '换货目标 SKU 不可用或价格不一致')
            }
          } else if (requested.targetSkuId !== null && requested.targetSkuId !== undefined) {
            return fail(400, '非换货申请不能选择目标 SKU')
          }
          const lineRefund = roundMoney(
            (Number(item.paidAmount) * quantity) / Number(item.quantity),
          )
          totalRefund = roundMoney(totalRefund + lineRefund)
          normalizedItems.push({ item, quantity, lineRefund, requested })
        }
        const now = nowText()
        const afterSaleId = nextId(state, 'afterSale')
        const afterSale = {
          id: afterSaleId,
          businessNo: nextBusinessNo(state, 'AS'),
          afterSaleNo: nextBusinessNo(state, 'ASN'),
          customerId: auth.customer.id,
          orderId: order.id,
          afterSaleType: type,
          reasonId: reason.id,
          description,
          totalRefundAmount: totalRefund,
          appliedAt: now,
          reviewedAt: null,
          reviewOpinion: null,
          completedAt: null,
          status: 1,
          createdAt: now,
          updatedAt: now,
        }
        state.afterSales.push(afterSale)
        for (const line of normalizedItems) {
          state.afterSaleItems.push({
            id: nextId(state, 'afterSaleItem'),
            businessNo: nextBusinessNo(state, 'ASI'),
            afterSaleId: afterSale.id,
            orderItemId: line.item.id,
            quantity: line.quantity,
            refundAmount: line.lineRefund,
            originalSkuId: line.item.skuId,
            targetSkuId:
              type === 3 && line.requested.targetSkuId
                ? Number(line.requested.targetSkuId)
                : null,
            restockSellableQuantity: 0,
            restockUnsellableQuantity: 0,
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        }
        imageUrls.forEach((url, index) => {
          state.afterSaleImages.push({
            id: nextId(state, 'afterSaleImage'),
            businessNo: nextBusinessNo(state, 'ASI-IMG'),
            afterSaleId: afterSale.id,
            imageUrl: String(url),
            sortNo: index,
            status: 1,
            createdAt: now,
            updatedAt: now,
          })
        })
        addAfterSaleEvent(
          state,
          afterSale.id,
          'APPLIED',
          '顾客提交售后申请',
          1,
          1,
          auth.customer.id,
        )
        return ok(id(afterSaleId), '售后申请已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/customer/afterSales/:afterSaleId',
      handle: ({ request, state, params }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const afterSale = state.afterSales.find(
          (item) => String(item.id) === String(params.afterSaleId),
        )
        if (!afterSale) return fail(404, '售后单不存在')
        if (String(afterSale.customerId) !== String(auth.customer.id)) {
          return fail(403, '无权访问该售后单')
        }
        return ok(afterSaleDetailView(state, afterSale, { customerVisible: true }))
      },
    },
    {
      method: 'POST',
      path: '/api/customer/afterSales/cancel',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const afterSale = state.afterSales.find(
          (item) =>
            String(item.id) === String(payload.afterSaleId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!afterSale) return fail(404, '售后单不存在或无权操作')
        if (![1, 3].includes(Number(afterSale.status))) {
          return fail(409, '当前售后状态不可取消')
        }
        const now = nowText()
        afterSale.status = 9
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'CANCELED',
          '顾客取消售后申请',
          1,
          1,
          auth.customer.id,
        )
        return ok(afterSaleDetailView(state, afterSale, { customerVisible: true }), '售后申请已取消')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/afterSales/shipments',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const afterSale = state.afterSales.find(
          (item) =>
            String(item.id) === String(payload.afterSaleId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!afterSale) return fail(404, '售后单不存在或无权操作')
        if (Number(afterSale.status) !== 3) {
          return fail(409, '当前售后状态不可提交退货物流')
        }
        const courier = dictionaryFind(state, 'COURIER', payload.courierId)
        if (!courier || Number(courier.status) !== 1) return fail(400, '请选择有效的快递公司')
        const trackingNo = String(payload.trackingNo || '').trim()
        if (!trackingNo) return fail(400, '请输入退货运单号')
        if (trackingNo.length > 64) return fail(400, '退货运单号过长')
        const now = nowText()
        state.afterSaleShipments.push({
          id: nextId(state, 'afterSaleShipment'),
          businessNo: nextBusinessNo(state, 'ASS'),
          shipmentNo: nextBusinessNo(state, 'ASSN'),
          afterSaleId: afterSale.id,
          direction: 1,
          courierId: courier.id,
          trackingNo,
          shippedAt: now,
          receivedAt: null,
          status: 1,
          createdAt: now,
          updatedAt: now,
        })
        afterSale.status = 4
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'RETURN_SHIPPED',
          `${courier.itemName} 退货运单 ${trackingNo}`,
          1,
          1,
          auth.customer.id,
        )
        return ok(afterSaleDetailView(state, afterSale, { customerVisible: true }), '退货运单已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/customer/afterSales/exchangeReceipt',
      handle: async ({ request, state }) => {
        const auth = requireConsumer(state, request)
        if (auth.error) return auth.error
        const payload = await readJson(request)
        const afterSale = state.afterSales.find(
          (item) =>
            String(item.id) === String(payload.afterSaleId) &&
            String(item.customerId) === String(auth.customer.id),
        )
        if (!afterSale) return fail(404, '售后单不存在或无权操作')
        if (Number(afterSale.status) !== 7) {
          return fail(409, '当前售后状态不可确认换货收货')
        }
        const now = nowText()
        state.afterSaleShipments
          .filter(
            (shipment) =>
              String(shipment.afterSaleId) === String(afterSale.id) &&
              Number(shipment.direction) === 2 &&
              Number(shipment.status) === 1,
          )
          .forEach((shipment) => {
            shipment.status = 2
            shipment.receivedAt = now
            shipment.updatedAt = now
          })
        afterSale.status = 8
        afterSale.completedAt = now
        afterSale.updatedAt = now
        addAfterSaleEvent(
          state,
          afterSale.id,
          'EXCHANGE_RECEIVED',
          '顾客确认收到换货商品',
          1,
          1,
          auth.customer.id,
        )
        return ok(afterSaleDetailView(state, afterSale, { customerVisible: true }), '换货已确认完成')
      },
    },
  ]
}
