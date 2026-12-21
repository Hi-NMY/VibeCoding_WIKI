const TRACE_ID = 'mock-furniture-home-store-front'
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

function paged(items, url, fallbackSize = 20) {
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

function hasConsumerSession(request) {
  const authorization = request.headers.get('authorization') || ''
  return authorization.startsWith('Bearer mock-fur-front-')
}

function requireConsumer(request) {
  return hasConsumerSession(request) ? null : fail(401, '未登录或登录已失效')
}

function consumer(state) {
  return state.users.find((user) => user.userId === state.profile.userId) || state.users[0]
}

function tokenSession(user) {
  return {
    tokens: {
      accessToken: `mock-fur-front-access-${user.userId}`,
      refreshToken: `mock-fur-front-refresh-${user.userId}`,
      expiresIn: 7200,
    },
    user: { ...user, password: undefined },
  }
}

function publicUser(user) {
  const { password: _password, ...profile } = user
  return profile
}

function productSku(product, skuId) {
  return product?.skus?.find((sku) => String(sku.skuId) === String(skuId))
}

function productList(product) {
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
    visible: product.visible,
    sceneIds: product.scenes.map((scene) => scene.sceneId),
    sceneNames: product.scenes.map((scene) => scene.sceneName),
    materialIds: product.materials.map((material) => material.itemId),
    materialNames: product.materials.map((material) => material.name),
    publishedAt: product.publishedAt,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  }
}

function sellable(product) {
  return (
    product.status === 1 &&
    product.visible &&
    product.skus.some((sku) => sku.status === 1 && sku.availableStock > 0)
  )
}

function skuSpecText(sku) {
  return sku.specValues.map((item) => item.specValue).join(' / ')
}

function cartView(state, item) {
  const product = state.products.find((entry) => String(entry.productId) === String(item.productId))
  const sku = productSku(product, item.skuId)
  return {
    cartItemId: item.cartItemId,
    productId: product.productId,
    skuId: sku.skuId,
    productName: product.productName,
    skuCode: sku.skuCode,
    imageUrl: sku.imageUrl || product.mainImageUrl,
    specText: skuSpecText(sku),
    salePrice: sku.salePrice,
    quantity: item.quantity,
    availableStock: sku.availableStock,
    invalid: sku.status !== 1 || sku.availableStock < item.quantity,
  }
}

function cartItems(state) {
  return state.cart.map((item) => cartView(state, item))
}

function checkoutView(state, payload) {
  const ids = (payload.cartItemIds || []).map(String)
  const selected = state.cart.filter((item) => ids.includes(String(item.cartItemId)))
  if (!selected.length) return null
  const address = state.addresses.find(
    (entry) => String(entry.addressId) === String(payload.addressId),
  )
  if (!address) return null
  const items = selected.map((item) => {
    const view = cartView(state, item)
    return {
      ...view,
      itemAmount: Number(view.salePrice) * view.quantity,
    }
  })
  if (items.some((item) => item.invalid)) return null
  const productAmount = items.reduce((sum, item) => sum + Number(item.itemAmount), 0)
  const serviceFee = Number(payload.deliveryMode) === 2 ? 399 : 0
  return {
    items,
    address,
    deliveryMode: Number(payload.deliveryMode) === 2 ? 2 : 1,
    productAmount,
    serviceFee,
    payableAmount: productAmount + serviceFee,
  }
}

function findOrder(state, orderId) {
  return state.orders.find((order) => String(order.orderId) === String(orderId))
}

function addTimeline(order, fromStatus, toStatus, reason, createdAt = '2026-12-20 10:00:00') {
  order.timeline.push({
    logId: Math.max(0, ...order.timeline.map((item) => item.logId)) + 1,
    fromStatus,
    toStatus,
    changeReason: reason,
    createdAt,
  })
}

function addNotification(state, category, title, content, businessId, businessType) {
  const notificationId = ++state.sequence
  state.notifications.unshift({
    notificationId,
    category,
    title,
    content,
    businessId,
    businessType,
    targetPath:
      businessType === 'ORDER'
        ? `/account/orders/${businessId}`
        : `/account/after-sales/${businessId}`,
    read: false,
    readAt: null,
    createdAt: '2026-12-20 10:00:00',
  })
}

function releaseLockedStock(order) {
  order.items.forEach((item) => {
    const product = order._stateProducts?.find((entry) => entry.productId === item.productId)
    if (!product) return
    const sku = productSku(product, item.skuId)
    if (!sku || sku.lockedQuantity <= 0) return
    sku.lockedQuantity = Math.max(0, sku.lockedQuantity - item.quantity)
    sku.availableStock += item.quantity
    product.availableStock = product.skus.reduce((sum, entry) => sum + entry.availableStock, 0)
  })
}

