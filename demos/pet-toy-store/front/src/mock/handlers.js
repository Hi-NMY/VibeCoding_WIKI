import { createDemoSeed } from './data'

const NOW = '2026-12-15T10:00:00'
const CAPTCHA =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="44"><rect width="108" height="44" rx="6" fill="#F5C84C"/><text x="54" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#253645">DEMO</text></svg>',
  )

function ok(data, message = 'success') {
  return {
    body: {
      code: 0,
      message,
      data,
      traceID: 'mock-pet-toy-store',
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
      traceID: 'mock-pet-toy-store',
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

function queryValues(url, key) {
  return [...url.searchParams.getAll(key), ...url.searchParams.getAll(`${key}[]`)]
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

function tokenSession(profile, identityType = 'USER') {
  return {
    accessToken: `mock-access-${identityType.toLowerCase()}-${profile.id}`,
    refreshToken: `mock-refresh-${identityType.toLowerCase()}-${profile.id}`,
    accessExpiresIn: 7200,
    identityType,
    profile,
  }
}

function productView(state, product) {
  return {
    ...product,
    categoryName:
      state.categories.find((category) => category.id === product.categoryId)
        ?.categoryName || '未分类',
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

function cartView(state, cartItem) {
  const found = findSku(state, cartItem.skuId)
  const product = found?.product
  const sku = found?.sku
  const available = Boolean(
    product &&
      sku &&
      product.status === 1 &&
      product.shelfStatus === 1 &&
      sku.status === 1 &&
      sku.stock >= cartItem.quantity,
  )
  let unavailableReason = ''
  if (!product || !sku || product.status !== 1 || product.shelfStatus !== 1) {
    unavailableReason = '商品已下架'
  } else if (sku.status !== 1) {
    unavailableReason = '当前规格已停用'
  } else if (sku.stock < cartItem.quantity) {
    unavailableReason = `库存仅剩 ${sku.stock} 件`
  }
  return {
    id: cartItem.id,
    productId: product?.id || 0,
    skuId: cartItem.skuId,
    productName: product?.productName || '已失效商品',
    skuNo: sku?.skuNo || '-',
    specText: sku ? skuLabel(sku) : '默认规格',
    imageUrl: sku?.imageUrl || product?.mainImageUrl || null,
    price: Number(sku?.price || 0),
    quantity: Number(cartItem.quantity),
    stock: Number(sku?.stock || 0),
    selected: Boolean(cartItem.selected),
    available,
    unavailableReason,
  }
}

function pointsAmount(points) {
  return Math.round(Number(points) * 10) / 1000
}

function checkoutPreview(state, payload) {
  const rows = state.cart
    .filter((item) => item.selected)
    .map((item) => cartView(state, item))
  const availableRows = rows.filter((item) => item.available)
  const itemAmount =
    Math.round(
      availableRows.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ) * 100,
    ) / 100
  const member = state.member
  const capPoints = Math.max(
    0,
    Math.floor(itemAmount * Number(member.pointsDiscountRate || 0) * 100),
  )
  const maxPointsUsable = Math.min(member.pointsBalance, capPoints)
  const requested = Math.max(0, Math.floor(Number(payload.pointsToUse) || 0))
  const pointsToUse = Math.min(requested, maxPointsUsable)
  const discount = pointsAmount(pointsToUse)
  const items = rows.map((item, index) => {
    const linePoints =
      index === 0 ? pointsToUse : 0
    const lineAmount = item.price * item.quantity
    return {
      cartItemId: item.id,
      productId: item.productId,
      skuId: item.skuId,
      productName: item.productName,
      specText: item.specText,
      imageUrl: item.imageUrl,
      unitPrice: item.price,
      quantity: item.quantity,
      lineAmount,
      linePointsUsed: linePoints,
      lineCashAmount: Math.max(0, lineAmount - pointsAmount(linePoints)),
      available: item.available,
      unavailableReason: item.unavailableReason,
    }
  })
  return {
    items,
    itemAmount,
    fulfillmentType: Number(payload.fulfillmentType) || 1,
    ready:
      rows.length > 0 && rows.length === availableRows.length,
    benefit: {
      memberLevel: member.memberLevel,
      memberLevelName: member.memberLevelName,
      pointsBalance: member.pointsBalance,
      pointsMultiplier: member.pointsMultiplier,
      pointsDiscountRate: member.pointsDiscountRate,
      maxPointsUsable,
      pointsToUse,
      pointsDiscountAmount: discount,
    },
    cashPayableAmount: Math.max(0, itemAmount - discount),
    store:
      Number(payload.fulfillmentType) === 2
        ? {
            storeName: state.store.storeName,
            addressText: state.store.addressText,
            businessHours: state.store.businessHours,
            phone: state.store.phone,
            pickupNotice: state.store.pickupNotice,
          }
        : null,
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

function afterSaleView(record) {
  return {
    ...record,
    refund: record.refund || null,
  }
}

function favoriteView(state, favorite) {
  const product = state.products.find((item) => item.id === favorite.productId)
  if (!product) return null
  const prices = product.skus
    .filter((sku) => sku.status === 1)
    .map((sku) => Number(sku.price))
  return {
    id: favorite.id,
    productId: product.id,
    productName: product.productName,
    subtitle: product.subtitle,
    mainImageUrl: product.mainImageUrl,
    minPrice: prices.length ? Math.min(...prices) : 0,
    available: product.shelfStatus === 1 && product.skus.some((sku) => sku.stock > 0),
    favoritedAt: favorite.createdAt,
  }
}

function stockAlertView(state, alert) {
  const found = findSku(state, alert.skuId)
  return {
    id: alert.id,
    productId: alert.productId,
    skuId: alert.skuId,
    productName: found?.product.productName || '已失效商品',
    skuNo: found?.sku.skuNo || '-',
    specText: found ? skuLabel(found.sku) : '默认规格',
    imageUrl: found?.sku.imageUrl || found?.product.mainImageUrl || null,
    status: alert.status,
    subscribedAt: alert.subscribedAt,
    triggeredAt: alert.triggeredAt || null,
  }
}

export function createFrontHandlers() {
  return [
    {
      method: 'POST',
      path: '/api/auth/captcha',
      handle: () =>
        ok({
          captchaId: `demo-${Date.now()}`,
          imageDataUrl: CAPTCHA,
          expiresInSeconds: 300,
        }),
    },
    {
      method: 'POST',
      path: '/api/auth/login',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        if (
          body.username !== 'demo_user' ||
          body.password !== 'User123456' ||
          String(body.captchaCode || '').toUpperCase() !== 'DEMO'
        ) {
          return fail(401, '演示账号、密码或验证码不正确')
        }
        return ok(tokenSession(state.profile))
      },
    },
    {
      method: 'POST',
      path: '/api/auth/register',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        if (String(body.captchaCode || '').toUpperCase() !== 'DEMO') {
          return fail(400, '验证码不正确')
        }
        if (!body.username || String(body.password || '').length < 8) {
          return fail(400, '用户名或密码不符合要求')
        }
        state.profile = {
          ...state.profile,
          username: body.username,
          nickname: body.username,
        }
        return ok(tokenSession(state.profile))
      },
    },
    {
      method: 'POST',
      path: '/api/auth/refresh',
      handle: ({ state }) => ok(tokenSession(state.profile)),
    },
    {
      method: 'POST',
      path: '/api/auth/logout',
      handle: () => ok(null),
    },
    {
      method: 'GET',
      path: '/api/auth/session',
      handle: ({ state }) => ok(state.profile),
    },
    {
      method: 'POST',
      path: '/api/auth/password',
      handle: () => ok(null),
    },
    {
      method: 'GET',
      path: '/api/account/profile',
      handle: ({ state }) => ok(state.profile),
    },
    {
      method: 'POST',
      path: '/api/account/profile',
      handle: async ({ request, state }) => {
        Object.assign(state.profile, await readJson(request))
        return ok(state.profile)
      },
    },
    {
      method: 'GET',
      path: '/api/account/addresses',
      handle: ({ state }) => ok(state.addresses),
    },
    {
      method: 'POST',
      path: '/api/account/addresses',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        if (body.isDefault) {
          state.addresses.forEach((item) => {
            item.isDefault = false
          })
        }
        const address = {
          ...body,
          id: nextId(state.addresses),
          addressNo: `ADDR${String(nextId(state.addresses)).padStart(4, '0')}`,
          isDefault: Boolean(body.isDefault) || state.addresses.length === 0,
          createdAt: NOW,
          updatedAt: NOW,
        }
        state.addresses.push(address)
        return ok(address)
      },
    },
    {
      method: 'POST',
      path: '/api/account/addresses/:addressId',
      handle: async ({ request, params, state }) => {
        const address = state.addresses.find((item) => item.id === Number(params.addressId))
        if (!address) return fail(404, '地址不存在')
        const body = await readJson(request)
        if (body.isDefault) {
          state.addresses.forEach((item) => {
            item.isDefault = false
          })
        }
        Object.assign(address, body, { updatedAt: NOW })
        return ok(address)
      },
    },
    {
      method: 'POST',
      path: '/api/account/addresses/:addressId/default',
      handle: ({ params, state }) => {
        const address = state.addresses.find((item) => item.id === Number(params.addressId))
        if (!address) return fail(404, '地址不存在')
        state.addresses.forEach((item) => {
          item.isDefault = item.id === address.id
        })
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/account/addresses/:addressId/delete',
      handle: ({ params, state }) => {
        const index = state.addresses.findIndex((item) => item.id === Number(params.addressId))
        if (index < 0) return fail(404, '地址不存在')
        const [removed] = state.addresses.splice(index, 1)
        if (removed.isDefault && state.addresses.length) state.addresses[0].isDefault = true
        return ok(null)
      },
    },
    {
      method: 'GET',
      path: '/api/account/pets',
      handle: ({ state }) => ok(state.pets),
    },
    {
      method: 'POST',
      path: '/api/account/pets',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const id = nextId(state.pets)
        const pet = {
          ...body,
          id,
          petNo: `PET${String(id).padStart(4, '0')}`,
          isCurrent: state.pets.length === 0,
          createdAt: NOW,
          updatedAt: NOW,
        }
        state.pets.push(pet)
        if (pet.isCurrent) state.profile.currentPetId = pet.id
        return ok(pet)
      },
    },
    {
      method: 'POST',
      path: '/api/account/pets/:petId',
      handle: async ({ request, params, state }) => {
        const pet = state.pets.find((item) => item.id === Number(params.petId))
        if (!pet) return fail(404, '宠物档案不存在')
        Object.assign(pet, await readJson(request), { updatedAt: NOW })
        return ok(pet)
      },
    },
    {
      method: 'POST',
      path: '/api/account/pets/:petId/current',
      handle: ({ params, state }) => {
        const pet = state.pets.find((item) => item.id === Number(params.petId))
        if (!pet) return fail(404, '宠物档案不存在')
        state.pets.forEach((item) => {
          item.isCurrent = item.id === pet.id
        })
        state.profile.currentPetId = pet.id
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/account/pets/:petId/delete',
      handle: ({ params, state }) => {
        const index = state.pets.findIndex((item) => item.id === Number(params.petId))
        if (index < 0) return fail(404, '宠物档案不存在')
        const [removed] = state.pets.splice(index, 1)
        if (removed.isCurrent && state.pets.length) {
          state.pets[0].isCurrent = true
          state.profile.currentPetId = state.pets[0].id
        } else if (!state.pets.length) {
          state.profile.currentPetId = null
        }
        return ok(null)
      },
    },
    {
      method: 'GET',
      path: '/api/catalog/filters',
      handle: ({ state }) =>
        ok({
          categories: state.categories
            .filter((item) => item.status === 1)
            .sort((a, b) => a.sortNo - b.sortNo),
          tags: state.tags
            .filter((item) => item.status === 1)
            .sort((a, b) => a.sortNo - b.sortNo),
        }),
    },
    {
      method: 'GET',
      path: '/api/catalog/products',
      handle: ({ url, state }) => {
        const keyword = String(url.searchParams.get('keyword') || '').trim().toLowerCase()
        const categoryId = asNumber(url.searchParams.get('categoryId'))
        const petTypes = queryValues(url, 'petTypes').map(Number).filter(Boolean)
        const tagIds = queryValues(url, 'tagIds').map(Number).filter(Boolean)
        const currentPetType = asNumber(url.searchParams.get('currentPetType'))
        const minPrice = asNumber(url.searchParams.get('minPrice'))
        const maxPrice = asNumber(url.searchParams.get('maxPrice'))
        const sort = url.searchParams.get('sort') || 'recommended'
        const page = Math.max(1, asNumber(url.searchParams.get('page'), 1))
        const pageSize = Math.max(1, asNumber(url.searchParams.get('pageSize'), 6))
        let rows = state.products
          .filter((product) => product.status === 1 && product.shelfStatus === 1)
          .map((product) => productView(state, product))
        if (keyword) {
          rows = rows.filter((product) =>
            `${product.productName} ${product.subtitle} ${product.categoryName}`
              .toLowerCase()
              .includes(keyword),
          )
        }
        if (categoryId) rows = rows.filter((product) => product.categoryId === categoryId)
        if (petTypes.length) {
          rows = rows.filter((product) =>
            petTypes.some((petType) => product.petTypes.includes(petType)),
          )
        }
        if (currentPetType) {
          const matching = rows.filter((product) =>
            product.petTypes.includes(currentPetType),
          )
          if (matching.length) rows = matching
        }
        if (tagIds.length) {
          rows = rows.filter((product) =>
            tagIds.every((tagId) => product.tagIds.includes(tagId)),
          )
        }
        if (minPrice !== null || maxPrice !== null) {
          rows = rows.filter((product) =>
            product.skus.some((sku) => {
              const price = Number(sku.price)
              return (
                sku.status === 1 &&
                sku.stock > 0 &&
                (minPrice === null || price >= minPrice) &&
                (maxPrice === null || price <= maxPrice)
              )
            }),
          )
        }
        if (sort === 'sales') rows.sort((a, b) => b.netSalesCount - a.netSalesCount)
        else if (sort === 'price') {
          rows.sort(
            (a, b) =>
              Math.min(...a.skus.map((sku) => Number(sku.price))) -
              Math.min(...b.skus.map((sku) => Number(sku.price))),
          )
        } else {
          rows.sort((a, b) => b.netSalesCount - a.netSalesCount)
        }
        const total = rows.length
        return ok({
          records: rows.slice((page - 1) * pageSize, page * pageSize),
          total,
          page,
          pageSize,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/catalog/products/:productId',
      handle: ({ params, state }) => {
        const product = state.products.find((item) => item.id === Number(params.productId))
        return product ? ok(productView(state, product)) : fail(404, '商品不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/catalog/products/:productId/similar',
      handle: ({ params, state }) => {
        const current = state.products.find((item) => item.id === Number(params.productId))
        if (!current) return ok([])
        return ok(
          state.products
            .filter(
              (item) =>
                item.id !== current.id &&
                item.status === 1 &&
                item.shelfStatus === 1 &&
                (item.categoryId === current.categoryId ||
                  item.petTypes.some((type) => current.petTypes.includes(type))),
            )
            .slice(0, 4)
            .map((item) => productView(state, item)),
        )
      },
    },
    {
      method: 'GET',
      path: '/api/catalog/hot',
      handle: ({ state }) =>
        ok(
          state.products
            .filter((item) => item.status === 1 && item.shelfStatus === 1)
            .sort((a, b) => b.netSalesCount - a.netSalesCount)
            .slice(0, 3)
            .map((item) => productView(state, item)),
        ),
    },
    {
      method: 'GET',
      path: '/api/catalog/products/:productId/reviews',
      handle: ({ url, params, state }) => {
        const productId = Number(params.productId)
        const page = Math.max(1, asNumber(url.searchParams.get('page'), 1))
        const pageSize = Math.max(1, asNumber(url.searchParams.get('pageSize'), 6))
        const rows = state.reviews
          .filter((item) => item.productId === productId && item.status === 1)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        const average = rows.length
          ? rows.reduce((sum, item) => sum + item.rating, 0) / rows.length
          : 0
        return ok({
          records: rows.slice((page - 1) * pageSize, page * pageSize),
          total: rows.length,
          page,
          pageSize,
          averageRating: average.toFixed(1),
          reviewCount: rows.length,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/articles',
      handle: ({ state }) =>
        ok(
          state.articles
            .filter((item) => item.status === 1)
            .sort((a, b) => a.sortNo - b.sortNo),
        ),
    },
    {
      method: 'GET',
      path: '/api/articles/:articleId',
      handle: ({ params, state }) => {
        const article = state.articles.find((item) => item.id === Number(params.articleId))
        return article ? ok(article) : fail(404, '文章不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/store',
      handle: ({ state }) => ok(state.store),
    },
    {
      method: 'POST',
      path: '/api/files/profile-images',
      handle: async ({ request }) => ok({ url: await uploadedFileUrl(request, CAPTCHA) }),
    },
    {
      method: 'POST',
      path: '/api/files/pet-images',
      handle: async ({ request }) => ok({ url: await uploadedFileUrl(request, CAPTCHA) }),
    },
    {
      method: 'POST',
      path: '/api/files/review-images',
      handle: async ({ request }) => ok({ url: await uploadedFileUrl(request, CAPTCHA) }),
    },
    {
      method: 'GET',
      path: '/api/favorites',
      handle: ({ state }) => ok(state.favorites.map((item) => favoriteView(state, item)).filter(Boolean)),
    },
    {
      method: 'GET',
      path: '/api/favorites/:productId/status',
      handle: ({ params, state }) => {
        const productId = Number(params.productId)
        return ok({
          productId,
          favorite: state.favorites.some((item) => item.productId === productId),
        })
      },
    },
    {
      method: 'POST',
      path: '/api/favorites/:productId',
      handle: ({ params, state }) => {
        const productId = Number(params.productId)
        if (!state.products.some((item) => item.id === productId)) {
          return fail(404, '商品不存在')
        }
        if (!state.favorites.some((item) => item.productId === productId)) {
          state.favorites.push({ id: nextId(state.favorites), productId, createdAt: NOW })
        }
        return ok({ productId, favorite: true })
      },
    },
    {
      method: 'POST',
      path: '/api/favorites/:productId/cancel',
      handle: ({ params, state }) => {
        const productId = Number(params.productId)
        state.favorites = state.favorites.filter((item) => item.productId !== productId)
        return ok({ productId, favorite: false })
      },
    },
    {
      method: 'GET',
      path: '/api/stock-alerts',
      handle: ({ state }) =>
        ok(state.stockAlerts.map((item) => stockAlertView(state, item))),
    },
    {
      method: 'POST',
      path: '/api/stock-alerts/:skuId',
      handle: ({ params, state }) => {
        const found = findSku(state, params.skuId)
        if (!found) return fail(404, 'SKU 不存在')
        let alert = state.stockAlerts.find((item) => item.skuId === found.sku.id)
        if (!alert) {
          alert = {
            id: nextId(state.stockAlerts),
            productId: found.product.id,
            skuId: found.sku.id,
            status: 1,
            subscribedAt: NOW,
            triggeredAt: null,
          }
          state.stockAlerts.push(alert)
        } else {
          alert.status = 1
          alert.subscribedAt = NOW
        }
        return ok(stockAlertView(state, alert))
      },
    },
    {
      method: 'POST',
      path: '/api/stock-alerts/:alertId/cancel',
      handle: ({ params, state }) => {
        const alert = state.stockAlerts.find((item) => item.id === Number(params.alertId))
        if (!alert) return fail(404, '提醒不存在')
        alert.status = 3
        return ok(stockAlertView(state, alert))
      },
    },
    {
      method: 'GET',
      path: '/api/notifications',
      handle: ({ url, state }) => {
        const page = Math.max(1, asNumber(url.searchParams.get('page'), 1))
        const pageSize = Math.max(1, asNumber(url.searchParams.get('pageSize'), 10))
        const rows = [...state.notifications].sort((a, b) =>
          String(b.createdAt).localeCompare(String(a.createdAt)),
        )
        return ok({
          records: rows.slice((page - 1) * pageSize, page * pageSize),
          total: rows.length,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
          unreadCount: rows.filter((item) => !item.read).length,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/notifications/:notificationId',
      handle: ({ params, state }) => {
        const item = state.notifications.find((row) => row.id === Number(params.notificationId))
        return item ? ok(item) : fail(404, '消息不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/notifications/:notificationId/read',
      handle: ({ params, state }) => {
        const item = state.notifications.find((row) => row.id === Number(params.notificationId))
        if (!item) return fail(404, '消息不存在')
        item.read = true
        item.readAt = NOW
        return ok(item)
      },
    },
    {
      method: 'POST',
      path: '/api/notifications/read-all',
      handle: ({ state }) => {
        state.notifications.forEach((item) => {
          item.read = true
          item.readAt = item.readAt || NOW
        })
        return ok(null)
      },
    },
    {
      method: 'GET',
      path: '/api/member/account',
      handle: ({ state }) => ok(state.member),
    },
    {
      method: 'GET',
      path: '/api/member/points',
      handle: ({ state }) => ok(state.pointRecords),
    },
    {
      method: 'GET',
      path: '/api/cart',
      handle: ({ state }) => ok(state.cart.map((item) => cartView(state, item))),
    },
    {
      method: 'POST',
      path: '/api/cart/add',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const found = findSku(state, body.skuId)
        const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1))
        if (!found || found.sku.status !== 1 || found.product.shelfStatus !== 1) {
          return fail(400, '当前规格不可购买')
        }
        const existing = state.cart.find((item) => item.skuId === found.sku.id)
        const nextQuantity = (existing?.quantity || 0) + quantity
        if (nextQuantity > found.sku.stock) {
          return fail(400, `库存仅剩 ${found.sku.stock} 件`)
        }
        if (existing) {
          existing.quantity = nextQuantity
          existing.selected = true
        } else {
          state.cart.push({
            id: nextId(state.cart),
            productId: found.product.id,
            skuId: found.sku.id,
            quantity,
            selected: true,
          })
        }
        return ok(state.cart.map((item) => cartView(state, item)))
      },
    },
    {
      method: 'POST',
      path: '/api/cart/update',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const item = state.cart.find((row) => row.id === Number(body.cartItemId))
        if (!item) return fail(404, '购物车商品不存在')
        if (body.selected !== undefined) item.selected = Boolean(body.selected)
        if (body.quantity !== undefined) {
          const found = findSku(state, item.skuId)
          const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1))
          if (!found || quantity > found.sku.stock) {
            return fail(400, `库存仅剩 ${found?.sku.stock || 0} 件`)
          }
          item.quantity = quantity
        }
        return ok(cartView(state, item))
      },
    },
    {
      method: 'POST',
      path: '/api/cart/remove',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        state.cart = state.cart.filter((item) => item.id !== Number(body.cartItemId))
        return ok(null)
      },
    },
    {
      method: 'POST',
      path: '/api/cart/checkout/preview',
      handle: async ({ request, state }) =>
        ok(checkoutPreview(state, await readJson(request))),
    },
    {
      method: 'GET',
      path: '/api/orders',
      handle: ({ url, state }) => {
        const status = asNumber(url.searchParams.get('status'))
        return ok(
          state.orders
            .filter((order) => !status || order.status === status)
            .sort((a, b) => b.id - a.id)
            .map(orderView),
        )
      },
    },
    {
      method: 'POST',
      path: '/api/orders',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const preview = checkoutPreview(state, body)
        if (!preview.ready) return fail(400, '请选择可结算商品')
        if (Number(body.fulfillmentType) === 1) {
          const address = state.addresses.find((item) => item.id === Number(body.addressId))
          if (!address) return fail(400, '请选择收货地址')
        } else if (!body.pickupContactName || !/^1\d{10}$/.test(body.pickupContactPhone || '')) {
          return fail(400, '请填写正确的自提联系人')
        }
        const id = nextId(state.orders)
        const address =
          Number(body.fulfillmentType) === 1
            ? state.addresses.find((item) => item.id === Number(body.addressId))
            : null
        const selectedCart = state.cart.filter((item) => item.selected)
        const order = {
          id,
          orderNo: `PT20261215${String(id).padStart(4, '0')}`,
          userId: state.profile.id,
          fulfillmentType: Number(body.fulfillmentType),
          status: 1,
          paymentStatus: 1,
          afterSaleStatus: 1,
          itemAmount: preview.itemAmount,
          pointsUsed: preview.benefit.pointsToUse,
          pointsDiscountAmount: preview.benefit.pointsDiscountAmount,
          cashPayableAmount: preview.cashPayableAmount,
          pointsAwarded: 0,
          recipientName: address?.recipientName || null,
          recipientPhone: address?.phone || null,
          addressSnapshot: address
            ? `${address.province} ${address.city} ${address.district} ${address.detailAddress}`
            : null,
          pickupContactName: body.pickupContactName || null,
          pickupContactPhone: body.pickupContactPhone || null,
          storeNameSnapshot: state.store.storeName,
          storeAddressSnapshot: state.store.addressText,
          storeHoursSnapshot: state.store.businessHours,
          storePhoneSnapshot: state.store.phone,
          storeNoticeSnapshot: state.store.pickupNotice,
          expiresAt: '2026-12-15T11:00:00',
          paidAt: null,
          completedAt: null,
          cancelledAt: null,
          createdAt: NOW,
          items: preview.items.map((item, index) => ({
            id: id * 10 + index + 1,
            productId: item.productId,
            skuId: item.skuId,
            productName: item.productName,
            skuNo: findSku(state, item.skuId)?.sku.skuNo || '-',
            specText: item.specText,
            imageUrl: item.imageUrl,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            lineAmount: item.lineAmount,
            linePointsUsed: item.linePointsUsed,
            lineCashAmount: item.lineCashAmount,
            linePointsAwarded: 0,
            reviewStatus: 1,
            afterSaleStatus: 1,
          })),
          delivery: null,
          logistics: [],
          pickup: null,
          statusRecords: [
            {
              id: id * 100 + 1,
              fromStatus: null,
              toStatus: 1,
              reasonText: '用户提交订单，等待模拟支付',
              operatorType: 1,
              operatorId: state.profile.id,
              createdAt: NOW,
            },
          ],
          previousOrderStatus: 1,
          cartItemIds: selectedCart.map((item) => item.id),
        }
        state.orders.push(order)
        return ok({
          id: order.id,
          orderNo: order.orderNo,
          status: order.status,
          paymentStatus: order.paymentStatus,
          fulfillmentType: order.fulfillmentType,
          itemAmount: order.itemAmount,
          pointsUsed: order.pointsUsed,
          pointsDiscountAmount: order.pointsDiscountAmount,
          cashPayableAmount: order.cashPayableAmount,
          pointsAwarded: 0,
          expiresAt: order.expiresAt,
          paidAt: null,
        })
      },
    },
    {
      method: 'GET',
      path: '/api/orders/:orderId',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        return order ? ok(orderView(order)) : fail(404, '订单不存在')
      },
    },
    {
      method: 'GET',
      path: '/api/orders/:orderId/fulfillment',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        return ok({
          order: orderView(order),
          delivery: order.delivery || null,
          logistics: order.logistics || [],
          pickup: order.pickup || null,
          statusRecords: order.statusRecords || [],
        })
      },
    },
    {
      method: 'POST',
      path: '/api/orders/:orderId/pay',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 1 || order.paymentStatus !== 1) {
          return fail(400, '订单当前不可支付')
        }
        for (const item of order.items) {
          const found = findSku(state, item.skuId)
          if (!found || found.sku.stock < item.quantity) {
            return fail(400, `${item.productName} 库存不足`)
          }
        }
        order.items.forEach((item) => {
          const found = findSku(state, item.skuId)
          found.sku.stock -= item.quantity
          found.sku.netSalesCount += item.quantity
          found.product.netSalesCount += item.quantity
        })
        if (order.pointsUsed > 0) {
          state.member.pointsBalance -= order.pointsUsed
          state.pointRecords.unshift({
            id: nextId(state.pointRecords),
            changePoints: -order.pointsUsed,
            balanceAfter: state.member.pointsBalance,
            bizType: 1,
            bizNo: order.orderNo,
            orderId: order.id,
            description: '结算使用积分抵扣',
            createdAt: NOW,
          })
        }
        order.previousOrderStatus = order.fulfillmentType === 1 ? 2 : 4
        order.status = order.previousOrderStatus
        order.paymentStatus = 2
        order.paidAt = NOW
        order.statusRecords.push({
          id: nextId(order.statusRecords),
          fromStatus: 1,
          toStatus: order.status,
          reasonText: '本地模拟支付成功',
          operatorType: 3,
          operatorId: null,
          createdAt: NOW,
        })
        state.cart = state.cart.filter(
          (item) => !(order.cartItemIds || []).includes(item.id),
        )
        return ok({
          orderId: order.id,
          paymentNo: `PAY${order.id}2026`,
          amount: order.cashPayableAmount,
          orderStatus: order.status,
          paymentStatus: order.paymentStatus,
          paidAt: order.paidAt,
        })
      },
    },
    {
      method: 'POST',
      path: '/api/orders/:orderId/cancel',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.status !== 1 || order.paymentStatus !== 1) {
          return fail(400, '当前订单不能直接取消，请申请售后')
        }
        order.status = 7
        order.cancelledAt = NOW
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: 1,
          toStatus: 7,
          reasonText: '用户取消待支付订单',
          operatorType: 1,
          operatorId: state.profile.id,
          createdAt: NOW,
        })
        return ok(orderView(order))
      },
    },
    {
      method: 'POST',
      path: '/api/orders/:orderId/confirm-receipt',
      handle: ({ params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.fulfillmentType !== 1 || order.status !== 3) {
          return fail(400, '当前订单不能确认收货')
        }
        order.status = 6
        order.completedAt = NOW
        order.pointsAwarded = Math.floor(
          order.cashPayableAmount * state.member.pointsMultiplier,
        )
        state.member.pointsBalance += order.pointsAwarded
        state.member.totalEarnedPoints += order.pointsAwarded
        state.member.totalNetPaidAmount += order.cashPayableAmount
        if (order.delivery) {
          order.delivery.currentStatus = 4
          order.delivery.signedAt = NOW
        }
        order.logistics.push({
          id: nextId(order.logistics),
          logisticsStatus: 4,
          description: '用户确认已收到商品',
          recordTime: NOW,
          operatorId: null,
        })
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: 3,
          toStatus: 6,
          reasonText: '用户确认收货，订单完成',
          operatorType: 1,
          operatorId: state.profile.id,
          createdAt: NOW,
        })
        if (order.pointsAwarded > 0) {
          state.pointRecords.unshift({
            id: nextId(state.pointRecords),
            changePoints: order.pointsAwarded,
            balanceAfter: state.member.pointsBalance,
            bizType: 3,
            bizNo: order.orderNo,
            orderId: order.id,
            description: '订单完成获得消费积分',
            createdAt: NOW,
          })
        }
        return ok(orderView(order))
      },
    },
    {
      method: 'GET',
      path: '/api/aftersales',
      handle: ({ state }) => ok(state.aftersales.map(afterSaleView)),
    },
    {
      method: 'GET',
      path: '/api/aftersales/:afterSaleId',
      handle: ({ params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        return record ? ok(afterSaleView(record)) : fail(404, '售后记录不存在')
      },
    },
    {
      method: 'POST',
      path: '/api/aftersales',
      handle: async ({ request, state }) => {
        const body = await readJson(request)
        const order = state.orders.find((item) => item.id === Number(body.orderId))
        if (!order) return fail(404, '订单不存在')
        if (order.afterSaleStatus === 2) return fail(400, '订单已有处理中售后')
        const item = body.orderItemId
          ? order.items.find((row) => row.id === Number(body.orderItemId))
          : null
        if (body.orderItemId && !item) return fail(400, '订单商品不存在')
        const type = item ? 2 : 1
        const record = {
          id: nextId(state.aftersales),
          afterSaleNo: `AS20261215${String(nextId(state.aftersales)).padStart(4, '0')}`,
          orderId: order.id,
          orderNo: order.orderNo,
          orderItemId: item?.id || null,
          userId: state.profile.id,
          afterSaleType: type,
          afterSaleTypeLabel: type === 1 ? '整单取消' : '商品行退货',
          status: 1,
          statusLabel: '待审核',
          reasonCode: body.reasonCode || 'OTHER',
          reasonText: body.reasonText || '',
          deadlineAt: type === 2 ? '2026-12-22T23:59:59' : null,
          appliedAt: NOW,
          approvedAt: null,
          rejectedAt: null,
          rejectReason: null,
          withdrawnAt: null,
          completedAt: null,
          productName: item?.productName || order.items[0]?.productName || '整单商品',
          specText: item?.specText || `共 ${order.items.length} 种商品`,
          productImageUrl: item?.imageUrl || order.items[0]?.imageUrl || null,
          refundAmount: item?.lineCashAmount ?? order.cashPayableAmount,
          pointsReturned: order.pointsUsed,
          pointsDeducted: order.pointsAwarded,
          refund: null,
        }
        state.aftersales.unshift(record)
        order.previousOrderStatus = order.status
        order.afterSaleStatus = 2
        order.status = 8
        order.statusRecords.unshift({
          id: nextId(order.statusRecords),
          fromStatus: order.previousOrderStatus,
          toStatus: 8,
          reasonText: '用户申请售后，订单暂停履约',
          operatorType: 1,
          operatorId: state.profile.id,
          createdAt: NOW,
        })
        return ok(afterSaleView(record))
      },
    },
    {
      method: 'POST',
      path: '/api/aftersales/:afterSaleId/withdraw',
      handle: ({ params, state }) => {
        const record = state.aftersales.find((item) => item.id === Number(params.afterSaleId))
        if (!record) return fail(404, '售后记录不存在')
        if (record.status !== 1) return fail(400, '当前售后不能撤回')
        record.status = 5
        record.statusLabel = '已撤回'
        record.withdrawnAt = NOW
        const order = state.orders.find((item) => item.id === record.orderId)
        if (order) {
          order.afterSaleStatus = 1
          order.status = order.previousOrderStatus || 6
          order.statusRecords.unshift({
            id: nextId(order.statusRecords),
            fromStatus: 8,
            toStatus: order.status,
            reasonText: '用户撤回售后申请，订单恢复履约',
            operatorType: 1,
            operatorId: state.profile.id,
            createdAt: NOW,
          })
        }
        return ok(afterSaleView(record))
      },
    },
    {
      method: 'POST',
      path: '/api/orders/:orderId/reviews',
      handle: async ({ request, params, state }) => {
        const order = state.orders.find((item) => item.id === Number(params.orderId))
        if (!order) return fail(404, '订单不存在')
        const body = await readJson(request)
        const orderItem = order.items.find((item) => item.id === Number(body.orderItemId))
        if (!orderItem) return fail(400, '订单商品不存在')
        if (order.status !== 6) return fail(400, '订单完成后才能评价')
        if (orderItem.reviewStatus === 2) return fail(400, '该商品已经评价')
        const review = {
          id: nextId(state.reviews),
          reviewNo: `REV${String(nextId(state.reviews)).padStart(4, '0')}`,
          orderItemId: orderItem.id,
          orderId: order.id,
          productId: orderItem.productId,
          rating: Math.max(1, Math.min(5, Number(body.rating) || 5)),
          content: body.content || '',
          imageUrls: body.imageUrls || [],
          status: 1,
          userName: state.profile.nickname || state.profile.username,
          createdAt: NOW,
        }
        state.reviews.push(review)
        orderItem.reviewStatus = 2
        return ok(review)
      },
    },
  ]
}

export { checkoutPreview, cartView, productView, tokenSession, ok, fail }