function placeholderUrl(label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#F4F0EC"/><text x="320" y="208" text-anchor="middle" font-family="serif" font-size="34" fill="#7A563D">${label}</text></svg>`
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

function productMatches(product, url) {
  const keywords = [queryValue(url, 'keyword'), queryValue(url, 'q')]
    .filter(Boolean)
    .map((value) => value.trim().toLocaleLowerCase('zh-CN'))
  const sceneIds = queryValues(url, 'sceneIds')
  const styleIds = queryValues(url, 'styleIds')
  const materialIds = queryValues(url, 'materialIds')
  const categoryId = queryValue(url, 'categoryId')
  const minPrice = queryValue(url, 'minPrice')
  const maxPrice = queryValue(url, 'maxPrice')
  const minWidth = queryValue(url, 'minWidth')
  const maxWidth = queryValue(url, 'maxWidth')
  const text = [
    product.productName,
    product.subtitle,
    product.categoryName,
    product.styleName,
    ...product.scenes.map((scene) => scene.sceneName),
    ...product.materials.map((material) => material.name),
  ]
    .join(' ')
    .toLocaleLowerCase('zh-CN')

  return (
    (!keywords.length || keywords.some((keyword) => text.includes(keyword))) &&
    (!sceneIds.length ||
      sceneIds.some((id) => product.scenes.some((scene) => String(scene.sceneId) === id))) &&
    (!styleIds.length || styleIds.includes(String(product.styleId))) &&
    (!materialIds.length ||
      materialIds.some((id) =>
        product.materials.some((material) => String(material.itemId) === id),
      )) &&
    (!categoryId || String(product.categoryId) === categoryId) &&
    (!minPrice || Number(product.minPrice) >= Number(minPrice)) &&
    (!maxPrice || Number(product.minPrice) <= Number(maxPrice)) &&
    (!minWidth || Number(product.minWidthCm) >= Number(minWidth)) &&
    (!maxWidth || Number(product.minWidthCm) <= Number(maxWidth))
  )
}

export function createFrontHandlers() {
  return [
    {
      method: 'GET',
      path: '/api/user/auth/captcha',
      handle: () =>
        ok({
          captchaId: 'demo-captcha',
          image: placeholderUrl('DEMO'),
          expiresIn: 300,
        }),
    },
    {
      method: 'POST',
      path: '/api/user/auth/login',
      handle: async ({ state, request }) => {
        const payload = await readJson(request)
        if (String(payload.captchaCode || '').toUpperCase() !== state.captcha.code) {
          return fail(400, '图形验证码错误')
        }
        const user = state.users.find(
          (entry) =>
            entry.username === payload.account || entry.mobile === payload.account,
        )
        if (!user || user.password !== payload.password) {
          return fail(401, '用户名或密码错误')
        }
        if (user.status !== 1) return fail(403, '账户已停用')
        state.profile = publicUser(user)
        return ok(tokenSession(user), '登录成功')
      },
    },
    {
      method: 'POST',
      path: '/api/user/auth/register',
      handle: async ({ state, request }) => {
        const payload = await readJson(request)
        if (String(payload.captchaCode || '').toUpperCase() !== state.captcha.code) {
          return fail(400, '图形验证码错误')
        }
        if (
          state.users.some(
            (entry) =>
              entry.username.toLowerCase() === String(payload.username || '').toLowerCase() ||
              entry.mobile === payload.mobile,
          )
        ) {
          return fail(409, '用户名或手机号已存在')
        }
        const user = {
          userId: ++state.sequence,
          username: payload.username,
          password: payload.password,
          nickname: payload.nickname || payload.username,
          mobile: payload.mobile,
          avatarUrl: '',
          bio: '',
          status: 1,
        }
        state.users.push(user)
        state.profile = publicUser(user)
        return ok(tokenSession(user), '注册成功')
      },
    },
    {
      method: 'POST',
      path: '/api/user/auth/refresh',
      handle: async ({ state, request }) => {
        const payload = await readJson(request)
        if (!String(payload.refreshToken || '').startsWith('mock-fur-front-refresh-')) {
          return fail(401, '刷新凭证已失效')
        }
        return ok(tokenSession(consumer(state)))
      },
    },
    {
      method: 'POST',
      path: '/api/user/auth/logout',
      handle: () => ok(null, '已退出登录'),
    },
    {
      method: 'GET',
      path: '/api/user/account/profile',
      handle: ({ state, request }) => requireConsumer(request) || ok(state.profile),
    },
    {
      method: 'POST',
      path: '/api/user/account/profile',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const user = consumer(state)
        Object.assign(user, payload, { password: user.password, userId: user.userId })
        state.profile = publicUser(user)
        return ok(state.profile, '资料已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/user/account/password',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const user = consumer(state)
        if (payload.oldPassword !== user.password) return fail(400, '原密码错误')
        user.password = payload.newPassword
        return ok(null, '密码已更新')
      },
    },
    {
      method: 'GET',
      path: '/api/user/addresses',
      handle: ({ state, request }) => requireConsumer(request) || ok(state.addresses),
    },
    {
      method: 'POST',
      path: '/api/user/addresses/create',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        if (state.addresses.length >= 20) return fail(409, '地址数量已达到 20 条上限')
        const payload = await readJson(request)
        const address = {
          addressId: ++state.sequence,
          receiverName: payload.receiverName,
          receiverMobile: payload.receiverMobile,
          province: payload.province,
          city: payload.city,
          district: payload.district,
          detailAddress: payload.detailAddress,
          addressTag: payload.addressTag,
          defaultAddress: Boolean(payload.defaultAddress),
        }
        if (address.defaultAddress) state.addresses.forEach((item) => (item.defaultAddress = false))
        state.addresses.push(address)
        return ok(address, '地址已新增')
      },
    },
    {
      method: 'POST',
      path: '/api/user/addresses/update',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const address = state.addresses.find(
          (item) => String(item.addressId) === String(payload.addressId),
        )
        if (!address) return fail(404, '地址不存在')
        Object.assign(address, payload, { addressId: address.addressId })
        if (address.defaultAddress) state.addresses.forEach((item) => (item.defaultAddress = item === address))
        return ok(address, '地址已更新')
      },
    },
    {
      method: 'POST',
      path: '/api/user/addresses/delete',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.addresses = state.addresses.filter(
          (item) => String(item.addressId) !== String(payload.addressId),
        )
        return ok(null, '地址已删除')
      },
    },
    {
      method: 'POST',
      path: '/api/user/addresses/default',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        let matched = false
        state.addresses.forEach((item) => {
          item.defaultAddress = String(item.addressId) === String(payload.addressId)
          matched ||= item.defaultAddress
        })
        return matched ? ok(null, '默认地址已更新') : fail(404, '地址不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/user/favorites',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        return ok(
          state.favorites
            .map((item) => state.products.find((product) => product.productId === item.productId))
            .filter((product) => product && sellable(product))
            .map(productList),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/user/favorites/toggle',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const product = state.products.find(
          (item) => String(item.productId) === String(payload.productId),
        )
        if (!product || !sellable(product)) return fail(404, '商品不存在或已下架')
        const exists = state.favorites.some((item) => item.productId === product.productId)
        state.favorites = exists
          ? state.favorites.filter((item) => item.productId !== product.productId)
          : [{ productId: product.productId }, ...state.favorites]
        return ok({ productId: product.productId, favorited: !exists })
      },
    },
    {
      method: 'GET',
      path: '/api/user/browse-history',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        return ok(
          state.browseHistory
            .map((id) => state.products.find((product) => String(product.productId) === String(id)))
            .filter((product) => product && sellable(product))
            .map(productList),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/user/browse-history/visit',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.browseHistory = [
          String(payload.productId),
          ...state.browseHistory.filter((id) => id !== String(payload.productId)),
        ].slice(0, 20)
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/user/browse-history/clear',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        state.browseHistory = []
        return ok(null, '最近浏览已清空')
      },
    },
    {
      method: 'GET',
      path: '/api/user/catalog/categories',
      handle: ({ state }) => ok(structuredClone(state.categories)),
    },
    {
      method: 'GET',
      path: '/api/user/catalog/styles',
      handle: ({ state }) => ok(state.styles.filter((item) => item.status === 1)),
    },
    {
      method: 'GET',
      path: '/api/user/catalog/materials',
      handle: ({ state }) => ok(state.materials.filter((item) => item.status === 1)),
    },
    {
      method: 'GET',
      path: '/api/user/catalog/scenes',
      handle: ({ state }) => ok(state.scenes.filter((item) => item.status === 1)),
    },
    {
      method: 'GET',
      path: '/api/user/catalog/products',
      handle: ({ state, url }) => {
        let rows = state.products.filter(sellable).filter((product) => productMatches(product, url))
        const sortBy = queryValue(url, 'sortBy')
        if (sortBy === 'priceAsc') rows.sort((a, b) => a.minPrice - b.minPrice)
        else if (sortBy === 'priceDesc') rows.sort((a, b) => b.minPrice - a.minPrice)
        else if (sortBy === 'sales') rows.sort((a, b) => b.salesCount - a.salesCount)
        else if (sortBy === 'newest') rows.sort((a, b) => b.productId - a.productId)
        else rows.sort((a, b) => b.salesCount - a.salesCount || a.productId - b.productId)
        return ok(paged(rows.map(productList), url, 12))
      },
    },
    {
      method: 'GET',
      path: '/api/user/catalog/products/detail',
      handle: ({ state, url }) => {
        const product = state.products.find(
          (item) =>
            String(item.productId) === String(queryValue(url, 'productId')) &&
            sellable(item),
        )
        return product ? ok(structuredClone(product)) : fail(404, '商品不存在或已下架')
      },
    },
    {
      method: 'GET',
      path: '/api/user/careArticles',
      handle: ({ state, url }) => {
        const keyword = String(queryValue(url, 'keyword') || '').toLocaleLowerCase('zh-CN')
        const materialId = queryValue(url, 'materialId')
        const categoryId = queryValue(url, 'categoryId')
        const rows = state.careArticles.filter(
          (article) =>
            article.status === 1 &&
            (!keyword ||
              `${article.title}${article.summaryText}`
                .toLocaleLowerCase('zh-CN')
                .includes(keyword)) &&
            (!materialId || article.materialIds.includes(Number(materialId))) &&
            (!categoryId || article.categoryIds.includes(Number(categoryId))),
        )
        return ok(paged(rows, url, 20))
      },
    },
    {
      method: 'GET',
      path: '/api/user/careArticles/detail',
      handle: ({ state, url }) => {
        const article = state.careArticles.find(
          (item) =>
            String(item.articleId) === String(queryValue(url, 'articleId')) &&
            item.status === 1,
        )
        return article ? ok(structuredClone(article)) : fail(404, '养护文章不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/user/spaceCollections',
      handle: ({ state, url }) => {
        const sceneId = queryValue(url, 'sceneId')
        const keyword = String(queryValue(url, 'keyword') || '').toLocaleLowerCase('zh-CN')
        return ok(
          state.spaceCollections.filter(
            (collection) =>
              collection.status === 1 &&
              (!sceneId || String(collection.sceneId) === String(sceneId)) &&
              (!keyword ||
                collection.collectionName.toLocaleLowerCase('zh-CN').includes(keyword)),
          ),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/user/spaceCollections/detail',
      handle: ({ state, url }) => {
        const collection = state.spaceCollections.find(
          (item) =>
            String(item.collectionId) === String(queryValue(url, 'collectionId')) &&
            item.status === 1,
        )
        if (!collection) return fail(404, '搭配方案不存在')
        const items = collection.items.filter((item) => sellable(item.product))
        return ok({ ...structuredClone(collection), items, productCount: items.length })
      },
    },
    {
      method: 'GET',
      path: '/api/user/diagnoses/issues',
      handle: ({ state, url }) => {
        const categoryId = numberValue(queryValue(url, 'categoryId'))
        return ok(
          state.diagnosisIssues.filter(
            (issue) => issue.status === 1 && issue.categoryIds.includes(categoryId),
          ),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/user/aftersales/reasons',
      handle: () =>
        ok([
          { code: 'QUALITY', label: '商品质量问题', returnAllowed: true, repairAllowed: true },
          { code: 'DAMAGE', label: '运输破损或缺少部件', returnAllowed: true, repairAllowed: true },
          { code: 'SIZE', label: '尺寸或空间不适配', returnAllowed: true, repairAllowed: false },
          { code: 'COLOR', label: '颜色或材质与预期不符', returnAllowed: true, repairAllowed: false },
          { code: 'FUNCTION', label: '功能或结构异常', returnAllowed: true, repairAllowed: true },
          { code: 'DIAGNOSIS', label: '自助排查未解决', returnAllowed: false, repairAllowed: true },
          { code: 'OTHER', label: '其他原因', returnAllowed: true, repairAllowed: true },
        ]),
    },
    {
      method: 'GET',
      path: '/api/user/cart',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        return ok(cartItems(state))
      },
    },
    {
      method: 'POST',
      path: '/api/user/cart/add',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        let foundProduct
        let foundSku
        for (const product of state.products) {
          const sku = productSku(product, payload.skuId)
          if (sku) {
            foundProduct = product
            foundSku = sku
            break
          }
        }
        if (!foundProduct || !sellable(foundProduct) || foundSku.status !== 1) {
          return fail(409, '当前规格已停售')
        }
        const quantity = Math.max(1, numberValue(payload.quantity, 1))
        const existing = state.cart.find((item) => item.skuId === foundSku.skuId)
        const nextQuantity = (existing?.quantity || 0) + quantity
        if (nextQuantity > foundSku.availableStock) return fail(409, '库存不足，无法继续加购')
        if (existing) existing.quantity = nextQuantity
        else
          state.cart.unshift({
            cartItemId: ++state.sequence,
            productId: foundProduct.productId,
            skuId: foundSku.skuId,
            quantity,
          })
        const added = state.cart.find((item) => item.skuId === foundSku.skuId)
        return ok(cartView(state, added), '已加入购物袋')
      },
    },
    {
      method: 'POST',
      path: '/api/user/cart/quantity',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.cart.find(
          (entry) => String(entry.cartItemId) === String(payload.cartItemId),
        )
        if (!item) return fail(404, '购物车商品不存在')
        const product = state.products.find((entry) => entry.productId === item.productId)
        const sku = productSku(product, item.skuId)
        const quantity = Math.max(1, numberValue(payload.quantity, 1))
        if (quantity > sku.availableStock) return fail(409, '库存不足')
        item.quantity = quantity
        return ok(cartView(state, item))
      },
    },
    {
      method: 'POST',
      path: '/api/user/cart/delete',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        state.cart = state.cart.filter(
          (item) => String(item.cartItemId) !== String(payload.cartItemId),
        )
        return ok(null, '已移出购物袋')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/preview',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const preview = checkoutView(state, payload)
        return preview ? ok(preview) : fail(409, '商品库存、价格或地址已发生变化，请返回调整')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/submit',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        if (payload.idempotencyKey && state.idempotency[payload.idempotencyKey]) {
          return ok(state.idempotency[payload.idempotencyKey])
        }
        const preview = checkoutView(state, payload)
        if (!preview) return fail(409, '订单结算信息已变化，请重新确认')
        const orderId = ++state.sequence
        const now = '2026-12-20 10:00:00'
        const items = preview.items.map((item, index) => ({
          orderItemId: orderId * 10 + index,
          productId: item.productId,
          skuId: item.skuId,
          productName: item.productName,
          skuCode: item.skuCode,
          specText: item.specText,
          imageUrl: item.imageUrl,
          unitPrice: item.salePrice,
          quantity: item.quantity,
          itemAmount: item.itemAmount,
          status: 1,
        }))
        const order = {
          orderId,
          orderNo: `FUR20261220${String(orderId).padStart(4, '0')}`,
          userId: state.profile.userId,
          username: state.profile.username,
          nickname: state.profile.nickname,
          consumerMobile: state.profile.mobile,
          deliveryMode: preview.deliveryMode,
          receiverName: preview.address.receiverName,
          receiverMobile: preview.address.receiverMobile,
          province: preview.address.province,
          city: preview.address.city,
          district: preview.address.district,
          detailAddress: preview.address.detailAddress,
          addressTag: preview.address.addressTag,
          productAmount: preview.productAmount,
          serviceFee: preview.serviceFee,
          payableAmount: preview.payableAmount,
          paidAmount: 0,
          status: 1,
          paidAt: null,
          startedAt: null,
          confirmedAt: null,
          confirmType: null,
          completedAt: null,
          createdAt: now,
          updatedAt: now,
          cancelledAt: null,
          cancelReason: null,
          items,
          timeline: [
            {
              logId: 1,
              fromStatus: null,
              toStatus: 1,
              changeReason: '订单已提交',
              createdAt: now,
            },
          ],
          payment: {
            paymentId: orderId + 3000,
            payAmount: preview.payableAmount,
            payType: 1,
            status: 1,
            paidAt: null,
          },
          cancelRequest: null,
          refunds: [],
          fulfillment: null,
        }
        preview.items.forEach((item) => {
          const product = state.products.find((entry) => entry.productId === item.productId)
          const sku = productSku(product, item.skuId)
          sku.availableStock -= item.quantity
          sku.lockedQuantity += item.quantity
          product.availableStock = product.skus.reduce((sum, entry) => sum + entry.availableStock, 0)
        })
        state.cart = state.cart.filter(
          (item) => !payload.cartItemIds.map(String).includes(String(item.cartItemId)),
        )
        state.orders.unshift(order)
        const result = { orderId, orderNo: order.orderNo, payableAmount: order.payableAmount }
        if (payload.idempotencyKey) state.idempotency[payload.idempotencyKey] = result
        return ok(result, '订单已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/user/orders',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const status = queryValue(url, 'status')
        const rows = state.orders
          .filter((order) => !status || String(order.status) === status)
          .sort((a, b) => b.orderId - a.orderId)
        return ok(paged(rows, url, 6))
      },
    },
    {
      method: 'GET',
      path: '/api/user/orders/detail',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const order = findOrder(state, queryValue(url, 'orderId'))
        return order ? ok(structuredClone(order)) : fail(404, '订单不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/pay',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 1) return fail(409, '订单当前状态不可支付')
        order.status = 2
        order.paidAt = '2026-12-20 10:02:00'
        order.updatedAt = order.paidAt
        order.paidAmount = order.payableAmount
        order.payment.status = 2
        order.payment.paidAt = order.paidAt
        order.items.forEach((item) => {
          const product = state.products.find((entry) => entry.productId === item.productId)
          const sku = productSku(product, item.skuId)
          sku.lockedQuantity = Math.max(0, sku.lockedQuantity - item.quantity)
          sku.onHandQuantity = Math.max(0, sku.onHandQuantity - item.quantity)
          product.salesCount += item.quantity
        })
        order.fulfillment = {
          fulfillmentId: ++state.sequence,
          orderId: order.orderId,
          deliveryMode: order.deliveryMode,
          status: 1,
          currentAppointmentId: null,
          deliveryName: null,
          deliveryMobile: null,
          installName: null,
          installMobile: null,
          adminRemark: null,
          completedAt: null,
          confirmDeadline: null,
          completedResult: null,
          appointments: [],
          exceptions: [],
          acceptance: null,
        }
        addTimeline(order, 1, 2, '支付成功', order.paidAt)
        addNotification(
          state,
          'ORDER',
          '订单支付成功',
          `${order.orderNo} 已支付，商家将尽快安排配送或送装。`,
          order.orderId,
          'ORDER',
        )
        return ok(structuredClone(order), '支付成功')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/cancel',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 1) return fail(409, '仅待支付订单可直接取消')
        order.items.forEach((item) => {
          const product = state.products.find((entry) => entry.productId === item.productId)
          const sku = productSku(product, item.skuId)
          sku.lockedQuantity = Math.max(0, sku.lockedQuantity - item.quantity)
          sku.availableStock += item.quantity
          product.availableStock = product.skus.reduce((sum, entry) => sum + entry.availableStock, 0)
        })
        order.status = 4
        order.cancelReason = payload.reason || '消费者取消待支付订单'
        order.cancelledAt = '2026-12-20 10:05:00'
        addTimeline(order, 1, 4, '订单已取消', order.cancelledAt)
        return ok(null, '订单已取消')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/cancel/apply',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 2) return fail(409, '订单当前状态不可申请取消')
        order.status = 3
        order.cancelRequest = {
          requestId: ++state.sequence,
          orderId: order.orderId,
          applyReason: payload.reason,
          reviewReason: null,
          status: 1,
          reviewedBy: null,
          reviewedAt: null,
          createdAt: '2026-12-20 10:06:00',
        }
        addTimeline(order, 2, 3, '取消申请已提交')
        return ok(order.cancelRequest, '取消申请已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/user/orders/cancel/withdraw',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 3) return fail(409, '订单当前状态不可撤回取消申请')
        order.status = 2
        if (order.cancelRequest) order.cancelRequest.status = 3
        addTimeline(order, 3, 2, payload.reason || '撤回取消申请')
        return ok(null, '取消申请已撤回')
      },
    },
    {
      method: 'POST',
      path: '/api/user/fulfillments/confirm',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order || order.status !== 6 || order.deliveryMode !== 1) {
          return fail(409, '订单当前状态不可确认收货')
        }
        order.status = 8
        order.confirmedAt = '2026-12-20 10:08:00'
        order.completedAt = order.confirmedAt
        order.confirmType = 1
        order.fulfillment.status = 7
        order.fulfillment.completedAt = order.completedAt
        addTimeline(order, 6, 8, '消费者确认收货', order.completedAt)
        return ok(null, '已确认收货')
      },
    },
    {
      method: 'POST',
      path: '/api/user/fulfillments/acceptance',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = findOrder(state, payload.orderId)
        if (!order || order.status !== 7 || order.deliveryMode !== 2) {
          return fail(409, '订单当前状态不可提交安装验收')
        }
        const keys = [
          'quantityPassed',
          'appearancePassed',
          'installationPassed',
          'functionPassed',
          'cleanupPassed',
        ]
        if (keys.some((key) => ![1, 2].includes(Number(payload[key])))) {
          return fail(400, '请完整确认五项安装验收内容')
        }
        const abnormal = keys.some((key) => Number(payload[key]) === 2)
        order.fulfillment.acceptance = {
          acceptanceId: ++state.sequence,
          quantityPassed: Number(payload.quantityPassed),
          appearancePassed: Number(payload.appearancePassed),
          installationPassed: Number(payload.installationPassed),
          functionPassed: Number(payload.functionPassed),
          cleanupPassed: Number(payload.cleanupPassed),
          acceptanceRemark: payload.acceptanceRemark || null,
          resultStatus: abnormal ? 2 : 1,
          submittedAt: '2026-12-20 10:10:00',
        }
        if (abnormal) {
          order.fulfillment.status = 8
          order.fulfillment.exceptions.unshift({
            exceptionId: ++state.sequence,
            exceptionType: '安装验收异常',
            exceptionDesc: payload.acceptanceRemark || '安装验收存在异常项',
            exceptionStage: 4,
            status: 1,
            resolutionDesc: null,
            resolvedBy: null,
            resolvedAt: null,
            createdAt: '2026-12-20 10:10:00',
          })
        } else {
          order.status = 8
          order.confirmedAt = '2026-12-20 10:10:00'
          order.completedAt = order.confirmedAt
          order.confirmType = 2
          order.fulfillment.status = 7
          order.fulfillment.completedAt = order.completedAt
          addTimeline(order, 7, 8, '安装验收通过', order.completedAt)
        }
        return ok(null, abnormal ? '验收异常已提交' : '安装验收通过')
      },
    },
    {
      method: 'GET',
      path: '/api/user/notifications',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const status = queryValue(url, 'status')
        const category = queryValue(url, 'category')
        const rows = state.notifications.filter(
          (item) =>
            (!status || Number(status) === 1 === !item.read) &&
            (!category || item.category === category),
        )
        return ok(paged(rows, url, 20))
      },
    },
    {
      method: 'GET',
      path: '/api/user/notifications/unread-count',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        return ok(state.notifications.filter((item) => !item.read).length)
      },
    },
    {
      method: 'POST',
      path: '/api/user/notifications/read',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.notifications.find(
          (notification) => String(notification.notificationId) === String(payload.notificationId),
        )
        if (!item) return fail(404, '通知不存在')
        item.read = true
        item.readAt = '2026-12-20 10:15:00'
        return ok(item)
      },
    },
    {
      method: 'POST',
      path: '/api/user/notifications/read-all',
      handle: ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        state.notifications.forEach((item) => {
          item.read = true
          item.readAt ||= '2026-12-20 10:15:00'
        })
        return ok(null, '全部通知已标为已读')
      },
    },
    {
      method: 'GET',
      path: '/api/user/aftersales',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const type = queryValue(url, 'afterSaleType')
        const status = queryValue(url, 'status')
        const rows = state.afterSales.filter(
          (item) =>
            (!type || String(item.afterSaleType) === type) &&
            (!status || String(item.status) === status),
        )
        return ok(paged(rows, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/user/aftersales/detail',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const item = state.afterSales.find(
          (record) => String(record.afterSaleId) === String(queryValue(url, 'afterSaleId')),
        )
        return item ? ok(structuredClone(item)) : fail(404, '售后记录不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/user/aftersales/create',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((item) =>
          item.items.some((entry) => String(entry.orderItemId) === String(payload.orderItemId)),
        )
        const item = order?.items.find(
          (entry) => String(entry.orderItemId) === String(payload.orderItemId),
        )
        if (!order || !item) return fail(404, '订单商品不存在')
        if (order.status !== 8) return fail(409, '订单完成后才可申请售后')
        const quantity = Math.max(1, numberValue(payload.quantity, 1))
        if (quantity > item.quantity) return fail(409, '申请数量超过可售后台数')
        const product = state.products.find((entry) => entry.productId === item.productId)
        const sku = productSku(product, item.skuId)
        const afterSaleId = ++state.sequence
        const record = {
          afterSaleId,
          businessNo: `AS-FUR-${String(afterSaleId).padStart(4, '0')}`,
          userId: state.profile.userId,
          username: state.profile.username,
          nickname: state.profile.nickname,
          orderId: order.orderId,
          orderNo: order.orderNo,
          orderItemId: item.orderItemId,
          productId: item.productId,
          productName: item.productName,
          productImageUrl: item.imageUrl,
          skuId: item.skuId,
          skuCode: sku.skuCode,
          afterSaleType: numberValue(payload.afterSaleType, 1),
          quantity,
          reasonCode: payload.reasonCode || 'QUALITY',
          issueDesc: payload.issueDesc,
          refundAmount:
            numberValue(payload.afterSaleType, 1) === 1
              ? (Number(item.unitPrice) * quantity).toFixed(2)
              : '0.00',
          imageCount: payload.imageUrls?.length || 0,
          returnNote: null,
          trackingNo: null,
          returnedAt: null,
          receivedAt: null,
          resellable: null,
          repairStartedAt: null,
          repairFinishedAt: null,
          repairResult: null,
          reviewReason: null,
          reviewedBy: null,
          reviewedAt: null,
          completedAt: null,
          status: 1,
          imageUrls: payload.imageUrls || [],
          timeline: [
            {
              logId: 1,
              fromStatus: null,
              toStatus: 1,
              operatorType: 1,
              operatorId: state.profile.userId,
              changeReason: '提交售后申请',
              createdAt: '2026-12-20 10:20:00',
            },
          ],
          createdAt: '2026-12-20 10:20:00',
          updatedAt: '2026-12-20 10:20:00',
        }
        state.afterSales.unshift(record)
        addNotification(
          state,
          'AFTER_SALE',
          '售后申请已提交',
          `${record.businessNo} 正在等待商家审核。`,
          afterSaleId,
          'AFTER_SALE',
        )
        return ok(record, '售后申请已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/user/aftersales/return',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const item = state.afterSales.find(
          (record) => String(record.afterSaleId) === String(payload.afterSaleId),
        )
        if (!item) return fail(404, '售后记录不存在')
        if (item.status !== 2) return fail(409, '当前售后状态不可提交退回信息')
        item.returnNote = payload.returnNote || '消费者已退回商品'
        item.trackingNo = payload.trackingNo || null
        item.returnedAt = '2026-12-20 10:30:00'
        item.status = 3
        item.timeline.push({
          logId: item.timeline.length + 1,
          fromStatus: 2,
          toStatus: 3,
          operatorType: 1,
          operatorId: state.profile.userId,
          changeReason: '消费者已退回商品',
          createdAt: item.returnedAt,
        })
        return ok(item, '退回信息已提交')
      },
    },
    {
      method: 'POST',
      path: '/api/user/reviews/create',
      handle: async ({ state, request }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const payload = await readJson(request)
        const order = state.orders.find((entry) =>
          entry.items.some((item) => String(item.orderItemId) === String(payload.orderItemId)),
        )
        const item = order?.items.find(
          (entry) => String(entry.orderItemId) === String(payload.orderItemId),
        )
        if (!order || !item) return fail(404, '订单商品不存在')
        if (order.status !== 8) return fail(409, '订单完成后才可评价')
        if (state.reviews.some((review) => review.orderItemId === item.orderItemId)) {
          return fail(409, '该订单商品已评价')
        }
        const review = {
          reviewId: ++state.sequence,
          orderId: order.orderId,
          orderItemId: item.orderItemId,
          productId: item.productId,
          productName: item.productName,
          productImageUrl: item.imageUrl,
          skuId: item.skuId,
          skuCode: item.skuCode,
          nickname: state.profile.nickname,
          rating: numberValue(payload.rating, 5),
          content: payload.content,
          imageUrls: payload.imageUrls || [],
          images: (payload.imageUrls || []).map((url, index) => ({
            imageId: ++state.sequence,
            imageUrl: url,
            sortNo: index + 1,
          })),
          status: 1,
          visible: true,
          createdAt: '2026-12-20 10:40:00',
        }
        state.reviews.unshift(review)
        return ok(review, '评价已提交')
      },
    },
    {
      method: 'GET',
      path: '/api/user/reviews',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        return ok(paged(state.reviews, url, 10))
      },
    },
    {
      method: 'GET',
      path: '/api/user/reviews/detail',
      handle: ({ state, request, url }) => {
        const denied = requireConsumer(request)
        if (denied) return denied
        const review = state.reviews.find(
          (item) => String(item.reviewId) === String(queryValue(url, 'reviewId')),
        )
        return review ? ok(structuredClone(review)) : fail(404, '评价不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/user/catalog/reviews',
      handle: ({ state, url }) => {
        const productId = queryValue(url, 'productId')
        const rating = queryValue(url, 'rating')
        const hasImages = queryValue(url, 'hasImages')
        const rows = state.reviews.filter(
          (review) =>
            review.visible &&
            (!productId || String(review.productId) === productId) &&
            (!rating || String(review.rating) === rating) &&
            (hasImages !== 'true' || review.imageUrls.length > 0),
        )
        return ok(paged(rows, url, 5))
      },
    },
    {
      method: 'GET',
      path: '/api/user/catalog/reviews/summary',
      handle: ({ state, url }) => {
        const productId = queryValue(url, 'productId')
        const rows = state.reviews.filter(
          (review) => review.visible && String(review.productId) === String(productId),
        )
        if (!rows.length) return ok({ averageRating: 0, reviewCount: 0, distribution: {} })
        const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        rows.forEach((review) => (distribution[review.rating] += 1))
        return ok({
          averageRating:
            rows.reduce((sum, review) => sum + Number(review.rating), 0) / rows.length,
          reviewCount: rows.length,
          distribution,
        })
      },
    },
    {
      method: 'POST',
      path: '/api/user/files/review-image',
      handle: ({ request }) => uploadFile(request, '评价图片'),
    },
    {
      method: 'POST',
      path: '/api/user/files/after-sale-image',
      handle: ({ request }) => uploadFile(request, '售后凭证'),
    },
    {
      method: 'POST',
      path: '/api/user/files/avatar',
      handle: ({ request }) => uploadFile(request, '栖居头像'),
    },
  ]
}
